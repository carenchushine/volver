import { Mundo, VEHICULOS, DURACION } from './mundo.js'
import { REGIONES, PROVINCIAS } from './regiones.mjs'
import { climaDe } from './clima.mjs'
import * as imp from './importar.js'
import { MapaPuertas } from './puertas.js'
import * as snd from './sonido.js'
import qrcode from './lib/qrcode.mjs'
const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)]
const h = (t, a = {}, ...n) => { const e = document.createElement(t); for (const k in a) k in e ? (e[k] = a[k]) : e.setAttribute(k, a[k]); e.append(...n.filter(x => x != null)); return e }
const Q = new URLSearchParams(location.search), PROY = Q.has('proyeccion'), salida = Q.get('proyeccion') || 'pantalla', num = (k, d) => +(Q.get(k) || d)
const mundo = new Mundo($('#lienzo'), PROY ? { salida, pared: num('pared', 1), paredes: num('paredes', 1), arco: num('arco', 360) } : {})
const calma = matchMedia('(prefers-reduced-motion:reduce)'); mundo.fx = calma.matches ? .2 : 1
const canal = new BroadcastChannel('volver'); const esGuia = PROY && num('pared', 1) === 1
let recuerdos = [], sitios = [], sitio = null, local = false, contando = null, viajando = false, dentro = false, ultimaOrden = -1e9, pendientes = [], sonido = true, ambienteSi = localStorage.getItem('volver-ambiente') !== 'no'
// Lugar del ambiente sonoro. Por ahora: ?ambiente=costa para escuchar, o el campo region de la foto (fase 4).
const AMB_PRUEBA = new URLSearchParams(location.search).get('ambiente'), regionDe = s => s?.recuerdos.find(r => r.region)?.region || null, ambienteDe = s => AMB_PRUEBA || (REGIONES[regionDe(s)]?.sonido ?? null)

// ---------- datos ----------
const clave = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(), anio = r => +r.fecha.slice(0, 4), verFecha = f => f.split('-').reverse().join('.')
// El medio de viaje lo decide la sala de destino (fecha y región); quien visita solo elige a dónde ir
const vehiculoDe = r => { const y = anio(r), g = r.region
  if (g === 'Interior de casa' || y < 1890) return 'pie'
  if ((g === 'Litoral' || g === 'Mesopotamia') && y < 1970) return 'nadar'
  if (g === 'Buenos Aires' && y >= 1930) return 'colectivo'
  if ((g === 'Cuyo' || g === 'Monte y sierras') && y >= 1960 && y < 1975) return 'bici'
  return y < 1925 ? 'carreta' : y < 1945 ? 'tren' : y < 1960 ? 'sulky' : y < 1988 ? 'kombi' : 'gol' }
const VOY = { pie: 'A pie', nadar: 'Nadando', bici: 'En bicicleta', tren: 'En tren', colectivo: 'En colectivo', carreta: 'En carreta', sulky: 'En sulky', kombi: 'En una Kombi', gol: 'En un Volkswagen de los 90' }
const SIN_NOMBRE = 'Por nombrar', cuando = r => r.sinFecha ? 'Sin fecha' : String(anio(r))
function agrupar() {
  const salas = []
  for (const r of [...recuerdos].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado - b.creado)) {
    const ev = r.evento ? clave(r.evento) : '', k = r.es360 || r.lugar === SIN_NOMBRE ? r.id : ev ? `ev:${ev}:${anio(r)}` : `lu:${clave(r.lugar)}`
    let s = salas.findLast(s => s.k === k && (ev || r.es360 || anio(r) - s.desde <= 5))
    if (!s && !ev && !r.es360 && r.fecha.length === 10) s = salas.find(s => !s.k.startsWith('ev:') && s.l.some(x => x.fecha === r.fecha))
    s ? s.l.push(r) : salas.push({ k, desde: anio(r), l: [r] })
  }
  sitios = []; for (const { k, desde, l } of salas) for (let i = 0; i < l.length; i += 5) sitios.push({ clave: k + ':' + desde + '#' + i / 5, nombre: l[0].evento || l[0].lugar, recuerdos: l.slice(i, i + 5), tono: 0 })
}
const sitioDe = id => sitios.find(s => s.recuerdos.some(r => r.id === id)), firma = s => s && s.clave + s.recuerdos.map(r => r.id).join()
async function pedir(u, m = 'GET', d) { let r; try { r = await fetch(u, { method: m, headers: d ? { 'Content-Type': 'application/json' } : {}, body: d && JSON.stringify(d) }) } catch { throw new Error('No hay conexión con la sala. Comprueba que Volver siga abierto en la computadora.') } const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'No se pudo completar. Vuelve a intentarlo.'); return j }
async function traer() { const d = await pedir('/api/recuerdos'); recuerdos = d.recuerdos.some(r => !r.ejemplo) ? d.recuerdos.filter(r => !r.ejemplo || r.id === 'ej-ruta') : d.recuerdos; local = d.local; agrupar(); document.body.classList.toggle('es-local', local); $('#b-invitar').hidden = !local; $('#b-proyectar').hidden = !local || matchMedia('(pointer:coarse) and (max-width:760px)').matches }

