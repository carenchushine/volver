import { Mundo, VEHICULOS, DURACION } from './mundo.js'
import { REGIONES, PROVINCIAS } from './regiones.mjs'
import { climaDe } from './clima.mjs'
import * as snd from './sonido.js'
import qrcode from './lib/qrcode.mjs'
const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)]
const h = (t, a = {}, ...n) => { const e = document.createElement(t); for (const k in a) k in e ? (e[k] = a[k]) : e.setAttribute(k, a[k]); e.append(...n.filter(x => x != null)); return e }
const Q = new URLSearchParams(location.search), PROY = Q.has('proyeccion'), salida = Q.get('proyeccion') || 'pantalla', num = (k, d) => +(Q.get(k) || d)
const mundo = new Mundo($('#lienzo'), PROY ? { salida, pared: num('pared', 1), paredes: num('paredes', 1), arco: num('arco', 360) } : {})
const calma = matchMedia('(prefers-reduced-motion:reduce)'); mundo.fx = calma.matches ? .2 : 1
const canal = new BroadcastChannel('volver'); const esGuia = PROY && num('pared', 1) === 1
let recuerdos = [], sitios = [], sitio = null, local = false, contando = null, viajando = false, dentro = false, ultimaOrden = -1e9, pendientes = [], sonido = true, ambienteSi = localStorage.getItem('volver-ambiente') === 'sí'
// Lugar del ambiente sonoro. Por ahora: ?ambiente=costa para escuchar, o el campo region de la foto (fase 4).
const AMB_PRUEBA = new URLSearchParams(location.search).get('ambiente'), regionDe = s => s?.recuerdos.find(r => r.region)?.region || null, ambienteDe = s => AMB_PRUEBA || (REGIONES[regionDe(s)]?.sonido ?? null)

// ---------- datos ----------
const clave = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(), anio = r => +r.fecha.slice(0, 4), verFecha = f => f.split('-').reverse().join('.')
let modo = localStorage.getItem('volver-viaje') || 'auto'
const porEpoca = r => r.region === 'Buenos Aires' && anio(r) >= 1930 ? 'colectivo' : anio(r) < 1890 ? 'pie' : anio(r) < 1925 ? 'carreta' : anio(r) < 1945 ? 'tren' : anio(r) < 1960 ? 'sulky' : anio(r) < 1988 ? 'kombi' : 'gol'
const vehiculoDe = r => VEHICULOS[modo] ? modo : VEHICULOS[r.vehiculo] ? r.vehiculo : porEpoca(r)
const VOY = { pie: 'A pie', nadar: 'Nadando', bici: 'En bicicleta', tren: 'En tren', colectivo: 'En colectivo', carreta: 'En carreta', sulky: 'En sulky', kombi: 'En una Kombi', gol: 'En un Volkswagen de los 90' }
function agrupar() {
  const g = new Map(); for (const r of [...recuerdos].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado - b.creado)) { const k = r.es360 ? r.id : clave(r.lugar); g.has(k) ? g.get(k).push(r) : g.set(k, [r]) }
  sitios = []; for (const [k, l] of g) for (let i = 0; i < l.length; i += 5) sitios.push({ clave: k + '#' + i / 5, nombre: l[0].lugar, recuerdos: l.slice(i, i + 5), tono: 0 })
}
const sitioDe = id => sitios.find(s => s.recuerdos.some(r => r.id === id)), firma = s => s && s.clave + s.recuerdos.map(r => r.id).join()
async function pedir(u, m = 'GET', d) { let r; try { r = await fetch(u, { method: m, headers: d ? { 'Content-Type': 'application/json' } : {}, body: d && JSON.stringify(d) }) } catch { throw new Error('No hay conexión con la sala. Comprueba que Volver siga abierto en la computadora.') } const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'No se pudo completar. Vuelve a intentarlo.'); return j }
async function traer() { const d = await pedir('/api/recuerdos'); recuerdos = d.recuerdos; local = d.local; agrupar(); document.body.classList.toggle('es-local', local); $('#b-invitar').hidden = !local; $('#b-proyectar').hidden = !local || matchMedia('(pointer:coarse) and (max-width:760px)').matches }

