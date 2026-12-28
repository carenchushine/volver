// Lee fotos y videos elegidos por la persona: fecha de la toma, miniatura y versión lista para guardar. Nada sale de la sala.
const dos = n => String(n).padStart(2, '0')
const fechaValida = (a, m, d) => a >= 1826 && a < 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${a}-${dos(m)}-${dos(d)}` : null
export const esVideo = f => f.type.startsWith('video/') || /\.(mp4|mov|m4v|webm)$/i.test(f.name)
export const esImagen = f => f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name)

// Fecha EXIF (fotos JPEG y la mayoría de HEIC): se busca el bloque "Exif" y se leen sus etiquetas
export async function fechaExif(archivo) {
  const b = new Uint8Array(await archivo.slice(0, 786432).arrayBuffer())
  for (let i = 0; i < b.length - 14; i++) {
    if (b[i] !== 0x45 || b[i + 1] !== 0x78 || b[i + 2] !== 0x69 || b[i + 3] !== 0x66 || b[i + 4] || b[i + 5]) continue
    const f = leerTiff(new DataView(b.buffer, i + 6)); if (f) return f
  }
  return null
}
function leerTiff(v) {
  try {
    const le = v.getUint16(0) === 0x4949; if (!le && v.getUint16(0) !== 0x4d4d) return null
    const u16 = o => v.getUint16(o, le), u32 = o => v.getUint32(o, le)
    const carpeta = o => { const t = {}; for (let i = 0, n = u16(o); i < n; i++) { const e = o + 2 + i * 12; t[u16(e)] = { cuantos: u32(e + 4), valor: u32(e + 8) } } return t }
    const texto = e => { if (!e) return ''; let s = ''; for (let i = 0; i < Math.min(e.cuantos, 19); i++) s += String.fromCharCode(v.getUint8(e.valor + i)); return s }
    const raiz = carpeta(u32(4)), exif = raiz[0x8769] ? carpeta(raiz[0x8769].valor) : {}
    for (const e of [exif[0x9003], exif[0x9004], raiz[0x0132]]) { const m = /^(\d{4}):(\d\d):(\d\d)/.exec(texto(e)); const f = m && fechaValida(+m[1], +m[2], +m[3]); if (f) return f }
  } catch {}
  return null
}

// Fecha de grabación de un MP4 o MOV (caja moov/mvhd, segundos desde 1904)
export async function fechaVideo(archivo) {
  const caja = async (desde, hasta, tipo) => {
    for (let p = desde, n = 0; p + 8 <= hasta && n < 200; n++) {
      const v = new DataView(await archivo.slice(p, p + 16).arrayBuffer()); if (v.byteLength < 8) break
      let largo = v.getUint32(0), cab = 8; if (largo === 1 && v.byteLength >= 16) { largo = v.getUint32(8) * 2 ** 32 + v.getUint32(12); cab = 16 } if (largo === 0) largo = hasta - p
      if (String.fromCharCode(...[4, 5, 6, 7].map(i => v.getUint8(i))) === tipo) return { ini: p + cab, fin: p + largo }
      if (largo < cab) break; p += largo
    }
  }
  try {
    const moov = await caja(0, archivo.size, 'moov'), h = moov && await caja(moov.ini, moov.fin, 'mvhd'); if (!h) return null
    const v = new DataView(await archivo.slice(h.ini, h.ini + 12).arrayBuffer()), s = v.getUint8(0) === 1 ? v.getUint32(4) * 2 ** 32 + v.getUint32(8) : v.getUint32(4); if (!s) return null
    const d = new Date((s - 2082844800) * 1000); return fechaValida(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())
  } catch { return null }
}

// Primero la fecha de la toma; si no está, la del archivo, marcada para revisar
export async function leerFechaDe(archivo) {
  const toma = esVideo(archivo) ? await fechaVideo(archivo) : await fechaExif(archivo)
  if (toma) return { fecha: toma, origen: 'toma' }
  const d = new Date(archivo.lastModified); return { fecha: fechaValida(d.getFullYear(), d.getMonth() + 1, d.getDate()) || '', origen: 'archivo' }
}

const lienzo = (fuente, w, h, max) => { const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(fuente, 0, 0, c.width, c.height); return c }
const espera = (el, ev, ms = 20000) => new Promise((ok, mal) => { const t = setTimeout(() => mal(new Error('tardó demasiado')), ms); el.addEventListener(ev, () => { clearTimeout(t); ok() }, { once: true }); el.addEventListener('error', () => { clearTimeout(t); mal(new Error('no se puede leer')) }, { once: true }) })

// Imagen del archivo (en un video, un cuadro del primer segundo) al tamaño pedido
export async function cuadro(archivo, max) {
  if (!esVideo(archivo)) { const b = await createImageBitmap(archivo), c = lienzo(b, b.width, b.height, max || (b.width / b.height > 1.9 ? 4096 : 2600)); b.close(); return c }
  const v = document.createElement('video'), url = URL.createObjectURL(archivo); v.muted = true; v.playsInline = true; v.preload = 'auto'
  try {
    const listo = espera(v, 'loadeddata'); v.src = url; await listo
    if (!v.videoWidth) throw new Error('sin imagen')
    const t = Math.min(1, (isFinite(v.duration) ? v.duration : 2) / 2); if (t > .05) { const s = espera(v, 'seeked', 8000); v.currentTime = t; await s.catch(() => {}) }
    return lienzo(v, v.videoWidth, v.videoHeight, max || 2600)
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url) }
}

export async function subirVideo(archivo) {
  const tipo = archivo.type === 'video/quicktime' || /\.mov$/i.test(archivo.name) ? 'video/quicktime' : /webm/.test(archivo.type) || /\.webm$/i.test(archivo.name) ? 'video/webm' : 'video/mp4'
  let r; try { r = await fetch('/api/videos', { method: 'POST', headers: { 'Content-Type': tipo }, body: archivo }) } catch { throw new Error('Se cortó la subida del video.') }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'No se pudo subir el video.'); return j.url
}