// ---------- rótulos ----------
const osd = { estado(t) { $('#osd-estado').firstChild.data = t }, fecha(t) { $('#osd-fecha').textContent = t }, lugar(t) { $('#osd-lugar').textContent = t } }
let ultimoFrente = null
function rotular(forzar) { if (!sitio || viajando) return; const r = sitio.recuerdos[mundo.frente().i]; if (!r || (!forzar && r === ultimoFrente)) return; ultimoFrente = r; osd.fecha(r.sinFecha ? '--.--.----' : verFecha(r.fecha)); osd.lugar(r.lugar); $('#b-fecha').hidden = !local || PROY; if (!$('#ed-fecha').hidden && editandoFecha !== r.id) cerrarFecha(); $('#rotulo').textContent = [cuando(r) + (r.fechaMuestra ? ' (fecha de muestra)' : ''), r.evento, r.lugar.replace(/[\s\-–·,]+$/, '')].filter(Boolean).join('  ·  '); pintaRecorrido() }
// Puertas a la foto anterior y a la siguiente, y línea de tiempo por año
function pintaRecorrido() {
  if (PROY) return
  const todos = [...recuerdos].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado - b.creado), aqui = sitio?.recuerdos[mundo.frente().i]?.id, k = todos.findIndex(r => r.id === aqui)
  $('#linea').replaceChildren(...(todos.length > 1 ? todos.map(r => h('button', { type: 'button', title: r.lugar, ariaLabel: `${cuando(r)}, ${r.lugar}`, ariaCurrent: String(r.id === aqui), className: r.relatos.length ? 'con-voz' : '', onclick: () => irA(r.id) }, r.sinFecha ? 's/f' : String(anio(r)))) : []))
  $('#linea [aria-current=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  for (const [sel, r, flecha] of [['#puerta-ant', todos[k - 1], '◀'], ['#puerta-sig', todos[k + 1], '▶']]) {
    const p = $(sel); p.hidden = k < 0 || !r; if (p.hidden) continue; p.classList.toggle('con-voz', !!r.relatos.length)
    p.replaceChildren(h('img', { src: r.foto, alt: '' }), h('span', {}, flecha === '◀' ? `◀ ${r.sinFecha ? 's/f' : anio(r)}` : `${r.sinFecha ? 's/f' : anio(r)} ▶`)); p.ariaLabel = `Nadar hasta ${r.lugar}, ${cuando(r)}`; p.onclick = () => irNadando(r.id)
  }
}
// Clima: se elige por la foto (semilla fija), la región y la provincia. Apagado o en la proyección, no suena ni se ve.
let climaSi = localStorage.getItem('volver-clima') !== 'no'
const climaDeSitio = s => climaSi && !PROY ? climaDe(regionDe(s), s?.recuerdos.find(r => r.provincia)?.provincia, s?.recuerdos[0]?.id) : null
function etiquetar() { mundo.ambientar(regionDe(sitio)); mundo.clima(climaDeSitio(sitio)); if (!PROY) snd.climaSonido(climaDeSitio(sitio)); if (!PROY) snd.ambiente(ambienteDe(sitio)); $('#etiquetas').replaceChildren(...(sitio?.recuerdos || []).map((r, i) => h('button', { onclick: () => descolgar(i), onfocus: () => mundo.mirar(mundo.centro(i)) }, !r.relatos.length ? 'Contar la historia' : r.relatos.length > 1 ? `Escuchar a ${r.relatos.length} personas` : `Escuchar a ${r.relatos[0].persona}`))) }
async function mostrar(s, i = 0) { sitio = s; mundo.golpe(1, .7); await mundo.ponerSitio(s, i); etiquetar(); rotular(true) }