// ---------- rótulos ----------
const osd = { estado(t) { $('#osd-estado').firstChild.data = t }, fecha(t) { $('#osd-fecha').textContent = t }, lugar(t) { $('#osd-lugar').textContent = t } }
let ultimoFrente = null
function rotular(forzar) { if (!sitio || viajando) return; const r = sitio.recuerdos[mundo.frente().i]; if (!r || (!forzar && r === ultimoFrente)) return; ultimoFrente = r; osd.fecha(verFecha(r.fecha)); osd.lugar(r.lugar); pintaRecorrido() }
// Puertas a la foto anterior y a la siguiente, y línea de tiempo por año
function pintaRecorrido() {
  if (PROY) return
  const todos = [...recuerdos].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado - b.creado), aqui = sitio?.recuerdos[mundo.frente().i]?.id, k = todos.findIndex(r => r.id === aqui)
  $('#linea').replaceChildren(...(todos.length > 1 ? todos.map(r => h('button', { type: 'button', title: r.lugar, ariaLabel: `${anio(r)}, ${r.lugar}`, ariaCurrent: String(r.id === aqui), onclick: () => irA(r.id) }, String(anio(r)))) : []))
  $('#linea [aria-current=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  for (const [sel, r, flecha] of [['#puerta-ant', todos[k - 1], '◀'], ['#puerta-sig', todos[k + 1], '▶']]) {
    const p = $(sel); p.hidden = k < 0 || !r; if (p.hidden) continue
    p.replaceChildren(h('img', { src: r.foto, alt: '' }), h('span', {}, flecha === '◀' ? `◀ ${anio(r)}` : `${anio(r)} ▶`)); p.ariaLabel = `Ir a ${r.lugar}, ${anio(r)}`; p.onclick = () => irA(r.id)
  }
}
// Clima: se elige por la foto (semilla fija), la región y la provincia. Apagado o en la proyección, no suena ni se ve.
let climaSi = localStorage.getItem('volver-clima') !== 'no'
const climaDeSitio = s => climaSi && !PROY ? climaDe(regionDe(s), s?.recuerdos.find(r => r.provincia)?.provincia, s?.recuerdos[0]?.id) : null
function etiquetar() { mundo.ambientar(regionDe(sitio)); mundo.clima(climaDeSitio(sitio)); if (!PROY) snd.climaSonido(climaDeSitio(sitio)); if (!PROY) snd.ambiente(ambienteDe(sitio)); $('#etiquetas').replaceChildren(...(sitio?.recuerdos || []).map((r, i) => h('button', { onclick: () => descolgar(i), onfocus: () => mundo.mirar(mundo.centro(i)) }, r.relatos.length > 1 ? `Escuchar a ${r.relatos.length} personas` : `Escuchar a ${r.relatos[0].persona}`))) }
async function mostrar(s, i = 0) { sitio = s; mundo.golpe(1, .7); await mundo.ponerSitio(s, i); etiquetar(); rotular(true) }

// ---------- viajar ----------
const espera = ms => new Promise(r => setTimeout(r, ms))
// Volver: cuelga si se está escuchando; si no, regresa a la foto anterior; sin anterior, abre el álbum.
const historial = []
async function volver() {
  if (viajando) return; if (mundo.cerca) return mundo.alejar(); if (contando) return colgar()
  while (historial.length) { const id = historial.pop(), s = sitioDe(id); if (s && firma(s) !== firma(sitio)) return mostrar(s, s.recuerdos.findIndex(r => r.id === id)) }
  pintaModos(); indice(); abrir($('#d-viajar'))
}
$('#b-atras').onclick = volver
const pintaModos = () => $('#modos').replaceChildren($('#modos legend'), ...Object.entries({ auto: 'Según la época', ...VEHICULOS }).map(([k, n]) => h('button', { type: 'button', ariaPressed: String(k === modo), onclick: () => { modo = k; localStorage.setItem('volver-viaje', k); pintaModos() } }, n)))
async function irA(id, { orden = true } = {}) {
  const s = sitioDe(id); if (!s || viajando) return; if (contando) colgar(false); if (orden) mandar({ tipo: 'ir', id }); const i = s.recuerdos.findIndex(r => r.id === id), r = s.recuerdos[i]
  if (firma(s) === firma(sitio)) { mundo.mirar(mundo.centro(i), 0); mundo.golpe(.2, .5); snd.nieve(.3); await espera(900); return }
  if (orden && sitio) historial.push(sitio.recuerdos[mundo.frente().i].id)
  viajando = true; document.body.classList.add('viaja'); const v = vehiculoDe(r), desde = ultimoFrente ? anio(ultimoFrente) : new Date().getFullYear(), a = anio(r)
  $('#trayecto').hidden = false; $('#trayecto-txt').textContent = `${VOY[v]} hacia ${r.lugar}, ${a}`; osd.estado(a < desde ? 'REBOBINA' : 'AVANZA'); osd.lugar(''); snd.nieve(.6, .22); snd.andar(v)
  const t0 = performance.now(), dur = DURACION[v] * 1000, cuenta = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / dur); osd.fecha(k > .93 ? verFecha(r.fecha) : `${String(1 + Math.random() * 28 | 0).padStart(2, 0)}.${String(1 + Math.random() * 12 | 0).padStart(2, 0)}.${Math.round(desde + (a - desde) * k)}`) }, 90)
  const llega = mundo.viajar(v); await llega; clearInterval(cuenta); snd.parar(); snd.nieve(.9, .2); $('#trayecto').hidden = true
  const s2 = sitioDe(id) || sitios[0]; await mostrar(s2, Math.max(0, s2.recuerdos.findIndex(x => x.id === id))); viajando = false; document.body.classList.remove('viaja'); osd.estado('PLAY'); rotular(true); repite = performance.now() + 4000
}
$('#llegar').onclick = () => { mundo.llegarYa(); mandar({ tipo: 'llegar' }) }

