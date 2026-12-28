// Arma la demostración web: la app sin servidor, solo con los recuerdos de ejemplo.
// Uso: node taller/demo.mjs carpeta-de-salida
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), sale = path.resolve(process.argv[2] || '')
if (!process.argv[2] || fs.existsSync(sale)) throw new Error('Indica una carpeta de salida que todavía no exista.')

// Los ejemplos salen de un servidor con los datos vacíos: así nunca entra nada personal
const vacio = fs.mkdtempSync(path.join(os.tmpdir(), 'volver-demo-')), puerto = 4195
const servidor = spawn(process.execPath, ['servidor.mjs'], { cwd: raiz, env: { ...process.env, PUERTO: String(puerto), VOLVER_DATOS: vacio }, stdio: 'ignore' })
let recuerdos
try {
  for (let n = 0; !recuerdos && n < 50; n++) { await new Promise(ok => setTimeout(ok, 100)); recuerdos = await fetch(`http://localhost:${puerto}/api/recuerdos`).then(r => r.json()).then(d => d.recuerdos).catch(() => null) }
} finally { servidor.kill() }
if (!recuerdos?.length || recuerdos.some(r => !r.ejemplo)) throw new Error('No se pudieron leer solo los ejemplos.')

fs.cpSync(path.join(raiz, 'publico'), sale, { recursive: true, filter: f => path.basename(f) !== '.DS_Store' })
const cambiar = (archivo, de, a) => { const f = path.join(sale, archivo), s = fs.readFileSync(f, 'utf8'); if (!s.includes(de)) throw new Error(`${archivo}: no encontré ${de}`); fs.writeFileSync(f, s.replaceAll(de, a)) }
cambiar('index.html', 'href="/estilo.css"', 'href="./estilo.css"')
cambiar('index.html', '"/lib/three.module.js"', '"./lib/three.module.js"')
cambiar('index.html', 'src="/app.js"', 'src="./app.js"')
cambiar('index.html', '<script type="module"', '<script src="./demo.js"></script><script type="module"')
cambiar('estilo.css', 'url(/lib/', 'url(lib/')
cambiar('mundo.js', "'/modelos.glb'", "'./modelos.glb'")
cambiar('puertas.js', "'/nadadora.glb'", "'./nadadora.glb'")

const publicos = recuerdos.map(r => ({ ...r, foto: r.foto.replace(/^\//, '') }))
fs.writeFileSync(path.join(sale, 'demo.js'), `// Demostración: no hay servidor. Responde con los ejemplos y no guarda nada.
const EJEMPLOS = ${JSON.stringify(publicos)}
const pedirDeVerdad = window.fetch.bind(window), responder = (d, status = 200) => Promise.resolve(new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json' } }))
window.fetch = (u, o = {}) => {
  if (!String(u).startsWith('/api/')) return pedirDeVerdad(u, o)
  if (u === '/api/recuerdos' && (o.method || 'GET') === 'GET') return responder({ recuerdos: EJEMPLOS, local: false })
  return responder({ error: 'Esto es una demostración: no guarda fotos ni historias.' }, 403)
}
window.EventSource = class { addEventListener() {} close() {} }
addEventListener('DOMContentLoaded', () => {
  const e = document.createElement('style'); e.textContent = '#b-sumar,#b-importar,#mapa-sumar,#otra-voz,.de-carpeta{display:none!important}#demo{position:fixed;z-index:3;left:12px;bottom:6px;margin:0;font-size:.7em;opacity:.7;pointer-events:none}'
  const p = document.createElement('p'); p.id = 'demo'; p.textContent = 'Demostración con recuerdos de ejemplo'; document.head.append(e); document.body.append(p)
})
`)
fs.writeFileSync(path.join(sale, '.nojekyll'), '')
console.log(`Demo lista: ${recuerdos.length} recuerdos de ejemplo en ${sale}`)