// ---------- viajar ----------
const espera = ms => new Promise(r => setTimeout(r, ms))
// Volver: primero deshace el acercamiento o cuelga; después sale de la sala a la videoteca
let tCartel, enVideoteca = !PROY, desdeMapa = true, enMapa = false, mapa = null
async function volver() {
  if (viajando || enVideoteca) return; if (mundo.cerca) return mundo.alejar(); if (contando) return colgar()
  salirDeSala()
}
let saliendo = false
async function salirDeSala() {
  if (viajando || enVideoteca || PROY || saliendo) return
  cerrarFecha()
  saliendo = true; colgar(); soltarVideo(); mundo.alejar(); snd.cruzar(-1); document.body.classList.add('saliendo'); await mundo.salir(); saliendo = false; snd.ambiente(null); snd.climaSonido(null); enVideoteca = true; document.body.classList.add('lobby'); indice(); if (desdeMapa) await abrirMapa(); else $('#videoteca .entrar')?.focus({ preventScroll: true }); document.body.classList.remove('saliendo'); mundo.egreso = null
}
// Mapa de puertas: la otra forma de elegir sala
const puertasDeSalas = () => [...recuerdos].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado - b.creado).map(r => ({ id: r.id, voz: !!r.relatos.length, nivel: r.sinFecha ? 1 : anio(r) < 1970 ? 0 : anio(r) < 2000 ? 1 : 2, anio: r.sinFecha ? 'S/F' : String(anio(r)), titulo: (r.evento || r.lugar).replace(/[\s\-–·,]+$/, ''), fotoUrl: r.foto }))
// De una sala a otra por las puertas: salir, nadar hasta la elegida, abrirla y entrar
async function irNadando(id) {
  if (viajando || saliendo || enMapa || enVideoteca) return; const de = sitio?.recuerdos[mundo.frente().i]?.id, r = recuerdos.find(x => x.id === id); if (!r) return
  saliendo = true; colgar(); soltarVideo(); mundo.alejar(); document.body.classList.add('saliendo'); await mundo.salir()
  snd.ambiente(null); snd.climaSonido(null); enVideoteca = true; document.body.classList.add('lobby'); desdeMapa = true; mandar({ tipo: 'ir', id })
  await abrirMapa(de); document.body.classList.remove('saliendo'); mundo.egreso = null; saliendo = false; if (!enMapa) return
  mapa.ir(id); $('#cartel span').textContent = 'Nadando hacia'; $('#cartel b').textContent = `${cuando(r)}  ·  ${r.lugar.replace(/[\s\-–·,]+$/, '')}`; $('#cartel').hidden = false; clearTimeout(tCartel); tCartel = setTimeout(() => { $('#cartel').hidden = true }, 3200)
}
async function abrirMapa(desde) {
  snd.encender(); enMapa = true; document.body.classList.add('mapa'); $('#mapa').hidden = false
  try {
    mapa ||= new MapaPuertas($('#lienzo-mapa'), { conTubo: () => mundo.crt, alBrazada: k => snd.brazada(k), alNivel: n => { snd.nave(n); if (nivelAnt != null && n !== nivelAnt) snd.cambiarNivel(n - nivelAnt); nivelAnt = n; $$('#mapa-niveles button').forEach(b => (b.ariaPressed = String(+b.dataset.n === n))); $('#mapa .rot.der').textContent = ['EL FONDO · antes de 1970', 'AGUAS MEDIAS · 1970 a 1999', 'LA SUPERFICIE · desde 2000'][n] }, alCerca: p => { if (p) snd.cercaPuerta(); const b = $('#mapa-abrir'); b.hidden = !p; if (p) { b.textContent = `Abrir  ${p.anio}  ·  ${p.titulo}`; b.onclick = () => mapa.ir(p.id) } }, alElegir: id => { snd.cruzar(1); entrarPorPuerta(id) }, alNadar: si => { if (si) { snd.burbujas(9); $('#mapa-saltar').hidden = false } }, alAbrir: () => snd.puerta() })
    if (typeof desde === 'string') mapa.ultima = desde
    const salas = puertasDeSalas(); await mapa.abrir(salas); if (!enMapa) return mapa.cerrar()
    $('#mapa-puertas').replaceChildren(...salas.map(s => h('button', { type: 'button', ariaLabel: `Nadar hasta ${s.titulo}, ${s.anio}`, title: s.titulo, onclick: () => mapa.ir(s.id) }, s.anio)))
  } catch (e) { cerrarMapa(); avisar('No se pudo abrir el mapa de puertas en este navegador.'); console.error(e) }
}
let nivelAnt = null
function cerrarMapa() { snd.nave(null); nivelAnt = null; enMapa = false; desdeMapa = false; mapa?.cerrar(); document.body.classList.remove('mapa'); $('#mapa').hidden = true; $('#mapa-saltar').hidden = true; $('#cartel').hidden = true; snd.parar() }
async function entrarPorPuerta(id) { document.body.classList.add('llegando', 'por-puerta'); cerrarMapa(); desdeMapa = true; await entrarSala(id, { directo: true }); setTimeout(() => document.body.classList.remove('por-puerta'), 1800) }
$('#mapa-sumar').onclick = () => $('#b-sumar').click()
$('#mapa-ambiente').onclick = () => $('#b-ambiente').click(); $('#mapa-ambiente').textContent = 'Ambiente: ' + (ambienteSi ? 'sí' : 'no')
$('#mapa-menu').addEventListener('click', e => { if (e.target.closest('button')) $('#mapa-menu').open = false })
for (const b of $$('#mapa-niveles button')) b.onclick = () => mapa?.irANivel(+b.dataset.n)
// el sonido necesita un gesto: el primer toque lo enciende
if (!PROY) for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => snd.encender(), { capture: true })
$('#b-mapa').onclick = () => abrirMapa(); $('#mapa-saltar').onclick = () => mapa?.llegar(); $('#mapa-volver').onclick = cerrarMapa
addEventListener('keydown', e => { if (e.key === 'Escape' && enMapa && !document.querySelector('dialog[open]')) cerrarMapa() })
// Entrar a una sala elegida. La primera vez se entra directo; desde otra sala se viaja solo.
async function entrarSala(id, { directo = false } = {}) {
  const s = sitioDe(id); if (!s || viajando) return
  snd.encender(); const otra = !directo && sitio && dentro && firma(s) !== firma(sitio), misma = sitio && firma(s) === firma(sitio), i = s.recuerdos.findIndex(r => r.id === id)
  enVideoteca = false; dentro = true; document.body.classList.remove('lobby'); osd.estado('PLAY')
  if (otra) return irA(id)
  document.body.classList.add('llegando')
  if (misma) { mundo.mirar(mundo.centro(i), 0); etiquetar() } else await mostrar(s, i)
  rotular(true); mundo.entrar(); await espera(150); document.body.classList.remove('llegando')
}
$('#b-atras').onclick = volver
// El botón dice lo que va a hacer: volver un paso, o salir al álbum
function pintaSalir() { const t = mundo.cerca || contando ? '◀◀ Volver' : desdeMapa ? '◀◀ Volver al mapa' : '◀◀ Volver a las salas', b = $('#b-atras'); if (b.textContent !== t) b.textContent = t }
// Los controles se apartan cuando no se usan, para que la sala sea toda foto
let tQuieto; const despierta = () => { document.body.classList.remove('quieto'); clearTimeout(tQuieto); tQuieto = setTimeout(() => document.body.classList.add('quieto'), 3500) }
for (const ev of ['pointermove', 'keydown', 'focusin']) addEventListener(ev, despierta)
let tocoDormido = false; addEventListener('pointerdown', e => { tocoDormido = e.pointerType !== 'mouse' && document.body.classList.contains('quieto'); despierta() }, true); despierta()
async function irA(id, { orden = true } = {}) {
  const s = sitioDe(id); if (!s || viajando) return; if (contando) colgar(false); if (orden) mandar({ tipo: 'ir', id }); const i = s.recuerdos.findIndex(r => r.id === id), r = s.recuerdos[i]
  if (firma(s) === firma(sitio)) { mundo.mirar(mundo.centro(i), 0); mundo.golpe(.2, .5); snd.nieve(.3); await espera(900); return }
  viajando = true; soltarVideo(); document.body.classList.add('viaja'); const v = vehiculoDe(r), desde = ultimoFrente ? anio(ultimoFrente) : new Date().getFullYear(), a = anio(r)
  $('#trayecto').hidden = false; $('#trayecto-txt').textContent = `${VOY[v]} hacia ${r.lugar}, ${a}`; osd.estado(a < desde ? 'REBOBINA' : 'AVANZA'); osd.lugar(''); snd.nieve(.6, .22); snd.andar(v); mundo.tonoViaje = r.relatos.length ? 1 : 0
  // durante el camino ya se ve y se oye el lugar de destino
  mundo.paisaje(r.region); mundo.ambientar(r.region); mundo.clima(climaDeSitio(s)); if (!PROY) { snd.ambiente(ambienteDe(s)); snd.climaSonido(climaDeSitio(s)) }
  const lugar = r.lugar.replace(/[\s\-–·,]+$/, ''), cartel = (arriba, abajo) => { $('#cartel span').textContent = arriba; $('#cartel b').textContent = abajo; $('#cartel').hidden = false; clearTimeout(tCartel); tCartel = setTimeout(() => { $('#cartel').hidden = true }, 3200) }
  cartel(VOY[v], `${a}  ·  ${lugar}`); let avisado = false
  const t0 = performance.now(), dur = DURACION[v] * 1000, cuenta = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / dur); if (k > .76 && !avisado) { avisado = true; cartel('Llegando', `${a}  ·  ${lugar}`) } osd.fecha(k > .93 ? verFecha(r.fecha) : `${String(1 + Math.random() * 28 | 0).padStart(2, 0)}.${String(1 + Math.random() * 12 | 0).padStart(2, 0)}.${Math.round(desde + (a - desde) * k)}`) }, 90)
  const llega = mundo.viajar(v); await llega; clearInterval(cuenta); snd.parar(); $('#trayecto').hidden = true; clearTimeout(tCartel); $('#cartel').hidden = true
  document.body.classList.add('llegando') // fundido a negro mientras se arma la sala
  const s2 = sitioDe(id) || sitios[0]; await mostrar(s2, Math.max(0, s2.recuerdos.findIndex(x => x.id === id))); mundo.entrar(); await espera(150); document.body.classList.remove('llegando'); viajando = false; document.body.classList.remove('viaja'); osd.estado('PLAY'); rotular(true); repite = performance.now() + 4000
}
$('#llegar').onclick = () => { mundo.llegarYa(); mandar({ tipo: 'llegar' }) }