// ---------- teléfono ----------
const frases = t => { const o = []; for (const f of t.replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]*\s*/g) || []) { let l = ''; for (const p of f.trim().split(' ')) { if ((l + ' ' + p).length > 84) { o.push(l); l = p } else l = l ? l + ' ' + p : p } if (l) o.push(l) } return o }
const subtitulo = t => $('#subtitulo').replaceChildren(...(t ? [h('span', {}, t)] : []))
// Solo voces instaladas en el equipo: así el texto no sale a ningún servicio de internet
const vozLocal = () => { const v = (window.speechSynthesis?.getVoices() || []).filter(v => v.localService && v.lang.startsWith('es')); const n = v.find(x => /Diego|Isabela|Paulina|Juan|M[oó]nica|Jorge/.test(x.name) && /AR|UY/.test(x.lang)) || v.find(x => /Paulina|Juan|M[oó]nica|Jorge|Diego/.test(x.name)); if (n) return n; return v.find(x => /AR|UY/.test(x.lang)) || v.find(x => /MX|US|419/.test(x.lang)) || v[0] }
function callar() { snd.bajar(false); if (!contando) return; contando.vivo = false; contando.audio?.pause(); window.speechSynthesis?.cancel() }
async function descolgar(i, k = 0, { orden = true } = {}) {
  if (viajando) return; const r = sitio.recuerdos[i]; if (!r) return; callar(); k = Math.min(k, r.relatos.length - 1); const rel = r.relatos[k], yo = contando = { vivo: true, i, k, id: r.id }
  if (orden) mandar({ tipo: 'telefono', id: r.id, k }); snd.clic(); snd.bajar(true); mundo.descolgar(i); osd.estado('ESCUCHA'); document.body.classList.add('cuenta'); $('#relato').hidden = false; subtitulo('')
  $('#voces').replaceChildren(...r.relatos.map((x, n) => h('button', { ariaPressed: String(n === k), onclick: () => { snd.disco(n + 1); mundo.marcar(n); descolgar(i, n) } }, `${n + 1} ${x.persona}`))); $('#otra-voz').hidden = r.ejemplo || r.relatos.length >= 9
  const callada = PROY ? !esGuia || performance.now() - ultimaOrden < 40000 : false, v = vozLocal(), F = frases(rel.texto || ''), al = !sonido || callada
  $('#fuente').textContent = rel.audio ? 'Voz grabada' : v && !al ? 'Lo lee la computadora' : 'Historia escrita'
  await espera(900); if (!yo.vivo) return
  const leer = async () => { for (const f of F) { if (!yo.vivo) return; subtitulo(f); await espera(1100 + f.length * 62) } }
  if (rel.audio) { const a = yo.audio = new Audio(rel.audio); snd.porTelefono(a); a.muted = al; const fin = new Promise(ok => { a.onended = ok; a.onerror = ok; a.onpause = ok }); if (F.length) leer(); else subtitulo(rel.persona); await a.play().catch(() => {}); await fin }
  else if (v && !al) for (const f of F) { if (!yo.vivo) return; subtitulo(f); await new Promise(ok => { const u = new SpeechSynthesisUtterance(f); u.voice = v; u.lang = v.lang; u.rate = .95; const lim = setTimeout(ok, 3500 + f.length * 110); u.onend = u.onerror = () => { clearTimeout(lim); ok() }; speechSynthesis.speak(u); yo.u = u }) }
  else await leer()
  if (yo.vivo) { yo.termino = true; yo.listo?.(); snd.bajar(false) }
}
const terminaDeContar = () => new Promise(ok => { const c = contando; if (!c || c.termino) return ok(); c.listo = ok; const t = setInterval(() => { if (!c.vivo) { clearInterval(t); ok() } }, 200) })
function colgar(orden = true) { if (!contando) return; if (orden) mandar({ tipo: 'colgar' }); callar(); contando = null; snd.clic(); mundo.colgar(); subtitulo(''); $('#relato').hidden = true; document.body.classList.remove('cuenta'); osd.estado('PLAY') }
$('#colgar').onclick = () => colgar()

