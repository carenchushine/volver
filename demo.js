// Demostración: no hay servidor. Entrega los recuerdos (con contraseña si van cifrados) y no guarda nada.
const COFRE = {"sal":"12CCkwS5VlLMAQiZkksZlw==","indice":"c/e11d451b29caefd79219c689"}, EJEMPLOS = []
const pedirDeVerdad = window.fetch.bind(window), responder = (d, status = 200) => Promise.resolve(new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json' } }))
let entregar; const recuerdos = COFRE ? new Promise(ok => (entregar = ok)) : Promise.resolve(EJEMPLOS)
window.fetch = (u, o = {}) => {
  if (!String(u).startsWith('/api/')) return pedirDeVerdad(u, o)
  if (u === '/api/recuerdos' && (o.method || 'GET') === 'GET') return recuerdos.then(l => responder({ recuerdos: structuredClone(l), local: false }))
  return responder({ error: 'Esto es una demostración: no guarda fotos ni historias.' }, 403)
}
window.EventSource = class { addEventListener() {} close() {} }
async function abrir(clave, avance) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveKey'])
  const llave = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: Uint8Array.from(atob(COFRE.sal), c => c.charCodeAt(0)) }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt'])
  const leer = async n => { const r = await pedirDeVerdad(n); if (!r.ok) throw new Error('red'); const b = await r.arrayBuffer(); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, llave, b.slice(12)) }
  const { lista, archivos } = JSON.parse(new TextDecoder().decode(await leer(COFRE.indice))), urls = {}; let n = 0
  for (const [marca, [nombre, tipo]] of Object.entries(archivos)) { avance(++n, Object.keys(archivos).length); urls[marca] = URL.createObjectURL(new Blob([await leer(nombre)], { type: tipo })) }
  const poner = u => urls[u] || u
  return lista.map(r => ({ ...r, foto: poner(r.foto), ...(r.video ? { video: poner(r.video) } : {}), relatos: r.relatos.map(v => ({ ...v, ...(v.audio ? { audio: poner(v.audio) } : {}) })) }))
}
addEventListener('DOMContentLoaded', () => {
  const e = document.createElement('style'); e.textContent = '#b-sumar,#b-importar,#mapa-sumar,#otra-voz,.de-carpeta{display:none!important}#demo{position:fixed;z-index:3;left:12px;bottom:6px;margin:0;font-size:.7em;opacity:.7;pointer-events:none}#cofre{position:fixed;inset:0;z-index:99;display:grid;place-content:center;gap:14px;text-align:center;padding:20px;background:#100d12;color:#f1e9dc;font-family:Cinta,monospace}#cofre h2{margin:0;font-size:2.4em;letter-spacing:.3em}#cofre input{font:inherit;font-size:1.3em;text-align:center;padding:10px;background:#000;color:inherit;border:2px solid #a3140a}#cofre button{font:inherit;font-size:1.2em;padding:10px;background:#a3140a;color:#fff;border:0;cursor:pointer}'
  const p = document.createElement('p'); p.id = 'demo'; p.textContent = COFRE ? 'Demostración privada' : 'Demostración con recuerdos de ejemplo'; document.head.append(e); document.body.append(p)
  if (!COFRE) return
  const f = document.createElement('form'); f.id = 'cofre'
  f.innerHTML = '<h2>VOLVER</h2><label for="clave">Estos recuerdos son privados. Escribe la contraseña.</label><input id="clave" type="password" autocomplete="current-password" required><button>Entrar</button><p role="alert" aria-live="polite"></p>'
  f.onsubmit = async ev => {
    ev.preventDefault(); const aviso = f.querySelector('p'), boton = f.querySelector('button'); boton.disabled = true; aviso.textContent = 'Abriendo…'
    try { const l = await abrir(f.querySelector('input').value.trim().toLowerCase(), (n, t) => (aviso.textContent = 'Abriendo ' + n + ' de ' + t + '…')); f.remove(); entregar(l) }
    catch (q) { boton.disabled = false; aviso.textContent = q.name === 'OperationError' ? 'Esa no es la contraseña.' : 'No se pudo cargar. Revisa la conexión e intenta de nuevo.' }
  }
  document.body.append(f); f.querySelector('input').focus()
})
