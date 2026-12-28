// Servidor local de «Volver». Sin dependencias. Guarda todo en ./datos
import http from 'node:http'; import https from 'node:https'; import fs from 'node:fs'; import fsp from 'node:fs/promises'
import path from 'node:path'; import os from 'node:os'; import crypto from 'node:crypto'; import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { REGIONES, PROVINCIAS, REGION_EJEMPLO } from './publico/regiones.mjs'
const RAIZ = path.dirname(fileURLToPath(import.meta.url)), PUB = path.join(RAIZ, 'publico')
const DATOS = process.env.VOLVER_DATOS || path.join(RAIZ, 'datos'), MEDIOS = path.join(DATOS, 'medios'), LIBRO = path.join(DATOS, 'recuerdos.json')
const PUERTO = +(process.env.PUERTO || 4170), P_SALA = PUERTO + 1, P_SEGURO = PUERTO + 2
fs.mkdirSync(MEDIOS, { recursive: true, mode: 0o700 })

const nota = 'Esto es un ejemplo hecho por computadora, no el recuerdo de nadie. '
const ejemplos = [
  ['monte', 'Camino del monte (ejemplo)', '1908', 'Voz de ejemplo A', nota + 'La fecha es de 1908, por eso se llega en carreta. Cuando sumes una foto antigua, el viaje hasta ella será así de lento.'],
  ['molino', 'Campo del molino (ejemplo)', '1948', 'Voz de ejemplo B', nota + 'Aquí irá la historia de quien trajo la foto. Se puede escribir o grabar con la voz. Si giras, verás otra foto del mismo lugar.'],
  ['galeria', 'Campo del molino (ejemplo)', '1952', 'Voz de ejemplo C', nota + 'Dos fotos con el mismo lugar comparten el espacio. Cada una ocupa una parte de la vuelta, y cada una tiene su teléfono.'],
  ['ruta', 'Parador de la ruta (ejemplo)', '1976', 'Voz de ejemplo D', nota + 'Una misma foto puede tener varias voces. Marca otro número para escuchar a otra persona.'],
  ['costa', 'La costa (ejemplo)', '1994', 'Voz de ejemplo F', nota + 'La fecha es de 1994, por eso se llega en un Volkswagen de los noventa.']
].map(([id, lugar, fecha, persona, texto], i) => ({ id: 'ej-' + id, lugar, region: REGION_EJEMPLO['ej-' + id], fecha, foto: `/ejemplos/${id}.jpg`, vehiculo: 'auto', es360: false, ejemplo: true, creado: i, relatos: [{ id: 'r1', persona, texto }] }))
ejemplos[3].relatos.push({ id: 'r2', persona: 'Voz de ejemplo E', texto: 'Esta es la segunda voz de la misma foto, también de ejemplo. Dos personas pueden recordar distinto el mismo día.' })

let libro = fs.existsSync(LIBRO) ? JSON.parse(fs.readFileSync(LIBRO, 'utf8')) : { recuerdos: ejemplos }
// Los recuerdos de ejemplo que no tenían región la reciben; los familiares siguen sin región (silencio)
for (const r of libro.recuerdos) if (!r.region && REGION_EJEMPLO[r.id]) r.region = REGION_EJEMPLO[r.id]
let cola = Promise.resolve()
const guardar = () => (cola = cola.catch(() => {}).then(async () => { const t = LIBRO + '.tmp'; await fsp.writeFile(t, JSON.stringify(libro, null, 1), { mode: 0o600 }); await fsp.rename(t, LIBRO) }))
if (!fs.existsSync(LIBRO)) await guardar()
// Videos que quedaron sin recuerdo (una importación cortada) se limpian al abrir
for (const f of fs.existsSync(MEDIOS) ? fs.readdirSync(MEDIOS) : []) if (f.startsWith('v-') && !libro.recuerdos.some(r => r.video === '/medios/' + f) && Date.now() - fs.statSync(path.join(MEDIOS, f)).mtimeMs > 36e5) fs.rmSync(path.join(MEDIOS, f))