// ---------- mirar ----------
const L = $('#lienzo'), dedos = new Map(); let movio = 0, pellizco = 0
if (!PROY) {
  L.addEventListener('pointerdown', e => { L.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); movio = 0; mundo.arrastra = true; mundo.vYaw = 0; L.classList.add('arrastra') })
  L.addEventListener('pointermove', e => {
    const d = dedos.get(e.pointerId); if (!d) { if (e.pointerType === 'mouse') L.classList.toggle('toca', !contando && mundo.tocar(e.clientX, e.clientY) >= 0); return }
    if (dedos.size === 2) { dedos.set(e.pointerId, [e.clientX, e.clientY]); const [a, b] = [...dedos.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pellizco) mundo.mFov = Math.min(92, Math.max(24, mundo.mFov * pellizco / q)); mundo.cerca = mundo.mFov < 62; pellizco = q; movio = 99; return }
    const x = e.clientX - d[0], y = e.clientY - d[1]; movio += Math.abs(x) + Math.abs(y); mundo.girar(x, y); mundo.giro = null; dedos.set(e.pointerId, [e.clientX, e.clientY]) })
  const suelta = e => { if (!dedos.delete(e.pointerId)) return; pellizco = 0; if (!dedos.size) { mundo.arrastra = false; L.classList.remove('arrastra') } if (e.type === 'pointerup' && movio < 6) { const i = contando ? -1 : mundo.tocar(e.clientX, e.clientY); if (i >= 0) descolgar(i); else if (mundo.cerca) mundo.alejar(); else mundo.acercar(e.clientX, e.clientY) } }
  L.addEventListener('pointerup', suelta); L.addEventListener('pointercancel', suelta)
  L.addEventListener('wheel', e => { e.preventDefault(); mundo.mFov = Math.min(92, Math.max(24, mundo.mFov + e.deltaY * .04)); mundo.cerca = mundo.mFov < 62 }, { passive: false })
  const teclas = new Set(); addEventListener('keydown', e => { if (e.target.closest?.('input,textarea,select,dialog')) return; if (e.key === 'Escape' && dentro) volver(); if (e.key.startsWith('Arrow') || /^[wasd]$/i.test(e.key)) { teclas.add(e.key.toLowerCase()); if (e.key.startsWith('Arrow')) e.preventDefault() } }); addEventListener('keyup', e => teclas.delete(e.key.toLowerCase())); addEventListener('blur', () => teclas.clear())
  mundo.teclado = dt => { const k = x => teclas.has(x) ? 1 : 0, g = k('arrowright') - k('arrowleft'), p = k('arrowup') - k('arrowdown'); if (g || p) mundo.girar(-g * dt * 700, p * dt * 500); const f = k('w') - k('s'), l = k('d') - k('a'), y = mundo.yaw, P = mundo.mPaso; P.x += (Math.sin(y) * f + Math.cos(y) * l) * dt * 1.4; P.z += (-Math.cos(y) * f + Math.sin(y) * l) * dt * 1.4; const m = Math.hypot(P.x, P.z); if (m > 1.3) { P.x *= 1.3 / m; P.z *= 1.3 / m } }
  if (matchMedia('(pointer:coarse)').matches && window.isSecureContext && 'DeviceOrientationEvent' in window) { const b = $('#b-giro'); b.hidden = false; b.onclick = async () => { if (mundo.giroVivo) { mundo.giroVivo = false; b.textContent = 'Girar con el teléfono'; return } const p = DeviceOrientationEvent.requestPermission ? await DeviceOrientationEvent.requestPermission().catch(() => 'no') : 'granted'; if (p !== 'granted') { avisar('El teléfono no dio permiso para usar el movimiento.'); return } mundo.giroVivo = true; b.textContent = 'Girar con el dedo' } }
  addEventListener('deviceorientation', e => orientar(e))
}
function orientar(e) { // dirección de la cámara trasera a partir del giroscopio
  if (!mundo.giroVivo || e.alpha == null) return; const g = Math.PI / 180, a = e.alpha * g, b = e.beta * g, c = e.gamma * g, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(c), sg = Math.sin(c)
  const x = -(ca * sg + sa * sb * cg), y = -(sa * sg - ca * sb * cg), z = -(cb * cg), yaw = Math.atan2(x, y), pitch = Math.asin(Math.max(-1, Math.min(1, z))); if (mundo.giro == null) mundo.giro = mundo.yaw - yaw; mundo.mYaw = null; mundo.mPitch = null
  const d = Math.atan2(Math.sin(yaw + mundo.giro - mundo.yaw), Math.cos(yaw + mundo.giro - mundo.yaw)); mundo.yaw += d * .35; mundo.pitch += (pitch - mundo.pitch) * .35; mundo.vYaw = 0 }

// ---------- proyección ----------
function mandar(m) { if (!PROY ? $('#dirigir').checked : esGuia) canal.postMessage(m) }
canal.onmessage = async ({ data: m }) => {
  if (!PROY) { if (m.tipo === 'hola' && sitio && $('#dirigir').checked && dentro) { repite = performance.now() + 25000; mandar({ tipo: 'ir', id: sitio.recuerdos[mundo.frente().i].id }) } return } if (m.tipo === 'refresca') { if (!esGuia) { await traer(); await refrescar() } return } if (!dentro) return; if (!m.auto) ultimaOrden = performance.now()
  if (m.tipo === 'pose') { if (!viajando || m.viaja) { mundo.mirar(m.yaw, m.pitch); if (salida === 'pantalla') mundo.mFov = m.fov } }
  else if (m.tipo === 'ir') { if (!contando || !m.auto) await irA(m.id, { orden: false }) } else if (m.tipo === 'llegar') mundo.llegarYa()
  else if (m.tipo === 'telefono') { for (let n = 0; viajando && n < 80; n++) await espera(200); const s = sitioDe(m.id); if (firma(s) !== firma(sitio)) await mostrar(s); descolgar(sitio.recuerdos.findIndex(r => r.id === m.id), m.k, { orden: false }) } else if (m.tipo === 'colgar') colgar(false)
}
let repite = 0, ultRepe = 0, ultPose = 0, poseAnt = ''
function mandarPose(t) { if (t - ultPose < 45) return; ultPose = t; const p = `${mundo.yaw.toFixed(3)},${mundo.pitch.toFixed(3)},${mundo.mFov | 0}`; if (p === poseAnt && (t > repite || t - ultRepe < 1000)) return; poseAnt = p; ultRepe = t; mandar({ tipo: 'pose', yaw: mundo.yaw, pitch: mundo.pitch, fov: mundo.mFov, viaja: viajando, auto: PROY }) }
async function recorrerSola() {
  let n = 0; for (;;) {
    await espera(300); if (performance.now() - ultimaOrden < 40000 || viajando || !recuerdos.length) continue; if (contando) colgar()
    const todos = sitios.flatMap(s => s.recuerdos), id = pendientes.shift() || todos[n++ % todos.length].id; if (!recuerdos.some(r => r.id === id)) continue
    await irA(id); const libre = () => performance.now() - ultimaOrden > 40000 && !pendientes.length; const i = sitio.recuerdos.findIndex(r => r.id === id), c = mundo.centro(i)
    mundo.deriva = true; for (let q = 0; q < 40 && libre(); q++) await espera(200); mundo.deriva = false; if (performance.now() - ultimaOrden < 40000) continue
    mundo.mirar(c, 0); await espera(1400); mundo.sonar(i); snd.timbre(); await espera(1500)
    for (let k = 0; k < sitio.recuerdos[i]?.relatos.length && performance.now() - ultimaOrden > 40000; k++) { descolgar(i, k); await terminaDeContar(); await espera(900) }
    if (performance.now() - ultimaOrden > 40000) { colgar(); await espera(1200) }
  }
}