// ---------- teléfono ----------
const frases = t => { const o = []; for (const f of t.replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]*\s*/g) || []) { let l = ''; for (const p of f.trim().split(' ')) { if ((l + ' ' + p).length > 84) { o.push(l); l = p } else l = l ? l + ' ' + p : p } if (l) o.push(l) } return o }
const subtitulo = t => $('#subtitulo').replaceChildren(...(t ? [h('span', {}, t)] : []))
// Solo voces instaladas en el equipo: así el texto no sale a ningún servicio de internet
const vozLocal = () => { const v = (window.speechSynthesis?.getVoices() || []).filter(v => v.localService && v.lang.startsWith('es')); const n = v.find(x => /Diego|Isabela|Paulina|Juan|M[oó]nica|Jorge/.test(x.name) && /AR|UY/.test(x.lang)) || v.find(x => /Paulina|Juan|M[oó]nica|Jorge|Diego/.test(x.name)); if (n) return n; return v.find(x => /AR|UY/.test(x.lang)) || v.find(x => /MX|US|419/.test(x.lang)) || v[0] }
function callar() { snd.bajar(false); snd.tono(false); if (!contando) return; contando.vivo = false; contando.audio?.pause(); window.speechSynthesis?.cancel() }
async function descolgar(i, k = 0, { orden = true } = {}) {
  if (viajando) return; const r = sitio.recuerdos[i]; if (!r) return; callar(); if (!r.relatos.length) return levantar(i, r, orden); vid.pause(); $('#fuente').hidden = false; $('#otra-voz').textContent = 'Sumar otra voz'; k = Math.min(k, r.relatos.length - 1); const rel = r.relatos[k], yo = contando = { vivo: true, i, k, id: r.id }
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
// Sin historia todavía: se levanta el tubo, se oye el tono y se ofrece contarla
function levantar(i, r, orden) {
  vid.pause(); contando = { vivo: true, i, k: 0, id: r.id, mudo: true, termino: true }
  if (orden) mandar({ tipo: 'telefono', id: r.id, k: 0 }); snd.clic(); snd.bajar(true); snd.tono(true); mundo.descolgar(i); osd.estado('ESCUCHA'); document.body.classList.add('cuenta'); $('#relato').hidden = false
  subtitulo('Todavía nadie contó la historia de este recuerdo.'); $('#voces').replaceChildren(); $('#fuente').hidden = true; $('#otra-voz').textContent = 'Contar la historia'; $('#otra-voz').hidden = PROY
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
  const suelta = e => { if (!dedos.delete(e.pointerId)) return; pellizco = 0; if (!dedos.size) { mundo.arrastra = false; L.classList.remove('arrastra') } if (e.type === 'pointerup' && movio < 6) { const i = contando ? -1 : mundo.tocar(e.clientX, e.clientY); if (i >= 0) descolgar(i); else if (tocoDormido) return; else if (mundo.cerca) mundo.alejar(); else mundo.acercar(e.clientX, e.clientY) } }
  L.addEventListener('pointerup', suelta); L.addEventListener('pointercancel', suelta)
  L.addEventListener('wheel', e => { e.preventDefault(); mundo.mFov = Math.min(92, Math.max(24, mundo.mFov + e.deltaY * .04)); mundo.cerca = mundo.mFov < 62 }, { passive: false })
  const teclas = new Set(); addEventListener('keydown', e => { if (enVideoteca || e.target.closest?.('input,textarea,select,dialog')) return; if (e.key === 'Escape' && dentro) volver(); if (e.key.startsWith('Arrow') || /^[wasd]$/i.test(e.key)) { teclas.add(e.key.toLowerCase()); if (e.key.startsWith('Arrow')) e.preventDefault() } }); addEventListener('keyup', e => teclas.delete(e.key.toLowerCase())); addEventListener('blur', () => teclas.clear())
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
  if (!PROY) { if (m.tipo === 'hola' && sitio && !enVideoteca && $('#dirigir').checked && dentro) { repite = performance.now() + 25000; mandar({ tipo: 'ir', id: sitio.recuerdos[mundo.frente().i].id }) } return } if (m.tipo === 'refresca') { if (!esGuia) { await traer(); await refrescar() } return } if (!dentro) return; if (!m.auto) ultimaOrden = performance.now()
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
async function refrescar(id) { const f = firma(sitio), r = sitio?.recuerdos[mundo.frente().i]; agrupar(); if (enVideoteca) { indice(); if (enMapa && sitios.length) abrirMapa(); return } if (sitio) pintaRecorrido(); if (!sitios.length) return salirDeSala(); const s = (r && sitioDe(r.id)) || sitios[0]; if (viajando) return; if (firma(s) !== f) { if (contando) { setTimeout(() => refrescar(id), 1500); return } await mostrar(s, Math.max(0, s.recuerdos.findIndex(x => x.id === (id && s.recuerdos.some(y => y.id === id) ? id : r?.id)))) } else { sitio = s; etiquetar() } }
function escucharSala() {
  if (PROY && !esGuia) return // las otras paredes siguen a la primera
  const f = new EventSource('/api/vivo'); let cayo = false; if (esGuia) for (const t of ['nuevo', 'voz', 'fuera', 'todo']) f.addEventListener(t, () => canal.postMessage({ tipo: 'refresca' }))
  f.onerror = () => { cayo = true }; f.onopen = async () => { if (cayo) { cayo = false; await traer(); refrescar() } }
  f.addEventListener('nuevo', async e => { const r = JSON.parse(e.data); if (!recuerdos.some(x => x.id === r.id)) recuerdos.push(r); await refrescar(r.id); await espera(600); if (mios.has(r.id)) return; const quien = r.relatos[0]?.persona || r.suma || 'Alguien'; if (PROY) { pendientes.push(r.id); avisar(`${quien} sumó ${r.lugar}, ${anio(r)}`) } else avisar(`${quien} sumó ${r.lugar}, ${anio(r)}`, () => entrarSala(r.id)) })
  f.addEventListener('voz', async e => { const d = JSON.parse(e.data), i = recuerdos.findIndex(x => x.id === d.id); if (i >= 0) recuerdos[i] = d.recuerdo; await refrescar(); const n = d.recuerdo.relatos.at(-1); await espera(600); if (!mios.has(n.id)) avisar(`${n.persona} sumó su voz a ${d.recuerdo.lugar}`) })
  f.addEventListener('fuera', e => { const { ids } = JSON.parse(e.data); recuerdos = recuerdos.filter(r => !ids.includes(r.id)); if (contando && ids.includes(contando.id)) colgar(); refrescar(); if (enVideoteca) indice() })
  f.addEventListener('todo', async () => { if (contando) colgar(); await traer(); await refrescar(); if (enVideoteca) indice() })
}

// ---------- ventanas ----------
const abrir = d => { d.showModal(); d.classList.add('ab') }; $$('dialog').forEach(d => { $('.cerrar', d).onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) d.close() }) })
const VISTAS = { salas: 'Salas', anio: 'Año', region: 'Región', evento: 'Evento' }
let vista = localStorage.getItem('volver-vista') || 'salas', filtro = ''
function grupos() {
  if (vista === 'salas') return sitios.map(s => [s.nombre + (s.recuerdos.length > 1 ? `  (${s.recuerdos.length})` : ''), s.recuerdos, s.clave])
  const de = { anio: r => String(anio(r)), region: r => r.region || 'Sin región', evento: r => r.evento ? r.evento[0].toUpperCase() + r.evento.slice(1) : 'Sin evento' }[vista], m = new Map()
  for (const r of [...recuerdos].sort((a, b) => a.fecha.localeCompare(b.fecha))) { const t = de(r), k = clave(t); m.has(k) ? m.get(k)[1].push(r) : m.set(k, [t, [r], k]) }
  return [...m.values()].sort((a, b) => a[0].localeCompare(b[0], 'es', { numeric: true }))
}
function acciones(r) {
  if (!local) return null
  const q = h('button', { className: 'quitar' }, 'Quitar'); q.onclick = async () => { if (q.dataset.seguro) { q.disabled = true; await pedir('/api/recuerdos/' + r.id, 'DELETE').catch(e => avisar(e.message)) } else { q.dataset.seguro = 1; q.textContent = '¿Borrar?'; setTimeout(() => { delete q.dataset.seguro; q.textContent = 'Quitar' }, 4000) } }
  return h('div', { className: 'acciones' }, h('button', { onclick: () => etiquetarRecuerdo(r) }, 'Etiquetar'), q)
}
// Una tarjeta como el rótulo de un casete: miniatura, año, lugar y evento
function tarjeta(l, pie) {
  const r = l[0], anios = [...new Set(l.map(anio))], fechaTxt = anios.length > 1 ? `${anios[0]}–${anios.at(-1)}` : cuando(r), lugar = r.lugar.replace(/[\s\-–·,]+$/, ''), video = l.some(x => x.video)
  const boton = h('button', { className: 'entrar', onclick: () => entrarSala(r.id) }, h('img', { src: r.foto, alt: '', loading: 'lazy' }), h('b', {}, fechaTxt), h('span', {}, lugar), r.evento ? h('em', {}, r.evento) : null, h('small', {}, [l.length > 1 ? `${l.length} recuerdos` : (r.relatos.length ? r.relatos.map(x => x.persona).join(', ') : 'Sin historia todavía'), video ? '▶ con video' : ''].filter(Boolean).join(' · ')))
  return h('article', { className: l.some(x => x.relatos.length) ? 'casete con-voz' : 'casete' }, boton, pie)
}
function indice() {
  const g = grupos(); if (filtro && !g.some(x => x[2] === filtro)) filtro = ''
  $('#album-vistas').replaceChildren(...Object.entries(VISTAS).map(([k, n]) => h('button', { type: 'button', ariaPressed: String(k === vista), onclick: () => { vista = k; filtro = ''; localStorage.setItem('volver-vista', k); indice() } }, n)))
  $('#album-filtro').replaceChildren(...(vista === 'salas' || g.length < 2 ? [] : [['Todo', ''], ...g.map(x => [`${x[0]} (${x[1].length})`, x[2]])].map(([n, k]) => h('button', { type: 'button', ariaPressed: String(k === filtro), onclick: () => { filtro = k; indice() } }, n))))
  const rejilla = (...n) => h('div', { className: 'rejilla' }, ...n)
  $('#indice').replaceChildren(...(!g.length ? [h('p', { className: 'vacia' }, 'Todavía no hay salas. Suma una foto o importa una carpeta.')]
    : vista === 'salas' ? [rejilla(...sitios.map(s => tarjeta(s.recuerdos, s.recuerdos.length === 1 ? acciones(s.recuerdos[0]) : null)))]
    : g.filter(x => !filtro || x[2] === filtro).map(([t, l]) => h('section', {}, h('h3', {}, t), rejilla(...l.map(r => tarjeta([r], acciones(r))))))))
  $('#vt-sub').textContent = g.length ? 'Elige una sala para entrar.' : ''
  const hay = recuerdos.some(r => r.ejemplo), b = $('#ejemplos'); b.hidden = !local; b.textContent = hay ? 'Quitar los ejemplos' : 'Volver a poner los ejemplos'; b.onclick = () => pedir('/api/ejemplos', hay ? 'DELETE' : 'POST').catch(e => avisar(e.message))
}
$('#b-viajar').onclick = () => { desdeMapa = false; salirDeSala() }
$('#b-sonido').onclick = e => { sonido = !sonido; snd.silencio(!sonido); if (!sonido) speechSynthesis?.cancel(); e.target.textContent = 'Sonido: ' + (sonido ? 'sí' : 'no'); e.target.ariaPressed = String(sonido) }
snd.ambienteSonido(ambienteSi); $('#b-ambiente').textContent = 'Ambiente: ' + (ambienteSi ? 'sí' : 'no'); $('#b-ambiente').ariaPressed = String(ambienteSi)
// Efecto de televisor de tubo: se puede apagar y se recuerda
const pintaCrt = () => { $('#b-crt').textContent = 'TV: ' + (mundo.crt ? 'sí' : 'no'); $('#b-crt').ariaPressed = String(mundo.crt); document.body.classList.toggle('tubo', mundo.crt) }
mundo.crt = localStorage.getItem('volver-crt') !== 'no'; pintaCrt()
$('#b-crt').onclick = () => { mundo.crt = !mundo.crt; localStorage.setItem('volver-crt', mundo.crt ? 'sí' : 'no'); pintaCrt() }
$('#b-ambiente').onclick = e => { ambienteSi = !ambienteSi; snd.ambienteSonido(ambienteSi); localStorage.setItem('volver-ambiente', ambienteSi ? 'sí' : 'no'); for (const b of [$('#b-ambiente'), $('#mapa-ambiente')]) { b.textContent = 'Ambiente: ' + (ambienteSi ? 'sí' : 'no'); b.ariaPressed = String(ambienteSi) } e.target.ariaPressed = String(ambienteSi) }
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
$('#b-sumar').onclick = () => { fS.reset(); rS.limpiar(); foto = null; verToma(null); $('#l-360').hidden = true; $('.error', dS).textContent = ''; $('#lugares').replaceChildren(...[...new Set(recuerdos.filter(r => !r.ejemplo).map(r => r.lugar))].map(v => h('option', { value: v }))); sugerencias(); abrir(dS) }
dS.addEventListener('close', () => { apagar(); rS.graba && rS.limpiar() }); dV.addEventListener('close', () => rV.graba && rV.limpiar())
function leerFecha(t) { t = t.trim(); let m; if (/^\d{4}$/.test(t)) return t; if ((m = /^(\d{1,2})[\/.-](\d{4})$/.exec(t))) return `${m[2]}-${m[1].padStart(2, 0)}`; if ((m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(t))) return `${m[3]}-${m[2].padStart(2, 0)}-${m[1].padStart(2, 0)}`; return '' }
function enviar(f, d, armar, bueno) { f.onsubmit = async e => { e.preventDefault(); const er = $('.error', d), b = $('footer .lleno', d); er.textContent = ''; let x; try { x = armar() } catch (q) { er.textContent = q.message; return } b.disabled = true; const t = b.textContent; b.textContent = 'Guardando'; try { const r = await pedir(...x); d.close(); await bueno(r) } catch (q) { er.textContent = q.message } finally { b.disabled = false; b.textContent = t } } }
const pide = (c, m) => { if (!c) throw new Error(m) }
const relatoDe = (f, r) => { pide(!r.graba, 'Para la grabación antes de guardar.'); pide(f.persona.value.trim(), 'Falta el nombre de quien cuenta.'); pide(f.texto.value.trim() || r.audio, 'Escribe la historia o grábala con la voz.'); return { persona: f.persona.value, texto: f.texto.value, audio: r.audio || undefined } }
enviar(fS, dS, () => { pide(foto, 'Falta la foto. Tómala con la cámara o elige un archivo.'); pide(fS.lugar.value.trim(), 'Falta el lugar.'); pide(fS.region.value, 'Elige la región de la foto.'); const fe = leerFecha(fS.fecha.value); pide(fe, 'Escribe un año, como 1987, o una fecha, como 14/03/1987.'); return ['/api/recuerdos', 'POST', { foto, evento: fS.evento.value, lugar: fS.lugar.value, region: fS.region.value, provincia: fS.provincia.value || undefined, fecha: fe, vehiculo: 'auto', es360: fS.es360.checked, ...relatoDe(fS, rS) }] }, async r => { mios.add(r.id); if (!recuerdos.some(x => x.id === r.id)) recuerdos.push(r); agrupar(); if (enVideoteca) { indice(); if (enMapa) abrirMapa(); avisar(`Sumaste ${r.lugar}, ${anio(r)}`, () => entrarSala(r.id)) } else await irA(r.id) })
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