const oyentes = new Set()
const avisar = (tipo, d) => { for (const r of oyentes) r.write(`event: ${tipo}\ndata: ${JSON.stringify(d)}\n\n`) }
setInterval(() => { for (const r of oyentes) r.write(': sigo\n\n') }, 20000).unref()

let sala = null // { clave, servidores }
const ips = () => Object.values(os.networkInterfaces()).flat().filter(i => i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254')).map(i => i.address)
const datosSala = () => sala ? { abierta: true, enlaces: ips().map(ip => ({ simple: `http://${ip}:${P_SALA}/?sala=${sala.clave}`, seguro: sala.seguro ? `https://${ip}:${P_SEGURO}/?sala=${sala.clave}` : null })) } : { abierta: false }
const escuchar = (s, p) => new Promise((ok, mal) => { s.once('error', mal); s.listen(p, '0.0.0.0', ok) })
async function abrirSala() {
  if (sala) return
  const nueva = { clave: crypto.randomBytes(9).toString('base64url'), servidores: [], seguro: false }
  const s = http.createServer((q, r) => atender(q, r, false)); await escuchar(s, P_SALA); nueva.servidores.push(s)
  try {
    const k = path.join(DATOS, 'sala.key'), c = path.join(DATOS, 'sala.crt')
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '30', '-subj', '/CN=Volver', '-addext', 'subjectAltName=' + ips().map(i => 'IP:' + i).join(','), '-keyout', k, '-out', c], { stdio: 'ignore' })
    fs.chmodSync(k, 0o600)
    const t = https.createServer({ key: fs.readFileSync(k), cert: fs.readFileSync(c) }, (q, r) => atender(q, r, false)); await escuchar(t, P_SEGURO); nueva.servidores.push(t); nueva.seguro = true
  } catch (e) { console.log('Sin enlace seguro:', e.message) }
  sala = nueva
}
function cerrarSala() { if (!sala) return; for (const r of oyentes) if (!r.local) r.end(); for (const s of sala.servidores) { s.close(); s.closeAllConnections() } sala = null }

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.webm': 'audio/webm', '.mp4': 'audio/mp4', '.ogg': 'audio/ogg' }
const json = (r, n, d) => { r.writeHead(n, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); r.end(JSON.stringify(d)) }
const LIMITE = 28e6
async function cuerpo(q) {
  const t = []; let n = 0
  for await (const x of q) { n += x.length; if (n > LIMITE) throw Object.assign(new Error('El envío es demasiado grande.'), { n: 413 }); t.push(x) }
  try { return JSON.parse(Buffer.concat(t).toString('utf8') || '{}') } catch { throw Object.assign(new Error('No se entendió el envío.'), { n: 400 }) }
}
const mal = m => { throw Object.assign(new Error(m), { n: 400 }) }
const txt = (v, max, n) => { v = String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, max); if (!v && n) mal(n); return v }
async function medio(v, clase) {
  const m = /^data:([a-z]+\/[a-z0-9.+-]+)[^,]*;base64,([A-Za-z0-9+/=]+)$/.exec(v || ''); if (!m) mal(clase === 'foto' ? 'Falta la foto.' : 'La grabación no se pudo leer.')
  const b = Buffer.from(m[2], 'base64'); let ext
  if (clase === 'foto') { if (!(b[0] === 0xff && b[1] === 0xd8)) mal('La foto tiene que llegar como JPEG.'); ext = 'jpg' }
  else { ext = { 'audio/webm': 'webm', 'audio/mp4': 'mp4', 'audio/ogg': 'ogg' }[m[1]]; if (!ext) mal('Formato de voz no admitido.') }
  const f = crypto.randomBytes(12).toString('hex') + '.' + ext; await fsp.writeFile(path.join(MEDIOS, f), b, { mode: 0o600 }); return '/medios/' + f
}
async function relato(d) {
  const persona = txt(d.persona, 60, 'Falta el nombre de quien cuenta.'), texto = txt(d.texto, 4000)
  if (!texto && !d.audio) mal('Escribe la historia o grábala con la voz.')
  return { id: crypto.randomBytes(5).toString('hex'), persona, texto, ...(d.audio ? { audio: await medio(d.audio, 'voz') } : {}) }
}
const FECHA = /^(1[89]|20)\d\d(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/
// Videos: llegan aparte, directo al disco (pueden pesar mucho)
const TIPOS_VIDEO = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' }, VIDEO = /^\/medios\/v-[a-f0-9]{24}\.(mp4|mov|webm)$/, MAX_VIDEO = 600e6
async function subirVideo(q) {
  const ext = TIPOS_VIDEO[String(q.headers['content-type']).split(';')[0]]; if (!ext) mal('Ese formato de video no se admite. Sirven MP4, MOV y WEBM.')
  if (+q.headers['content-length'] > MAX_VIDEO) throw Object.assign(new Error('El video pesa más de 600 MB.'), { n: 413 })
  const nombre = 'v-' + crypto.randomBytes(12).toString('hex') + '.' + ext, f = path.join(MEDIOS, nombre), h = await fsp.open(f, 'w', 0o600); let n = 0
  try { for await (const x of q) { n += x.length; if (n > MAX_VIDEO) throw Object.assign(new Error('El video pesa más de 600 MB.'), { n: 413 }); await h.write(x) } } catch (e) { await h.close(); await fsp.rm(f, { force: true }); throw e }
  await h.close(); if (!n) { await fsp.rm(f, { force: true }); mal('El video llegó vacío.') }
  return '/medios/' + nombre
}
// Carpeta de la que se puede cargar todo de una vez (solo desde esta computadora)
const CARPETA = process.env.VOLVER_CARPETA || path.join(os.homedir(), 'Desktop', 'REFERENCIAS', 'fotos'), DE_CARPETA = /\.(jpe?g|png|webp|heic|heif|mp4|mov|m4v|webm)$/i
async function enCarpeta() {
  const nombres = await fsp.readdir(CARPETA).catch(() => []), lista = []
  for (const nombre of nombres.sort()) { if (nombre.startsWith('.') || !DE_CARPETA.test(nombre)) continue; const st = await fsp.stat(path.join(CARPETA, nombre)).catch(() => null); if (st?.isFile()) lista.push({ nombre, tamano: st.size, modificado: st.mtimeMs }) }
  return lista
}
// Lo que organiza un recuerdo: cuándo, dónde y en qué ocasión
function etiquetas(d) {
  const lugar = txt(d.lugar, 80, 'Falta el lugar.'), fecha = txt(d.fecha, 10); if (!FECHA.test(fecha)) mal('La fecha necesita al menos un año, por ejemplo 1987.')
  if (!REGIONES[d.region] && !(d.importado && !d.region)) mal('Elige una región de la lista.'); if (d.provincia && !PROVINCIAS[d.provincia]) mal('Elige una provincia de la lista.')
  const evento = txt(d.evento, 60)
  return { lugar, fecha, ...(d.region ? { region: d.region } : {}), ...(d.provincia ? { provincia: d.provincia, coordenadas: PROVINCIAS[d.provincia].coord } : {}), ...(evento ? { evento } : {}) }
}
const borrarMedios = async m => { for (const u of [m.foto, m.video, ...m.relatos.map(r => r.audio)]) if (u?.startsWith('/medios/')) await fsp.rm(path.join(MEDIOS, path.basename(u)), { force: true }) }

async function atender(q, r, local) {
  try {
    const u = new URL(q.url, 'http://x'); r.setHeader('X-Content-Type-Options', 'nosniff'); r.setHeader('Referrer-Policy', 'no-referrer')
    r.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob: data:; connect-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'sha256-" + HUELLA + "'; frame-ancestors 'none'")
    if (local) { if (!/^(localhost|127\.0\.0\.1|\[::1\]):\d+$/.test(q.headers.host || '')) return json(r, 403, { error: 'Dirección no válida.' }) }
    else {
      const pide = u.searchParams.get('sala'), tiene = /(?:^|; )sala=([\w-]+)/.exec(q.headers.cookie || '')?.[1]
      if (!sala || (pide !== sala.clave && tiene !== sala.clave)) { r.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' }); return r.end('Esta sala necesita el enlace completo. Pide el código QR a quien la abrió.') }
      if (pide) r.setHeader('Set-Cookie', `sala=${sala.clave}; HttpOnly; SameSite=Strict; Path=/`)
    }
    if (q.method !== 'GET') { const o = q.headers.origin; if (!o || new URL(o).host !== q.headers.host) return json(r, 403, { error: 'Origen no válido.' }) }
    const p = decodeURIComponent(u.pathname)
    if (p === '/api/recuerdos' && q.method === 'GET') return json(r, 200, { recuerdos: libro.recuerdos, local })
    if (p === '/api/vivo') { r.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' }); r.write('retry: 2000\n\n'); r.local = local; oyentes.add(r); q.on('close', () => oyentes.delete(r)); return }
    if (p === '/api/carpeta' && local && q.method === 'GET') { const ya = new Set([...libro.recuerdos.map(x => x.origen), ...(libro.descartados || [])]); return json(r, 200, { ruta: CARPETA, nuevos: (await enCarpeta()).filter(a => !ya.has(a.nombre + '|' + a.tamano)) }) }
    if (p.startsWith('/api/carpeta/') && local && q.method === 'GET') { const a = (await enCarpeta()).find(x => x.nombre === p.slice(13)); if (!a) return json(r, 404, { error: 'Ese archivo no está en la carpeta.' }); r.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': a.tamano, 'Cache-Control': 'no-store' }); return fs.createReadStream(path.join(CARPETA, a.nombre)).pipe(r) }
    if (p === '/api/videos' && q.method === 'POST') return json(r, 201, { url: await subirVideo(q) })
    if (p === '/api/recuerdos' && q.method === 'POST') {
      const d = await cuerpo(q), e = etiquetas(d)
      if (d.video && (!VIDEO.test(d.video) || !fs.existsSync(path.join(MEDIOS, path.basename(d.video))) || libro.recuerdos.some(x => x.video === d.video))) mal('El video no llegó bien. Vuelve a subirlo.')
      // Al importar se puede sumar sin historia todavía; alguien la contará después
      const rel = d.importado && !d.texto && !d.audio ? null : await relato(d), foto = await medio(d.foto, 'foto')
      const suma = txt(d.persona, 60), origen = txt(d.origen, 200)
      const m = { id: crypto.randomBytes(6).toString('hex'), ...e, foto, ...(d.video ? { video: d.video } : {}), ...(suma ? { suma } : {}), ...(origen ? { origen } : {}), ...(d.sinFecha ? { sinFecha: true } : {}), vehiculo: 'auto', es360: !!d.es360, ejemplo: false, creado: Date.now(), relatos: rel ? [rel] : [] }
      libro.recuerdos.push(m); await guardar(); avisar('nuevo', m); return json(r, 201, m)
    }
    let k
    if ((k = /^\/api\/recuerdos\/([\w-]+)\/relatos$/.exec(p)) && q.method === 'POST') {
      const m = libro.recuerdos.find(x => x.id === k[1]); if (!m) return json(r, 404, { error: 'Esa foto ya no está.' })
      if (m.relatos.length >= 9) mal('Esta foto ya tiene nueve voces.')
      const rel = await relato(await cuerpo(q)); m.relatos.push(rel); await guardar(); avisar('voz', { id: m.id, recuerdo: m, relato: rel.id }); return json(r, 201, m)
    }
    if ((k = /^\/api\/recuerdos\/([\w-]+)$/.exec(p)) && q.method === 'PATCH') {
      if (!local) return json(r, 403, { error: 'Solo se puede corregir desde la computadora que abrió la sala.' })
      const m = libro.recuerdos.find(x => x.id === k[1]); if (!m) return json(r, 404, { error: 'Esa foto ya no está.' })
      const d = await cuerpo(q)
      // desde la sala se puede corregir solo la fecha; guardarla la da por confirmada
      if (d.soloFecha) { const fecha = txt(d.fecha, 10); if (!FECHA.test(fecha)) mal('Escribe un año, como 1987, o una fecha completa.'); m.fecha = fecha; delete m.sinFecha; delete m.fechaMuestra; await guardar(); avisar('todo', {}); return json(r, 200, m) }
      const e = etiquetas(d); delete m.evento; delete m.provincia; delete m.coordenadas; if (e.fecha !== m.fecha) { delete m.sinFecha; delete m.fechaMuestra } Object.assign(m, e); await guardar(); avisar('todo', {}); return json(r, 200, m)
    }
    if ((k = /^\/api\/recuerdos\/([\w-]+)$/.exec(p)) && q.method === 'DELETE') {
      if (!local) return json(r, 403, { error: 'Solo se puede quitar desde la computadora que abrió la sala.' })
      const i = libro.recuerdos.findIndex(x => x.id === k[1]); if (i < 0) return json(r, 404, { error: 'Esa foto ya no está.' })
      const [m] = libro.recuerdos.splice(i, 1); if (m.origen) (libro.descartados ||= []).push(m.origen); await guardar(); await borrarMedios(m); avisar('fuera', { ids: [m.id] }); return json(r, 200, {})
    }
    if (p === '/api/ejemplos' && local && ['DELETE', 'POST'].includes(q.method)) {
      const ids = libro.recuerdos.filter(x => x.ejemplo).map(x => x.id); libro.recuerdos = libro.recuerdos.filter(x => !x.ejemplo)
      if (q.method === 'POST') libro.recuerdos.push(...structuredClone(ejemplos)); await guardar(); avisar('todo', {}); return json(r, 200, { ids })
    }
    if (p === '/api/sala' && local) {
      if (q.method === 'POST') { const d = await cuerpo(q); d.abrir ? await abrirSala() : cerrarSala() }
      return json(r, 200, datosSala())
    }
    if (q.method !== 'GET' && q.method !== 'HEAD') return json(r, 405, { error: 'No disponible.' })
    const base = p.startsWith('/medios/') ? DATOS : PUB; const f = path.normalize(path.join(base, p === '/' ? 'index.html' : p))
    if (!f.startsWith((p.startsWith('/medios/') ? MEDIOS : PUB) + path.sep)) return json(r, 404, { error: 'No está.' })
    const st = await fsp.stat(f).catch(() => null); if (!st?.isFile()) return json(r, 404, { error: 'No está.' })
    const h = { 'Content-Type': path.basename(f).startsWith('v-') ? (f.endsWith('.webm') ? 'video/webm' : 'video/mp4') : TIPOS[path.extname(f)] || 'application/octet-stream', 'Cache-Control': p.startsWith('/medios/') ? 'private, max-age=86400' : 'no-cache', 'Accept-Ranges': 'bytes' }
    const g = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || '')
    if (g && +g[1] < st.size) { const a = +g[1], b = Math.min(g[2] ? +g[2] : st.size - 1, st.size - 1); r.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${b}/${st.size}`, 'Content-Length': b - a + 1 }); return fs.createReadStream(f, { start: a, end: b }).pipe(r) }
    r.writeHead(200, { ...h, 'Content-Length': st.size }); q.method === 'HEAD' ? r.end() : fs.createReadStream(f).pipe(r)
  } catch (e) { if (!r.headersSent) json(r, e.n || 500, { error: e.n ? e.message : 'Algo falló al guardar. Vuelve a intentarlo.' }); if (!e.n) console.error(e) }
}
const HUELLA = crypto.createHash('sha256').update(/<script type="importmap">([\s\S]*?)<\/script>/.exec(fs.readFileSync(path.join(PUB, 'index.html'), 'utf8'))[1]).digest('base64')
const s = http.createServer((q, r) => atender(q, r, true))
s.on('error', e => { if (e.code === 'EADDRINUSE') { console.log(`Volver ya está abierto en http://localhost:${PUERTO}`); process.exit(0) } throw e })
s.listen(PUERTO, '127.0.0.1', () => console.log(`Volver está abierto en http://localhost:${PUERTO}\nPara cerrarlo, cierra esta ventana.`))