// ---------- en vivo ----------
let tAviso; function avisar(t, ir) { const a = $('#aviso'); $('p', a).textContent = t; const b = $('button', a); b.hidden = !ir; b.onclick = () => { a.hidden = true; ir() }; a.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => (a.hidden = true), ir ? 14000 : 6000) }
const mios = new Set()
async function refrescar(id) { const f = firma(sitio), r = sitio?.recuerdos[mundo.frente().i]; agrupar(); if (sitio) pintaRecorrido(); if (!sitios.length) return; const s = (r && sitioDe(r.id)) || sitios[0]; if (viajando) return; if (firma(s) !== f) { if (contando) { setTimeout(() => refrescar(id), 1500); return } await mostrar(s, Math.max(0, s.recuerdos.findIndex(x => x.id === (id && s.recuerdos.some(y => y.id === id) ? id : r?.id)))) } else { sitio = s; etiquetar() } }
function escucharSala() {
  if (PROY && !esGuia) return // las otras paredes siguen a la primera
  const f = new EventSource('/api/vivo'); let cayo = false; if (esGuia) for (const t of ['nuevo', 'voz', 'fuera', 'todo']) f.addEventListener(t, () => canal.postMessage({ tipo: 'refresca' }))
  f.onerror = () => { cayo = true }; f.onopen = async () => { if (cayo) { cayo = false; await traer(); refrescar() } }
  f.addEventListener('nuevo', async e => { const r = JSON.parse(e.data); if (!recuerdos.some(x => x.id === r.id)) recuerdos.push(r); const aqui = sitio && !viajando && !r.es360 && clave(r.lugar) === clave(sitio.nombre); await refrescar(aqui ? r.id : null); await espera(600); if (mios.has(r.id)) return; if (PROY) { pendientes.push(r.id); avisar(`${r.relatos[0].persona} sumó ${r.lugar}, ${anio(r)}`) } else avisar(`${r.relatos[0].persona} sumó ${r.lugar}, ${anio(r)}`, dentro ? () => irA(r.id) : null) })
  f.addEventListener('voz', async e => { const d = JSON.parse(e.data), i = recuerdos.findIndex(x => x.id === d.id); if (i >= 0) recuerdos[i] = d.recuerdo; await refrescar(); const n = d.recuerdo.relatos.at(-1); await espera(600); if (!mios.has(n.id)) avisar(`${n.persona} sumó su voz a ${d.recuerdo.lugar}`) })
  f.addEventListener('fuera', e => { const { ids } = JSON.parse(e.data); recuerdos = recuerdos.filter(r => !ids.includes(r.id)); if (contando && ids.includes(contando.id)) colgar(); refrescar(); if ($('#d-viajar').open) indice() })
  f.addEventListener('todo', async () => { if (contando) colgar(); await traer(); await refrescar(); if ($('#d-viajar').open) indice() })
}