// ---------- video en la sala ----------
const vid = document.createElement('video'); vid.playsInline = true; vid.preload = 'metadata'
let vidDe = null, vidSala = null
function soltarVideo() { if (!vidDe) return; vidDe = null; vid.pause(); vid.removeAttribute('src'); vid.load(); mundo.video(0, null); snd.bajar(false) }
const reloj = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, 0)}`
function pintaVideo() {
  const i = sitio && !viajando && dentro ? mundo.frente().i : -1, r = i >= 0 ? sitio.recuerdos[i] : null, hay = !!r?.video
  if (vidDe && (!hay || r.id !== vidDe || vidSala !== mundo.ims)) soltarVideo()
  $('#video-ctl').hidden = !hay || PROY
  if (!hay) return
  if (PROY && !vidDe) { vid.muted = true; vid.loop = true; verVideo(r, i) }
  const t = $('#v-play'), texto = vidDe && !vid.paused ? '❚❚ Pausa' : '▶ Ver video'; if (t.textContent !== texto) t.textContent = texto
  $('#video-ctl').classList.toggle('andando', !!vidDe && !vid.paused)
  const d = vidDe && isFinite(vid.duration) ? vid.duration : 0; if (document.activeElement !== $('#v-avance')) $('#v-avance').value = d ? vid.currentTime / d * 1000 : 0; $('#v-tiempo').textContent = d ? `${reloj(vid.currentTime)} / ${reloj(d)}` : ''
  if (vidDe && !PROY) vid.muted = !sonido
}
function verVideo(r, i) { vidDe = r.id; vidSala = mundo.ims; vid.src = r.video; mundo.video(i, vid); vid.play().catch(() => {}) }
$('#v-play').onclick = () => { const i = mundo.frente().i, r = sitio.recuerdos[i]; if (!r?.video) return; if (contando) colgar(); if (vidDe !== r.id) { vid.loop = false; vid.muted = !sonido; verVideo(r, i) } else vid.paused ? vid.play() : vid.pause() }
vid.onplay = () => snd.bajar(true); vid.onpause = vid.onended = () => snd.bajar(false)
vid.onerror = () => { if (vidDe) avisar('Este navegador no puede reproducir ese video. Los MP4 funcionan en todos.') }
$('#v-avance').oninput = e => { if (vidDe && isFinite(vid.duration)) vid.currentTime = e.target.value / 1000 * vid.duration }

// ---------- organizar: eventos, etiquetas e importación ----------
const EVENTOS = ['Casamiento', 'Cumpleaños', 'Bautismo', 'Viaje', 'Vacaciones', 'Familia', 'Fiesta', 'Escuela']
function sugerencias() {
  $('#eventos').replaceChildren(...[...new Set([...recuerdos.map(r => r.evento).filter(Boolean), ...EVENTOS])].map(v => h('option', { value: v })))
  $('#lugares').replaceChildren(...[...new Set(recuerdos.filter(r => !r.ejemplo).map(r => r.lugar))].map(v => h('option', { value: v })))
}
const dI = $('#d-importar'), fI = $('form', dI), dE = $('#d-etiquetas'), fE = $('form', dE)
for (const f of [fI, fE]) { f.region.append(...Object.keys(REGIONES).map(r => new Option(r, r))); f.provincia.append(...Object.keys(PROVINCIAS).map(p => new Option(p, p))); f.provincia.onchange = () => { const p = PROVINCIAS[f.provincia.value]; if (p && !f.region.value) f.region.value = p.region } }
let editando = null
function etiquetarRecuerdo(r) { editando = r.id; sugerencias(); fE.lugar.value = r.lugar; fE.fecha.value = verFecha(r.fecha).replaceAll('.', '/'); fE.evento.value = r.evento || ''; fE.provincia.value = r.provincia || ''; fE.region.value = r.region || ''; $('.error', dE).textContent = ''; abrir(dE) }
enviar(fE, dE, () => { pide(fE.lugar.value.trim(), 'Falta el lugar.'); const fe = leerFecha(fE.fecha.value); pide(fe, 'Escribe un año, como 1987, o una fecha, como 14/03/1987.'); pide(fE.region.value, 'Elige la región.'); return ['/api/recuerdos/' + editando, 'PATCH', { lugar: fE.lugar.value, fecha: fe, evento: fE.evento.value, provincia: fE.provincia.value || undefined, region: fE.region.value }] }, async r => { const i = recuerdos.findIndex(x => x.id === r.id); recuerdos[i] = r; await refrescar(); indice() })

let porImportar = [], leyendo = 0
function resumen(t) { $('#imp-resumen').textContent = t ?? (porImportar.length ? `${porImportar.filter(x => x.marca.checked).length} de ${porImportar.length} marcados` : '') }
async function elegir(lista) {
  const turno = ++leyendo, todos = [...lista].filter(f => !f.name.startsWith('.') && (imp.esImagen(f) || imp.esVideo(f))).sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true }))
  porImportar = []; $('#imp-lista').replaceChildren(); $('.error', dI).textContent = ''
  if (!todos.length) return resumen('Ahí no encontré fotos ni videos.')
  const archivos = todos.slice(0, 200), ya = new Set(recuerdos.map(r => r.origen).filter(Boolean)); const fallos = []
  for (const [n, f] of archivos.entries()) {
    resumen(`Leyendo ${n + 1} de ${archivos.length}…`)
    try {
      const [mini, leida] = [await imp.cuadro(f, 160), await imp.leerFechaDe(f)]; if (turno !== leyendo) return
      const origen = `${f.name}|${f.size}`, repetido = ya.has(origen), marca = h('input', { type: 'checkbox', checked: !repetido, ariaLabel: 'Importar ' + f.name, onchange: () => resumen() }), fecha = h('input', { value: verFecha(leida.fecha).replaceAll('.', '/'), ariaLabel: 'Fecha de ' + f.name, maxLength: 10 })
      const nota = repetido ? 'Ya estaba en la sala' : leida.origen === 'toma' ? 'Fecha de la toma' : 'Sin fecha propia: revísala'
      const li = h('li', {}, marca, mini, h('div', {}, h('b', {}, (imp.esVideo(f) ? '▶ ' : '') + f.name), fecha, h('small', {}, nota)))
      porImportar.push({ f, origen, marca, fecha, li }); $('#imp-lista').append(li)
    } catch { fallos.push(f.name) }
  }
  resumen(); const avisos = []; if (fallos.length) avisos.push(`No pude leer ${fallos.length}: ${fallos.slice(0, 3).join(', ')}${fallos.length > 3 ? '…' : ''}`); if (todos.length > 200) avisos.push('Tomé los primeros 200; importa el resto en otra tanda.'); $('.error', dI).textContent = avisos.join(' · ')
}
for (const id of ['#imp-carpeta', '#imp-archivos']) $(id).onchange = e => { const l = [...e.target.files]; e.target.value = ''; if (l.length) elegir(l) }
if (!('webkitdirectory' in document.createElement('input')) || matchMedia('(pointer:coarse)').matches) $('#l-carpeta').hidden = true
function abrirImportar() { fI.reset(); porImportar = []; leyendo++; $('#imp-lista').replaceChildren(); resumen(''); $('.error', dI).textContent = ''; sugerencias(); abrir(dI) }
$('#b-importar').onclick = abrirImportar; $('#ir-importar').onclick = () => { $('#d-sumar').close(); abrirImportar() }
dI.addEventListener('close', () => { leyendo++ })
fI.onsubmit = async e => {
  e.preventDefault(); const er = $('.error', dI), b = $('footer .lleno', dI), marcados = porImportar.filter(x => x.marca.checked); er.textContent = ''
  if (!marcados.length) return void (er.textContent = 'Elige primero las fotos o videos.')
  if (!fI.lugar.value.trim()) return void (er.textContent = 'Falta el lugar.')
  if (!fI.region.value) return void (er.textContent = 'Elige la región.')
  const mala = marcados.find(x => !leerFecha(x.fecha.value)); if (mala) return void (er.textContent = `Revisa la fecha de ${mala.f.name}.`)
  b.disabled = true; let hechos = 0, primero = null
  const comun = { importado: true, lugar: fI.lugar.value, evento: fI.evento.value, region: fI.region.value, provincia: fI.provincia.value || undefined, persona: fI.persona.value }
  for (const x of marcados) {
    if (!dI.open) break
    resumen(`Guardando ${hechos + 1} de ${marcados.length}: ${x.f.name}`)
    try {
      const foto = (await imp.cuadro(x.f)).toDataURL('image/jpeg', .88), video = imp.esVideo(x.f) ? await imp.subirVideo(x.f) : undefined
      const r = await pedir('/api/recuerdos', 'POST', { ...comun, foto, video, fecha: leerFecha(x.fecha.value), origen: x.origen })
      mios.add(r.id); if (!recuerdos.some(y => y.id === r.id)) recuerdos.push(r); primero ||= r.id; hechos++; x.li.remove(); porImportar = porImportar.filter(y => y !== x)
    } catch (q) { er.textContent = `${x.f.name}: ${q.message}`; break }
  }
  b.disabled = false; agrupar()
  if (hechos === marcados.length) { dI.close(); avisar(`Se sumaron ${hechos}.`, () => entrarSala(primero)) } else resumen(`Se sumaron ${hechos} de ${marcados.length}.`)
  await refrescar()
}

// ---------- cargar mi carpeta de una vez ----------
let cargandoCarpeta = false
async function revisarCarpeta() {
  if (!local || PROY) return
  const d = await pedir('/api/carpeta').catch(() => null), n = d?.nuevos.length || 0
  for (const b of $$('.de-carpeta')) { b.hidden = !n || cargandoCarpeta; b.textContent = `Cargar mi carpeta (${n})` }
  return d
}
async function cargarCarpeta() {
  if (cargandoCarpeta) return; const d = await revisarCarpeta(); if (!d?.nuevos.length) return
  cargandoCarpeta = true; for (const b of $$('.de-carpeta')) b.hidden = true
  let hechos = 0; const fallos = []
  for (const [n, a] of d.nuevos.entries()) {
    avisar(`Cargando ${n + 1} de ${d.nuevos.length}: ${a.nombre}`)
    try {
      const res = await fetch('/api/carpeta/' + encodeURIComponent(a.nombre)); if (!res.ok) throw new Error('no se pudo leer')
      const blob = await res.blob(), ext = a.nombre.split('.').pop().toLowerCase(), tipo = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif', mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' }[ext]
      const f = new File([blob], a.nombre, { type: tipo, lastModified: a.modificado }), leida = await imp.leerFechaDe(f), foto = (await imp.cuadro(f)).toDataURL('image/jpeg', .88), video = imp.esVideo(f) ? await imp.subirVideo(f) : undefined
      const r = await pedir('/api/recuerdos', 'POST', { importado: true, lugar: SIN_NOMBRE, fecha: leida.fecha, sinFecha: leida.origen !== 'toma', foto, video, origen: `${a.nombre}|${a.tamano}` })
      mios.add(r.id); if (!recuerdos.some(x => x.id === r.id)) recuerdos.push(r); hechos++
    } catch (e) { fallos.push(a.nombre); console.error(a.nombre, e) }
  }
  cargandoCarpeta = false; await refrescar(); await revisarCarpeta()
  avisar(`Se cargaron ${hechos}.${fallos.length ? ' No se pudieron: ' + fallos.join(', ') : ' Ponles nombre y lugar con Etiquetar.'}`)
  return { hechos, fallos }
}
for (const b of $$('.de-carpeta')) b.onclick = cargarCarpeta

// ---------- cambiar la fecha sin salir de la sala ----------
let editandoFecha = null
function cerrarFecha() { editandoFecha = null; $('#ed-fecha').hidden = true; document.body.classList.remove('fechando') }
$('#b-fecha').onclick = () => {
  const r = sitio?.recuerdos[mundo.frente().i]; if (!r) return; if (contando) colgar()
  editandoFecha = r.id; const f = $('#ed-fecha'); f.fecha.value = r.sinFecha ? '' : verFecha(r.fecha).replaceAll('.', '/'); $('.error', f).textContent = ''; f.hidden = false; document.body.classList.add('fechando'); f.fecha.focus(); f.fecha.select()
}
$('#fecha-no').onclick = cerrarFecha
$('#ed-fecha').onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); cerrarFecha() } }
$('#ed-fecha').onsubmit = async e => {
  e.preventDefault(); const f = e.target, er = $('.error', f), id = editandoFecha, fecha = leerFecha(f.fecha.value); er.textContent = ''
  if (!fecha) return void (er.textContent = 'Escribe un año, como 1987, o una fecha, como 14/03/1987.')
  try {
    const r = await pedir('/api/recuerdos/' + id, 'PATCH', { soloFecha: true, fecha }); const i = recuerdos.findIndex(x => x.id === id); if (i >= 0) recuerdos[i] = r
    cerrarFecha(); await refrescar(id); ultimoFrente = null; rotular(true); avisar(`Fecha guardada: ${verFecha(r.fecha)}`)
  } catch (q) { er.textContent = q.message }
}

// ---------- la barra de abajo se asoma solo cuando se la busca ----------
const asoma = si => document.body.classList.toggle('abajo', si)
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') asoma(e.clientY > innerHeight - (document.body.classList.contains('abajo') ? 190 : 90)) })
$('#b-mas').onclick = () => asoma(true)
$('#lienzo').addEventListener('pointerdown', () => asoma(false))

// ---------- latido ----------
let ant = performance.now(), mirado = -1, tMirada = 0
function latido(t) {
  requestAnimationFrame(latido); const dt = Math.max(.001, (t - ant) / 1000); ant = t; mundo.teclado?.(Math.min(dt, .1)); if (mundo.deriva) { mundo.mYaw = null; mundo.yaw += dt * .11 }
  if (enVideoteca) return  // en la videoteca no se dibuja la escena
  if (cargando) mundo.nieve = 1; mundo.cuadro(dt); document.body.classList.toggle('cerca', !!mundo.cerca); pintaSalir(); pintaVideo(); if (!sitio) return; rotular(); if (dentro) mandarPose(t); if (PROY || viajando || contando) return
  $$('#etiquetas button').forEach((b, i) => { const p = mundo.enPantalla(i); b.style.display = p ? '' : 'none'; if (p) b.style.transform = `translate(${Math.max(b.offsetWidth / 2 + 8, Math.min(innerWidth - b.offsetWidth / 2 - 8, p.x))}px,${p.y}px) translate(-50%,-115%)` })  // sin salirse de la pantalla
  const f = mundo.frente(); if (!dentro || f.d > .22) { mirado = -1; tMirada = 0 } else if (f.i !== mirado) { tMirada += dt; if (tMirada > 1.6) { mirado = f.i; tMirada = 0; mundo.sonar(f.i); snd.timbre() } }
}
let cargando = true
async function empezar() {
  requestAnimationFrame(latido)
  try { await Promise.all([traer(), mundo.cargar(), document.fonts.load('30px Cinta')]) } catch (e) { osd.estado('SIN SEÑAL'); avisar(e.message); return }
  const s = PROY && (sitios.find(x => x.recuerdos.some(r => !r.ejemplo)) || sitios[0]); if (s) { sitio = s; await mundo.ponerSitio(s, 0); etiquetar(); rotular(true) }
  cargando = false; escucharSala(); revisarCarpeta()
  if (PROY) { document.body.className = 'proyecta' + (salida === 'pantalla' ? '' : ' envuelve'); $('#telon').hidden = false; $('#telon-txt').textContent = salida === 'pared' ? `Pared ${num('pared', 1)} de ${num('paredes', 1)}. Lleva esta ventana a su proyector y pulsa el botón.` : 'Lleva esta ventana a la pantalla que vas a proyectar y pulsa el botón.'
    $('#telon button').onclick = () => { document.documentElement.requestFullscreen?.().catch(() => {}); if (!esGuia) sonido = false; snd.encender(); $('#telon').hidden = true; document.body.classList.add('empezo'); dentro = true; canal.postMessage({ tipo: 'hola' }); if (esGuia) recorrerSola() } }
  else { indice(); if (sitios.length) abrirMapa() }
}
window.speechSynthesis?.getVoices(); window.volver = { mundo, get estado() { return { viajando, contando, sitio, recuerdos, enVideoteca } }, get mapa() { return mapa }, cargarCarpeta, entrarSala, irA, descolgar, colgar }
empezar()

// La línea de tiempo se apoya justo encima de la barra, tenga una fila o varias
new ResizeObserver(() => document.documentElement.style.setProperty('--alto-barra', $('#barra').offsetHeight + 'px')).observe($('#barra'))