// ---------- ventanas ----------
const abrir = d => { d.showModal(); d.classList.add('ab') }; $$('dialog').forEach(d => { $('.cerrar', d).onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) d.close() }) })
function indice() {
  $('#indice').replaceChildren(...(sitios.length ? sitios.map(s => h('section', {}, h('h3', {}, s.nombre), ...s.recuerdos.map(r => { const q = h('button', { className: 'quitar' }, 'Quitar'); q.onclick = async () => { if (q.dataset.seguro) { q.disabled = true; await pedir('/api/recuerdos/' + r.id, 'DELETE').catch(e => avisar(e.message)) } else { q.dataset.seguro = 1; q.textContent = '¿Borrar?'; setTimeout(() => { delete q.dataset.seguro; q.textContent = 'Quitar' }, 4000) } }
    return h('div', { className: 'r' }, h('button', { className: 'ir', onclick: () => { $('#d-viajar').close(); irA(r.id) } }, h('img', { src: r.foto, alt: '', loading: 'lazy' }), h('span', {}, String(anio(r))), h('span', {}, r.relatos.map(x => x.persona).join(', '))), local ? q : null) }))) : [h('p', {}, 'Todavía no hay fotos. Suma la primera y el espacio empieza ahí.')]))
  const hay = recuerdos.some(r => r.ejemplo), b = $('#ejemplos'); b.parentElement.hidden = !local; b.textContent = hay ? 'Quitar los ejemplos' : 'Volver a poner los ejemplos'; b.onclick = () => pedir('/api/ejemplos', hay ? 'DELETE' : 'POST').catch(e => avisar(e.message))
}
$('#b-viajar').onclick = () => { pintaModos(); indice(); abrir($('#d-viajar')) }
$('#b-sonido').onclick = e => { sonido = !sonido; snd.silencio(!sonido); if (!sonido) speechSynthesis?.cancel(); e.target.textContent = 'Sonido: ' + (sonido ? 'sí' : 'no'); e.target.ariaPressed = String(sonido) }
snd.ambienteSonido(ambienteSi); $('#b-ambiente').textContent = 'Ambiente: ' + (ambienteSi ? 'sí' : 'no'); $('#b-ambiente').ariaPressed = String(ambienteSi)
$('#b-ambiente').onclick = e => { ambienteSi = !ambienteSi; snd.ambienteSonido(ambienteSi); localStorage.setItem('volver-ambiente', ambienteSi ? 'sí' : 'no'); e.target.textContent = 'Ambiente: ' + (ambienteSi ? 'sí' : 'no'); e.target.ariaPressed = String(ambienteSi) }
// relato (texto o voz), compartido por los dos formularios
function campoRelato(caja) {
  caja.append($('#t-relato').content.cloneNode(true)); const b = $('.g-voz', caja), est = $('.g-estado', caja), au = $('audio', caja); let rec, audio = null, t0, reloj
  const estado = { get audio() { return audio }, limpiar() { rec?.state === 'recording' && rec.stop(); audio = null; au.hidden = true; est.textContent = ''; b.textContent = 'Grabar con la voz' }, get graba() { return rec?.state === 'recording' } }
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { b.hidden = true; est.textContent = 'Para grabar la voz hace falta el enlace seguro.' }
  b.onclick = async () => {
    if (rec?.state === 'recording') return rec.stop(); let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { est.textContent = 'No hay permiso para usar el micrófono. Puedes escribir la historia.'; return }
    const tipo = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t)), p = []; rec = new MediaRecorder(s, { mimeType: tipo, audioBitsPerSecond: 96000 }); rec.ondataavailable = e => p.push(e.data)
    rec.onstop = () => { clearInterval(reloj); s.getTracks().forEach(t => t.stop()); const bl = new Blob(p, { type: tipo.split(';')[0] }), f = new FileReader(); f.onload = () => { audio = f.result; au.src = URL.createObjectURL(bl); au.hidden = false; est.textContent = ''; b.textContent = 'Grabar de nuevo' }; f.readAsDataURL(bl) }
    rec.start(); t0 = Date.now(); b.textContent = 'Parar'; reloj = setInterval(() => { const q = (Date.now() - t0) / 1000 | 0; est.textContent = `Grabando ${q / 60 | 0}:${String(q % 60).padStart(2, 0)}`; if (q >= 240) rec.stop() }, 250)
  }; return estado
}
const dS = $('#d-sumar'), fS = $('form', dS), rS = campoRelato($('.de-relato', dS)), dV = $('#d-voz'), fV = $('form', dV), rV = campoRelato($('.de-relato', dV)); let foto = null, flujo = null
fS.region.append(...Object.keys(REGIONES).map(r => new Option(r, r)))
fS.provincia.append(...Object.keys(PROVINCIAS).map(p => new Option(p, p)))
// Elegir una provincia sugiere su región, sin pisar la que ya se eligió
fS.provincia.onchange = () => { const p = PROVINCIAS[fS.provincia.value]; if (p && !fS.region.value) fS.region.value = p.region }
const verToma = q => { $('.toma video').hidden = q !== 'video'; $('.toma img').hidden = q !== 'img'; $('.toma .vacio').hidden = !!q; $('#disparar').hidden = q !== 'video'; $('#abrir-camara').hidden = q === 'video'; $('#abrir-camara').textContent = q === 'img' ? 'Tomar otra' : 'Abrir la cámara' }
const apagar = () => { flujo?.getTracks().forEach(t => t.stop()); flujo = null }
function usarFoto(src, w, hh) { const as = w / hh, max = as > 1.9 ? 4096 : 2600, k = Math.min(1, max / Math.max(w, hh)), c = h('canvas', { width: Math.round(w * k), height: Math.round(hh * k) }); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); foto = c.toDataURL('image/jpeg', .88); $('.toma img').src = foto; $('#l-360').hidden = Math.abs(as - 2) > .06; if (Math.abs(as - 2) > .06) fS.es360.checked = false; verToma('img'); $('.error', dS).textContent = '' }
$('#abrir-camara').onclick = async () => { if (!navigator.mediaDevices?.getUserMedia) { const a = $('#archivo'); a.setAttribute('capture', 'environment'); a.click(); a.removeAttribute('capture'); return } try { flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } } }) } catch { $('.error', dS).textContent = 'No hay permiso para usar la cámara. Puedes elegir un archivo.'; return } if (!dS.open) return apagar(); const v = $('.toma video'); v.srcObject = flujo; await v.play(); verToma('video') }
$('#disparar').onclick = () => { const v = $('.toma video'); if (!v.videoWidth) return; usarFoto(v, v.videoWidth, v.videoHeight); apagar(); snd.clic() }
$('#archivo').onchange = async e => { const a = e.target.files[0]; e.target.value = ''; if (!a) return; apagar(); try { const b = await createImageBitmap(a); usarFoto(b, b.width, b.height) } catch { $('.error', dS).textContent = 'Este navegador no puede abrir esa imagen. Prueba con un JPG o un PNG.' } }
$('#b-sumar').onclick = () => { fS.reset(); rS.limpiar(); foto = null; verToma(null); $('#l-360').hidden = true; $('.error', dS).textContent = ''; $('#lugares').replaceChildren(...[...new Set(recuerdos.filter(r => !r.ejemplo).map(r => r.lugar))].map(v => h('option', { value: v }))); abrir(dS) }
dS.addEventListener('close', () => { apagar(); rS.graba && rS.limpiar() }); dV.addEventListener('close', () => rV.graba && rV.limpiar())
function leerFecha(t) { t = t.trim(); let m; if (/^\d{4}$/.test(t)) return t; if ((m = /^(\d{1,2})[\/.-](\d{4})$/.exec(t))) return `${m[2]}-${m[1].padStart(2, 0)}`; if ((m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(t))) return `${m[3]}-${m[2].padStart(2, 0)}-${m[1].padStart(2, 0)}`; return '' }
function enviar(f, d, armar, bueno) { f.onsubmit = async e => { e.preventDefault(); const er = $('.error', d), b = $('footer .lleno', d); er.textContent = ''; let x; try { x = armar() } catch (q) { er.textContent = q.message; return } b.disabled = true; const t = b.textContent; b.textContent = 'Guardando'; try { const r = await pedir(...x); d.close(); await bueno(r) } catch (q) { er.textContent = q.message } finally { b.disabled = false; b.textContent = t } } }
const pide = (c, m) => { if (!c) throw new Error(m) }
const relatoDe = (f, r) => { pide(!r.graba, 'Para la grabación antes de guardar.'); pide(f.persona.value.trim(), 'Falta el nombre de quien cuenta.'); pide(f.texto.value.trim() || r.audio, 'Escribe la historia o grábala con la voz.'); return { persona: f.persona.value, texto: f.texto.value, audio: r.audio || undefined } }
enviar(fS, dS, () => { pide(foto, 'Falta la foto. Tómala con la cámara o elige un archivo.'); pide(fS.lugar.value.trim(), 'Falta el lugar.'); pide(fS.region.value, 'Elige la región de la foto.'); const fe = leerFecha(fS.fecha.value); pide(fe, 'Escribe un año, como 1987, o una fecha, como 14/03/1987.'); return ['/api/recuerdos', 'POST', { foto, lugar: fS.lugar.value, region: fS.region.value, provincia: fS.provincia.value || undefined, fecha: fe, vehiculo: fS.vehiculo.value, es360: fS.es360.checked, ...relatoDe(fS, rS) }] }, async r => { mios.add(r.id); if (!recuerdos.some(x => x.id === r.id)) recuerdos.push(r); agrupar(); await irA(r.id) })
let vozPara; $('#otra-voz').onclick = () => { vozPara = contando.id; colgar(); fV.reset(); rV.limpiar(); $('.error', dV).textContent = ''; abrir(dV) }
enviar(fV, dV, () => ['/api/recuerdos/' + vozPara + '/relatos', 'POST', relatoDe(fV, rV)], async r => { mios.add(r.relatos.at(-1).id); const i = recuerdos.findIndex(x => x.id === r.id); recuerdos[i] = r; await refrescar(); descolgar(sitio.recuerdos.findIndex(x => x.id === r.id), r.relatos.length - 1) })
// proyectar
const dP = $('#d-proyectar'), fP = $('form', dP); fP.onchange = () => { $('#paredes').hidden = fP.salida.value !== 'pared' }; $('#b-proyectar').onclick = () => { $('.error', dP).textContent = ''; abrir(dP) }
$('#abrir-proyeccion').onclick = () => { const s = fP.salida.value, n = s === 'pared' ? Math.min(8, Math.max(2, +fP.paredes.value || 3)) : 1, arco = Math.min(360, Math.max(60, +fP.arco.value || 270)); let falla = false; for (let i = 1; i <= n; i++) { const w = window.open(`/?proyeccion=${s}&pared=${i}&paredes=${n}&arco=${arco}`, 'volver-' + s + i, `width=960,height=${s === '360' ? 480 : 600},left=${60 + i * 50},top=${60 + i * 40}`); if (!w) falla = true } if (falla) $('.error', dP).textContent = 'El navegador bloqueó alguna ventana. Permite las ventanas emergentes de esta página y vuelve a intentarlo.'; else dP.close() }
// invitar
async function pintarSala(d) {
  const c = $('#invitar'); if (!d.abierta) { const b = h('button', { className: 'lleno' }, 'Abrir la sala'); b.onclick = async () => { b.disabled = true; try { pintarSala(await pedir('/api/sala', 'POST', { abrir: true })) } catch (e) { b.disabled = false; avisar(e.message) } }; c.replaceChildren(h('p', {}, 'Las personas conectadas al mismo wifi podrán entrar con un código, mirar todo lo que hay y sumar sus fotos.'), h('p', { className: 'nota' }, 'Mientras la sala esté cerrada, solo se ve en esta computadora. Si el Mac pregunta si acepta conexiones, elige Permitir.'), b); return }
  const e = d.enlaces[0]; if (!e) { c.replaceChildren(h('p', {}, 'Esta computadora no está conectada a ninguna red. Conéctala al wifi y vuelve a abrir la sala.')); await pedir('/api/sala', 'POST', { abrir: false }); return }
  const ver = u => { const q = qrcode(0, 'M'); q.addData(u); q.make(); return [h('img', { className: 'qr', alt: 'Código para entrar a la sala', src: q.createDataURL(8, 0) }), h('code', {}, u)] }; const z = h('div', { style: 'display:grid;gap:12px' }, ...ver(e.simple)), nota = h('p', { className: 'nota' }), textos = ['Con este código se mira, se toma una foto y se escribe la historia.', 'Este código también permite girar moviendo el teléfono y grabar la voz. El teléfono mostrará un aviso porque el certificado lo creó tu propio Mac; hay que aceptarlo para seguir.']; nota.textContent = textos[0]
  const cam = e.seguro ? h('button', {}, 'Usar el enlace con voz y movimiento') : null; let seg = false; if (cam) cam.onclick = () => { seg = !seg; z.replaceChildren(...ver(seg ? e.seguro : e.simple)); nota.textContent = textos[+seg]; cam.textContent = seg ? 'Usar el enlace simple' : 'Usar el enlace con voz y movimiento' }
  c.replaceChildren(h('p', {}, 'Pide que escaneen este código desde el mismo wifi.'), z, nota, cam || '', h('button', { onclick: async () => pintarSala(await pedir('/api/sala', 'POST', { abrir: false })) }, 'Cerrar la sala'))
}
$('#b-invitar').onclick = async () => { abrir($('#d-invitar')); pintarSala(await pedir('/api/sala')) }

// ---------- latido ----------
let ant = performance.now(), mirado = -1, tMirada = 0
function latido(t) {
  requestAnimationFrame(latido); const dt = Math.max(.001, (t - ant) / 1000); ant = t; mundo.teclado?.(Math.min(dt, .1)); if (mundo.deriva) { mundo.mYaw = null; mundo.yaw += dt * .11 }
  if (cargando) mundo.nieve = 1; mundo.cuadro(dt); document.body.classList.toggle('cerca', !!mundo.cerca); if (!sitio) return; rotular(); if (dentro) mandarPose(t); if (PROY || viajando || contando) return
  $$('#etiquetas button').forEach((b, i) => { const p = mundo.enPantalla(i); b.style.display = p ? '' : 'none'; if (p) b.style.transform = `translate(${Math.max(b.offsetWidth / 2 + 8, Math.min(innerWidth - b.offsetWidth / 2 - 8, p.x))}px,${p.y}px) translate(-50%,-115%)` })  // sin salirse de la pantalla
  const f = mundo.frente(); if (!dentro || f.d > .22) { mirado = -1; tMirada = 0 } else if (f.i !== mirado) { tMirada += dt; if (tMirada > 1.6) { mirado = f.i; tMirada = 0; mundo.sonar(f.i); snd.timbre() } }
}
let cargando = true
async function empezar() {
  if (!PROY) mundo.portada = true; requestAnimationFrame(latido)
  try { await Promise.all([traer(), mundo.cargar(), document.fonts.load('30px Cinta')]) } catch (e) { osd.estado('SIN SEÑAL'); avisar(e.message); return }
  const s = sitios.find(x => x.recuerdos.some(r => !r.ejemplo)) || sitios.find(x => x.recuerdos.length > 1) || sitios[0]; if (s) { sitio = s; await mundo.ponerSitio(s, 0); etiquetar(); rotular(true) }
  cargando = false; escucharSala()
  if (PROY) { document.body.className = 'proyecta' + (salida === 'pantalla' ? '' : ' envuelve'); $('#portada').hidden = true; $('#telon').hidden = false; $('#telon-txt').textContent = salida === 'pared' ? `Pared ${num('pared', 1)} de ${num('paredes', 1)}. Lleva esta ventana a su proyector y pulsa el botón.` : 'Lleva esta ventana a la pantalla que vas a proyectar y pulsa el botón.'
    $('#telon button').onclick = () => { document.documentElement.requestFullscreen?.().catch(() => {}); if (!esGuia) sonido = false; snd.encender(); $('#telon').hidden = true; document.body.classList.add('empezo'); dentro = true; canal.postMessage({ tipo: 'hola' }); if (esGuia) recorrerSola() } }
  else { $('#entrar').disabled = false; $('#entrar').textContent = 'Entrar'; $('#entrar').onclick = () => { snd.encender(); snd.nieve(.7, .2); mundo.golpe(1, 1); mundo.portada = false; mundo.ue.uForma.value = 0; $('#portada').remove(); document.body.classList.remove('portada'); dentro = true; if (!recuerdos.length) $('#b-sumar').click() } }
}
window.speechSynthesis?.getVoices(); window.volver = { mundo, get estado() { return { viajando, contando, sitio, recuerdos } }, irA, descolgar, colgar }
empezar()
