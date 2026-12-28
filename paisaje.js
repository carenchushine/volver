// El entorno de cada sala: un panorama pintado con perspectiva real (lo lejano es chico y se pierde en la bruma).
// Todo se dibuja aquí, sin imágenes. El ojo está a 1,65 m, como el suelo donde se apoya el teléfono.
const OJO = 1.65, TAU = Math.PI * 2
const R = {
  'Pampa': { cielo: ['#2d3354', '#8a5f78', '#f0b37a'], sol: [.6, .05, '#ffe2ae'], suelo: ['#2a2318', '#7d6338'], bruma: '#d39c74', pasto: '#c2a15a', sierras: [[120, 1.5, '#6c5468']], cosas: [['ombu', 5, 16, 40], ['molino', 3, 18, 34], ['poste', 60, 7, 45], ['vaca', 9, 20, 45], ['mata', 260, 4, 40]] },
  'Costa atlántica': { cielo: ['#3d6690', '#9ab6c8', '#f3dcc0'], sol: [1.1, .28, '#fff4d8'], suelo: ['#a48a66', '#d9c296'], bruma: '#cdd6d8', pasto: '#8f8a58', ralo: 90, mar: ['#2f6478', '#7fb0b4'], cosas: [['faro', 1, 55, 60], ['sombrilla', 9, 8, 24], ['duna', 26, 10, 36], ['mata', 120, 4, 20]] },
  'Patagonia': { cielo: ['#33475f', '#7f97ac', '#d8d2cc'], sol: [-.9, .18, '#fff0e0'], suelo: ['#3d352b', '#8d7a58'], bruma: '#b7bcc2', pasto: '#c0a96e', sierras: [[60, 7, '#5d6b80', true], [30, 3, '#5a554c']], mar: ['#3a6a7c', '#87abb4'], cosas: [['roca', 45, 6, 40], ['mata', 320, 4, 45], ['pino', 10, 24, 50]] },
  'Andes': { cielo: ['#17406c', '#5f93c0', '#cfe0ea'], sol: [.8, .4, '#ffffff'], suelo: ['#39372f', '#7d7668'], bruma: '#a9c0d4', pasto: '#8d8a63', sierras: [[120, 17, '#56698a', true], [70, 9, '#4a5266', true], [35, 3, '#47443e']], cosas: [['roca', 90, 6, 40], ['pino', 22, 14, 45], ['mata', 160, 4, 35]] },
  'Noroeste': { cielo: ['#3f5c94', '#c98e78', '#f7cf94'], sol: [-.5, .22, '#fff0c8'], suelo: ['#4a2f1f', '#b07e4c'], bruma: '#e0a878', pasto: '#a88a52', ralo: 380, sierras: [[90, 13, '#9a5a52', false, ['#c07a50', '#b4586a', '#d9a866', '#7d6a86']], [45, 4, '#7a4a34']], cosas: [['cardon', 30, 7, 40], ['roca', 40, 5, 30], ['mata', 140, 4, 35]] },
  'Puna': { cielo: ['#122a5c', '#4d77b4', '#d3c4b4'], sol: [1.4, .5, '#ffffff'], suelo: ['#8d8276', '#e4ddd2'], bruma: '#c9bfc0', pasto: '#c9a85c', ralo: 260, sierras: [[150, 16, '#7a5f78', true], [80, 5, '#8a6a5e']], cosas: [['llama', 9, 12, 34], ['mata', 110, 4, 35], ['roca', 18, 7, 30]] },
  'Chaco': { cielo: ['#4a6b72', '#b7b58a', '#f0d99a'], sol: [.3, .3, '#fff6c8'], suelo: ['#3a2a18', '#8a6a3a'], bruma: '#cbbd86', pasto: '#8c8a3e', cosas: [['quebracho', 34, 12, 45], ['palma', 14, 14, 40], ['mata', 240, 4, 30]] },
  'Mesopotamia': { cielo: ['#2f6470', '#86b39c', '#eadfa6'], sol: [-.7, .2, '#fff3c4'], suelo: ['#4a1f14', '#a4492c'], bruma: '#b9c99a', pasto: '#5f8a3a', sierras: [[50, 4.5, '#2f5236']], mar: ['#8a5a3c', '#c49a70'], cosas: [['palma', 36, 9, 40], ['quebracho', 30, 16, 48], ['mata', 260, 3, 26]] },
  'Litoral': { cielo: ['#34506e', '#c58a86', '#f6c489'], sol: [.1, .07, '#ffe6b0'], suelo: ['#263018', '#6d7a3c'], bruma: '#d6a98a', pasto: '#8a9a48', mar: ['#6a5a58', '#d8a882'], cosas: [['sauce', 16, 11, 34], ['palma', 9, 18, 40], ['bote', 2, 22, 30], ['mata', 200, 3, 22]] },
  'Cuyo': { cielo: ['#2f5c8e', '#93b4cc', '#f1dcb4'], sol: [-1.1, .33, '#fff6da'], suelo: ['#4c3722', '#b8915c'], bruma: '#cdbca0', pasto: '#a89a4e', sierras: [[140, 15, '#6c7896', true], [70, 3, '#7a6a58']], cosas: [['alamo', 30, 16, 40], ['vid', 420, 4, 34], ['roca', 14, 6, 24]] },
  'Buenos Aires': { cielo: ['#141a34', '#4d3a5e', '#c07a68'], sol: [2.2, .34, '#f3e8ff'], suelo: ['#17151a', '#3c3438'], bruma: '#5c4258', adoquin: true, cosas: [['edificio', 90, 26, 60], ['farol', 22, 7, 30], ['arbol', 16, 9, 24], ['auto', 6, 10, 22]] },
  'Monte y sierras': { cielo: ['#2c5570', '#86aab0', '#e6dcb4'], sol: [.9, .26, '#fff5cc'], suelo: ['#2b2a18', '#71713c'], bruma: '#b9c4a8', pasto: '#8a8a44', sierras: [[110, 9, '#54708a'], [60, 6, '#46624e'], [30, 3, '#33482c']], cosas: [['arbol', 40, 12, 40], ['roca', 30, 6, 30], ['mata', 200, 4, 30]] },
  'Interior de casa': { casa: true }, 'hogar': { casa: true },
}
const mezcla = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('') }
const azar = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

// Cada cosa se dibuja en metros: x a los lados, y hacia arriba; e = píxeles por metro a su distancia
const elipse = (x, cx, cy, rx, ry) => { x.beginPath(); x.ellipse(cx, cy, Math.abs(rx), Math.abs(ry), 0, 0, TAU); x.fill() }
const trazo = (x, pts, ancho) => { x.lineWidth = ancho; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = x.fillStyle; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke() }
const poli = (x, pts) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill() }
const copa = (x, r, cx, cy, rx, ry, n) => { for (let i = 0; i < n; i++) elipse(x, cx + (r() - .5) * rx * 2, cy + (r() - .5) * ry * 2, rx * (.28 + r() * .3), ry * (.28 + r() * .3)) }
const DIBUJOS = {
  columna: (x) => { trazo(x, [[0, 0], [0, -7]], .2); trazo(x, [[-1, -6.6], [1, -6.6]], .09); for (const a of [-.9, .9]) trazo(x, [[a, -6.6], [a + 9, -5.9]], .025) },
  antena: (x) => { trazo(x, [[0, 0], [0, -9]], .1); for (let y = 6.5; y < 9; y += .5) trazo(x, [[-.9 + (y - 6.5) * .25, -y], [.9 - (y - 6.5) * .25, -y]], .05) },
  generador: (x) => { trazo(x, [[0, 0], [0, -14]], .45); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; trazo(x, [[0, -14], [Math.cos(a) * 6, -14 + Math.sin(a) * 6]], .35) } },
  mata: (x, r) => { for (let i = 0; i < 14; i++) { const a = (r() - .5) * 1.5, l = .2 + r() * .45; trazo(x, [[(r() - .5) * .5, 0], [Math.sin(a) * l, -l]], .028) } },
  roca: (x, r) => poli(x, [[-.9, 0], [-.7, -.35 - r() * .3], [-.15, -.55 - r() * .5], [.45, -.4 - r() * .3], [.95, 0]]),
  duna: (x, r) => { x.beginPath(); x.moveTo(-6, 0); x.quadraticCurveTo(-1, -1.3 - r(), 6, 0); x.fill() },
  ombu: (x, r) => { poli(x, [[-1.1, 0], [-.35, -1.6], [.3, -1.7], [1.2, 0]]); for (const s of [-1, 1]) trazo(x, [[0, -1.4], [s * 1.6, -3]], .25); copa(x, r, 0, -3.8, 3.2, 1.3, 40) },
  arbol: (x, r) => { trazo(x, [[0, 0], [.05, -1.8], [-.5, -2.7]], .2); trazo(x, [[.05, -1.6], [.7, -2.8]], .13); copa(x, r, 0, -3.1, 1.5, 1, 30) },
  quebracho: (x, r) => { trazo(x, [[0, 0], [0, -3.4]], .34); for (let i = 0; i < 5; i++) trazo(x, [[0, -1.8 - r() * 1.4], [(r() - .5) * 3, -3.6 - r()]], .1); copa(x, r, 0, -4.2, 2, .9, 34) },
  pino: (x, r) => { trazo(x, [[0, 0], [0, -1]], .2); for (let i = 0; i < 5; i++) poli(x, [[-1.1 + i * .18, -.7 - i * .65], [0, -2 - i * .65], [1.1 - i * .18, -.7 - i * .65]]) },
  alamo: (x, r) => { trazo(x, [[0, 0], [0, -1.6]], .17); copa(x, r, 0, -4.6, .55, 3.2, 46) },
  palma: (x, r) => { const t = (r() - .5) * .9; trazo(x, [[0, 0], [t * .4, -2.6], [t, -5]], .22); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; x.beginPath(); x.lineWidth = .13; x.strokeStyle = x.fillStyle; x.moveTo(t, -5); x.quadraticCurveTo(t + Math.cos(a) * 1.1, -5.7 - Math.sin(a) * .6, t + Math.cos(a) * 2.1, -4.7 - Math.sin(a) * 1.1); x.stroke() } },
  sauce: (x, r) => { trazo(x, [[0, 0], [.2, -2.4]], .3); copa(x, r, 0, -3.4, 1.9, 1.1, 30); for (let i = 0; i < 60; i++) { const a = (r() - .5) * 3.8, y = -3.6 + Math.abs(a) * .35; trazo(x, [[a, y], [a * 1.04, y + .8 + r() * 1.6]], .035) } },
  cardon: (x, r) => { const h = 2.6 + r() * 1.8; trazo(x, [[0, 0], [0, -h]], .42); for (const s of [-1, 1]) if (r() > .25) { const y = -h * (.35 + r() * .3); trazo(x, [[0, y], [s * .8, y], [s * .8, y - .7 - r()]], .3) } },
  vid: (x, r) => { trazo(x, [[0, 0], [0, -.9]], .07); copa(x, r, 0, -.95, .5, .28, 9) },
  poste: (x) => { trazo(x, [[0, 0], [0, -1.25]], .13); for (const y of [-.55, -.9, -1.15]) trazo(x, [[-2.2, y], [2.2, y]], .018) },
  molino: (x) => { for (const s of [-1, 1]) trazo(x, [[s * .9, 0], [s * .12, -6]], .09); for (let y = 1; y < 6; y += 1.2) trazo(x, [[-.8 + y * .12, -y], [.8 - y * .12, -y - .6]], .05); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; trazo(x, [[Math.cos(a) * .3, -6.2 + Math.sin(a) * .3], [Math.cos(a) * 1.3, -6.2 + Math.sin(a) * 1.3]], .17) } poli(x, [[.1, -6.3], [1.9, -6.6], [1.9, -5.8]]) },
  vaca: (x, r) => { elipse(x, 0, -1, .85, .45); for (const a of [-.6, -.35, .35, .6]) trazo(x, [[a, -.8], [a, 0]], .13); elipse(x, .95 * (r() > .5 ? 1 : -1), -1.15, .3, .24) },
  llama: (x, r) => { elipse(x, 0, -.95, .6, .36); for (const a of [-.4, -.2, .2, .4]) trazo(x, [[a, -.8], [a, 0]], .09); trazo(x, [[.42, -1.05], [.6, -1.9]], .2); elipse(x, .7, -1.95, .22, .14); trazo(x, [[.56, -2], [.54, -2.28]], .06) },
  sombrilla: (x) => { trazo(x, [[0, 0], [.25, -2]], .06); x.beginPath(); x.ellipse(.27, -1.95, 1.2, .65, .1, Math.PI, TAU); x.fill() },
  faro: (x) => { poli(x, [[-1.4, 0], [-.8, -12], [.8, -12], [1.4, 0]]); poli(x, [[-.6, -12], [-.6, -13.4], [0, -14.3], [.6, -13.4], [.6, -12]]); x.fillStyle = 'rgba(255,230,170,.85)'; elipse(x, 0, -12.8, .45, .45) },
  bote: (x) => { poli(x, [[-2.2, -.6], [2.3, -.7], [1.5, 0], [-1.6, 0]]); trazo(x, [[.2, -.6], [.2, -2.4]], .07); poli(x, [[.3, -2.3], [1.5, -.9], [.3, -.9]]) },
  farol: (x) => { const c = x.fillStyle; trazo(x, [[0, 0], [0, -3.8], [.55, -4.1]], .11); const g = x.createRadialGradient(.6, -3.95, .05, .6, -3.95, 1.7); g.addColorStop(0, 'rgba(255,222,160,.95)'); g.addColorStop(.18, 'rgba(255,196,120,.45)'); g.addColorStop(1, 'rgba(255,180,100,0)'); x.fillStyle = g; elipse(x, .6, -3.95, 1.7, 1.7); x.fillStyle = c },
  auto: (x) => { poli(x, [[-1.9, -.35], [-1.8, -.95], [-.9, -1.05], [-.45, -1.5], [.8, -1.5], [1.3, -1], [1.95, -.9], [1.9, -.35]]); for (const a of [-1.2, 1.2]) elipse(x, a, -.33, .34, .34) },
  edificio: (x, r) => { const w = 2 + r() * 4, h = 4 + r() * r() * 14, c = x.fillStyle; x.fillRect(-w / 2, -h, w, h); x.fillRect(-w / 4, -h - .8, w / 3, .8); for (let y = 1.2; y < h - .6; y += 1.1) for (let a = -w / 2 + .35; a < w / 2 - .5; a += .8) if (r() > .68) { x.fillStyle = r() > .2 ? 'rgba(255,210,140,.85)' : 'rgba(170,210,255,.7)'; x.fillRect(a, -y, .36, .55) } x.fillStyle = c },
}

// Época de un año: 0 antes de 1940, 1 hasta 1969, 2 los setenta, 3 ochenta y noventa, 4 desde 2000
export const epocaDe = anio => anio < 1940 ? 0 : anio < 1970 ? 1 : anio < 1980 ? 2 : anio < 2000 ? 3 : 4
export function pintarPaisaje(region, W = 4096, { epoca = 3, evento = '', semilla = '' } = {}) {
  const d = R[region] || R.hogar, H = W / 2, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = azar((region || 'hogar') + semilla)
  const ppr = W / TAU, hor = H / 2, Yel = e => (.5 - e / Math.PI) * H, Ys = dist => Yel(Math.atan(-OJO / dist))
  const enRueda = f => { for (const k of [-W, 0, W]) { x.save(); x.translate(k, 0); f(); x.restore() } }
  if (d.casa) { casa(x, W, H, r, Yel, Ys, ppr, enRueda, epoca); adornos(x, W, H, r, Yel, Ys, ppr, enRueda, evento); return grano(x, c, r) }
  // cielo, sol o luna y nubes
  const g = x.createLinearGradient(0, H * .1, 0, hor); g.addColorStop(0, d.cielo[0]); g.addColorStop(.6, d.cielo[1]); g.addColorStop(1, d.cielo[2]); x.fillStyle = g; x.fillRect(0, 0, W, hor)
  const [azBase, el, luz] = d.sol, az = azBase + (r() - .5) * 1.6, sx = W / 2 + az * ppr, sy = Yel(el)
  enRueda(() => { const s = x.createRadialGradient(sx, sy, 0, sx, sy, H * .3); s.addColorStop(0, luz); s.addColorStop(.06, luz); s.addColorStop(.09, mezcla(luz, d.cielo[2], .4) + 'aa'); s.addColorStop(1, luz + '00'); x.fillStyle = s; x.fillRect(sx - H * .3, sy - H * .3, H * .6, H * .6) })
  x.filter = `blur(${W / 500}px)`
  for (let i = 0; i < 70; i++) { const cx = r() * W, e = .06 + r() * r() * .6, w = W * (.02 + r() * .06); x.fillStyle = mezcla(d.cielo[r() > .5 ? 1 : 2], '#ffffff', r() * .45) + (r() > .5 ? '66' : '3d'); enRueda(() => { for (let k = 0; k < 6; k++) elipse(x, cx + (k - 3) * w * .28, Yel(e) + Math.sin(k * 2.1) * w * .04, w * .3, w * (.05 + .03 * Math.sin(k))) }) }
  x.filter = 'none'
  // cordones de cerros, del más lejano al más cercano (su alto se mide en grados)
  for (const [lejos, alto, color, nieve, franjas] of d.sierras || []) {
    const pts = [], f = [2 + r() * 2, 5 + r() * 4, 13 + r() * 9], fase = [r() * 9, r() * 9, r() * 9]
    for (let i = 0; i <= 360; i++) { const a = i / 360 * TAU; const h = .55 + .28 * Math.sin(a * Math.round(f[0]) + fase[0]) + .2 * Math.sin(a * Math.round(f[1]) + fase[1]) + .09 * Math.sin(a * Math.round(f[2]) + fase[2]) + (r() - .5) * .05; pts.push([i / 360 * W, Yel(Math.max(.04, h) * alto * Math.PI / 180)]) }
    const haz = Math.min(.75, lejos / 190), base = mezcla(color, d.bruma, haz), cima = hor - alto * Math.PI / 180 * ppr
    const silueta = () => { x.beginPath(); x.moveTo(0, hor + 4); pts.forEach(p => x.lineTo(...p)); x.lineTo(W, hor + 4); x.closePath() }
    const lg = x.createLinearGradient(0, cima, 0, hor); lg.addColorStop(0, base); lg.addColorStop(1, mezcla(base, d.bruma, .6)); x.fillStyle = lg; silueta(); x.fill()
    if (franjas || nieve) { x.save(); silueta(); x.clip()
      if (franjas) franjas.forEach((col, i) => { x.strokeStyle = mezcla(col, d.bruma, haz) + 'cc'; x.lineWidth = (hor - cima) * .09; x.beginPath(); for (let k = 0; k <= W; k += 24) { const y = cima + (hor - cima) * (.2 + i * .19) + Math.sin(k / W * TAU * 9 + i) * (hor - cima) * .06; k ? x.lineTo(k, y) : x.moveTo(k, y) } x.stroke() })
      if (nieve) { x.fillStyle = mezcla('#f4f6fb', d.bruma, haz * .6); x.beginPath(); x.moveTo(0, 0); for (let k = 0; k <= W; k += W / 300) x.lineTo(k, cima + (hor - cima) * (.3 + .1 * Math.sin(k / W * TAU * 37) + r() * .09)); x.lineTo(W, 0); x.fill() }
      x.restore() }
  }
  // suelo: oscuro cerca, claro y brumoso hacia el horizonte
  const s = x.createLinearGradient(0, hor, 0, H); s.addColorStop(0, d.bruma); s.addColorStop(.05, mezcla(d.suelo[1], d.bruma, .35)); s.addColorStop(.2, d.suelo[1]); s.addColorStop(1, d.suelo[0]); x.fillStyle = s; x.fillRect(0, hor, W, hor)
  if (d.mar) { const y0 = hor, y1 = Ys(30), m = x.createLinearGradient(0, y0, 0, y1); m.addColorStop(0, mezcla(d.mar[1], d.bruma, .5)); m.addColorStop(1, d.mar[0]); x.fillStyle = m; x.fillRect(0, y0, W, y1 - y0)
    for (let i = 0; i < 2600; i++) { const y = y0 + r() ** 1.6 * (y1 - y0), cerca = (y - y0) / (y1 - y0), px = r() * W, hacia = Math.abs(px - sx) < W * .045; x.fillStyle = hacia && r() > .3 ? luz + 'cc' : d.mar[1] + '99'; x.fillRect(px, y, 4 + cerca * 38 * r(), 1 + cerca * 2) }
    x.fillStyle = '#f2ead888'; for (let i = 0; i < 700; i++) x.fillRect(r() * W, y1 + (r() - .5) * 8, 8 + r() * 40, 2.5) }
  // textura del suelo, en perspectiva
  for (let i = 0; i < 9000; i++) { const dist = 1.6 + r() ** 1.7 * 26; if (d.mar && dist > 28) continue; const px = r() * W, e = ppr / dist, k = 1 - Math.exp(-dist / 30); x.fillStyle = mezcla(r() > .5 ? d.suelo[0] : mezcla(d.suelo[1], '#ffffff', .22), d.bruma, k) + '88'; elipse(x, px, Ys(dist), (.04 + r() * .1) * e, (.012 + r() * .02) * e * OJO / dist * 2) }
  if (d.adoquin) for (let dist = 1.8; dist < 30; dist *= 1.13) { x.strokeStyle = '#0c0a0e99'; x.lineWidth = Math.max(1, 30 / dist); x.beginPath(); x.moveTo(0, Ys(dist)); x.lineTo(W, Ys(dist)); x.stroke(); for (let px = r() * 40; px < W; px += .5 * ppr / dist) { x.beginPath(); x.moveTo(px, Ys(dist)); x.lineTo(px, Ys(dist * 1.13)); x.stroke() } }
  // vegetación y objetos: de lo lejano a lo cercano, cada uno con su sombra
  const puestos = []
  for (const [tipo, n, desde, hasta] of d.cosas) for (let i = 0; i < n; i++) puestos.push({ tipo, dist: desde + (hasta - desde) * r(), px: r() * W, s: .75 + r() * .55, color: tipo === 'mata' ? d.pasto : tipo === 'roca' ? mezcla(d.suelo[0], '#777777', .25) : tipo === 'duna' ? d.suelo[1] : mezcla('#14110f', d.suelo[0], .4) })
  if (d.pasto) for (let i = 0; i < (d.ralo ?? 900); i++) puestos.push({ tipo: 'mata', dist: 4.5 + r() ** 1.3 * 15, px: r() * W, s: .5 + r() * .5, color: mezcla(d.pasto, d.suelo[0], r() * .7) })
  const deEpoca = [[['molino', 1, 14, 26], ['poste', 16, 6, 24]], [['molino', 2, 16, 34], ['poste', 14, 8, 30]], [['columna', 16, 9, 40], ['auto', 2, 12, 24]], [['columna', 20, 8, 40], ['antena', 3, 18, 40]], [['farol', 9, 9, 28], ['generador', 4, 40, 60]]][epoca]
  for (const [tipo, n, desde, hasta] of deEpoca) for (let i = 0; i < n; i++) puestos.push({ tipo, dist: desde + (hasta - desde) * r(), px: r() * W, s: .8 + r() * .4, color: mezcla('#14110f', d.suelo[0], .4) })
  adornos(x, W, H, r, Yel, Ys, ppr, enRueda, evento)
  puestos.sort((a, b) => b.dist - a.dist)
  for (const o of puestos) {
    if (d.mar && o.dist > 28 && o.tipo !== 'faro' && o.tipo !== 'bote') continue
    const e = ppr / o.dist, k = Math.min(.82, 1 - Math.exp(-o.dist / (o.tipo === 'edificio' ? 60 : 42))), y = Ys(o.dist), color = mezcla(o.color, d.bruma, k)
    enRueda(() => {
      x.translate(o.px, y); if (o.tipo !== 'duna' && o.tipo !== 'mata') { x.fillStyle = '#0000003a'; elipse(x, -Math.sign(d.sol[0]) * e * .8, 0, e * 1.3, e * .12) }
      x.scale(e * o.s, e * o.s); x.fillStyle = color; const rr = azar(`${o.tipo}${o.px}`); DIBUJOS[o.tipo](x, rr)
    })
  }
  // banda de bruma sobre el horizonte, para dar aire
  const b = x.createLinearGradient(0, hor - H * .06, 0, hor + H * .03); b.addColorStop(0, d.bruma + '00'); b.addColorStop(.65, d.bruma + '59'); b.addColorStop(1, d.bruma + '00'); x.fillStyle = b; x.fillRect(0, hor - H * .06, W, H * .09)
  return grano(x, c, r)
}
// Una habitación que cambia con la época: paredes, piso, muebles y luz
function casa(x, W, H, r, Yel, Ys, ppr, enRueda, ep) {
  const zocalo = Ys(5.2), P = [['#140c07', '#4a3220', '#5e4128'], ['#20161c', '#8a6470', '#a68088'], ['#241808', '#94662a', '#b08236'], ['#1c1418', '#6a5058', '#86646a'], ['#2a2c32', '#8c9098', '#aab0b8']][ep]
  const g = x.createLinearGradient(0, 0, 0, zocalo); P.forEach((col, i) => g.addColorStop(i * .5, col)); x.fillStyle = g; x.fillRect(0, 0, W, zocalo)
  // paredes
  if (ep === 0) for (let px = 0; px < W; px += W / 70) { x.fillStyle = r() > .5 ? '#00000040' : '#ffffff0d'; x.fillRect(px, 0, W / 70 - 5, zocalo); x.fillStyle = '#000000aa'; x.fillRect(px, 0, 5, zocalo) }
  if (ep === 1) for (let y = H * .08; y < zocalo - 30; y += 92) for (let px = (y % 2) * 60; px < W; px += 118) { x.fillStyle = '#f6dcc830'; for (let k = 0; k < 5; k++) elipse(x, px + Math.cos(k * 1.256) * 17, y + Math.sin(k * 1.256) * 17, 13, 13); x.fillStyle = '#3a101c55'; elipse(x, px, y, 9, 9) }
  if (ep === 2) for (let y = H * .06; y < zocalo - 40; y += 150) for (let px = 0; px < W; px += 150) for (let k = 3; k > 0; k--) { x.fillStyle = k % 2 ? '#f2c65a40' : '#3a220855'; elipse(x, px + 75, y + 75, k * 23, k * 23) }
  if (ep === 3) for (let px = 0; px < W; px += W / 110) { x.fillStyle = '#00000033'; x.fillRect(px, 0, W / 320, zocalo); x.fillStyle = '#ffffff14'; x.fillRect(px + W / 220, 0, 3, zocalo) }
  if (ep === 4) for (let y = Yel(.34), f = 0; y < zocalo - 8; y += 34, f++) for (let px = (f % 2) * 45; px < W; px += 92) if (Math.sin(px / W * TAU * 3) > .25) { x.fillStyle = mezcla('#7a4234', '#b06a50', r()); x.fillRect(px, y, 86, 28) }
  // piso
  const s = x.createLinearGradient(0, zocalo, 0, H); s.addColorStop(0, ['#3a2615', '#8a8078', '#6e4a1c', '#7a5230', '#70747c'][ep]); s.addColorStop(1, ['#0e0804', '#2c2824', '#24160a', '#24160c', '#24262a'][ep]); x.fillStyle = s; x.fillRect(0, zocalo, W, H - zocalo)
  for (let dist = 1.5, f = 0; dist < 5.2; dist *= ep === 1 ? 1.17 : 1.11, f++) {
    const y0 = Ys(dist * (ep === 1 ? 1.17 : 1.11)), y1 = Ys(dist), paso = (ep === 1 ? .8 : ep === 3 ? .45 : 1.4) * ppr / dist
    if (ep === 1) { for (let px = (f % 2) * paso; px < W; px += paso * 2) { x.fillStyle = '#17120fcc'; x.fillRect(px, y0, paso, y1 - y0) } continue }
    if (ep === 2) { for (let i = 0; i < 900; i++) { x.strokeStyle = r() > .5 ? '#e0a84455' : '#3a240c88'; x.lineWidth = 3; const px = r() * W, y = y0 + r() * (y1 - y0); x.beginPath(); x.moveTo(px, y); x.lineTo(px + (r() - .5) * 14, y - r() * 12); x.stroke() } continue }
    x.strokeStyle = ep === 4 ? '#ffffff14' : '#120a0699'; x.lineWidth = 9 / dist; x.beginPath(); x.moveTo(0, y1); x.lineTo(W, y1); x.stroke()
    if (ep !== 4) for (let px = r() * paso; px < W; px += paso) { x.beginPath(); x.moveTo(px, y1); x.lineTo(px + (ep === 3 ? (f % 2 ? 1 : -1) * paso * .7 : 0), y0); x.stroke() }
  }
  x.fillStyle = '#160c08'; x.fillRect(0, zocalo - H * .014, W, H * .022); if (ep < 4) x.fillRect(0, Yel(.02), W, H * .006)
  // muebles y luces, en ocho tramos barajados para que ninguna habitación sea igual a otra
  const MUEBLES = [['ventana', 'candil', 'retratos', 'baul'], ['ventana', 'radio', 'retratos', 'lampara'], ['tele', 'lampara', 'ventana', 'cuadros'], ['tele', 'ventana', 'cintas', 'lampara'], ['ventana', 'guirnalda', 'planta', 'estante']][ep]
  const orden = Array.from({ length: 8 }, (_, i) => MUEBLES[i % 4]).sort(() => r() - .5), giro = r()
  orden.forEach((cosa, i) => enRueda(() => MUEBLE[cosa](x, (i + giro) / 8 * W, W, H, r, Yel, zocalo, ep)))
}
const halo = (x, cx, cy, radio, color) => { const g = x.createRadialGradient(cx, cy, 2, cx, cy, radio); g.addColorStop(0, color + 'ee'); g.addColorStop(.2, color + '88'); g.addColorStop(1, color + '00'); x.fillStyle = g; x.fillRect(cx - radio, cy - radio, radio * 2, radio * 2) }
const mesa = (x, cx, W, H, y, ancho) => { x.fillStyle = '#1b0f0a'; x.fillRect(cx - ancho / 2, y - H * .075, ancho, H * .018); for (const k of [-.45, .38]) x.fillRect(cx + k * ancho, y - H * .06, W * .006, H * .078) }
const MUEBLE = {
  ventana: (x, cx, W, H, r, Yel, z, ep) => { const w = W * (ep === 4 ? .075 : .046), y = Yel(.26), h = H * .2; x.fillStyle = '#160c08'; x.fillRect(cx - w / 2 - 14, y - 14, w + 28, h + 28)
    const g = x.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, ['#c9a878', '#f8e3b8', '#ffd9a0', '#cfd8ee', '#1a2140'][ep]); g.addColorStop(1, ['#6a4a30', '#c98f74', '#c06a3a', '#7a86a8', '#4a3a58'][ep]); x.fillStyle = g; x.fillRect(cx - w / 2, y, w, h)
    if (ep === 4) for (let i = 0; i < 90; i++) { x.fillStyle = r() > .3 ? '#ffdf9a' : '#a8d0ff'; x.fillRect(cx - w / 2 + r() * w * .97, y + h * (.45 + r() * .52), 6, 9) }
    x.fillStyle = '#160c08'; x.fillRect(cx - 4, y, 8, h); if (ep < 4) { x.fillRect(cx - w / 2, y + h * .45, w, 8); for (const k of [-1, 1]) { x.fillStyle = ['#2c1a12', '#7a2f3c', '#8a6418', '#4a3448'][ep] + 'dd'; poli(x, [[cx + k * w * .52, y - 20], [cx + k * w * .92, y - 20], [cx + k * w * .82, y + h * 1.25], [cx + k * w * .46, y + h * 1.25], [cx + k * w * .68, y + h * .6]]) } } },
  candil: (x, cx, W, H, r, Yel, z) => { mesa(x, cx, W, H, z, W * .05); halo(x, cx, z - H * .11, W * .045, '#ffb45a'); x.fillStyle = '#20120a'; x.fillRect(cx - 10, z - H * .1, 20, H * .028); x.fillStyle = '#fff0c0'; elipse(x, cx, z - H * .11, 7, 17) },
  lampara: (x, cx, W, H, r, Yel, z) => { const y = Yel(.07); halo(x, cx, y, W * .06, '#ffd090'); x.fillStyle = '#e9c58c'; poli(x, [[cx - W * .008, y], [cx + W * .008, y], [cx + W * .013, y + H * .04], [cx - W * .013, y + H * .04]]); x.fillStyle = '#160c08'; x.fillRect(cx - 5, y + H * .04, 10, z - y - H * .03) },
  retratos: (x, cx, W, H, r, Yel) => { for (let k = 0; k < 3; k++) { const w = W * (.012 + r() * .011), h = w * 1.35, px = cx + (k - 1) * W * .028, py = Yel(.2 - (k % 2) * .08); x.fillStyle = '#a98446'; elipse(x, px, py + h / 2, w / 2 + 9, h / 2 + 9); x.fillStyle = mezcla('#2e2422', '#a88468', r()); elipse(x, px, py + h / 2, w / 2, h / 2); x.fillStyle = '#e0c4a8'; elipse(x, px, py + h * .4, w * .16, w * .2) } },
  cuadros: (x, cx, W, H, r, Yel) => { for (let k = 0; k < 4; k++) { const w = W * (.012 + r() * .016), px = cx + (k - 1.5) * W * .024, py = Yel(.24 - r() * .14); x.fillStyle = '#201008'; x.fillRect(px - w / 2 - 6, py - 6, w + 12, w + 12); x.fillStyle = mezcla('#e8a83c', '#3a6a6a', r()); x.fillRect(px - w / 2, py, w, w); x.fillStyle = '#00000066'; elipse(x, px, py + w * .6, w * .3, w * .2) } },
  baul: (x, cx, W, H, r, Yel, z) => { x.fillStyle = '#2a1709'; x.fillRect(cx - W * .03, z - H * .07, W * .06, H * .08); x.fillStyle = '#8a6a30'; for (const k of [-.022, 0, .022]) x.fillRect(cx + k * W - 4, z - H * .07, 8, H * .08) },
  radio: (x, cx, W, H, r, Yel, z) => { mesa(x, cx, W, H, z, W * .07); const w = W * .042, h = H * .085, y = z - H * .075 - h; x.fillStyle = '#4a2812'; x.beginPath(); x.roundRect(cx - w / 2, y, w, h, 42); x.fill(); x.fillStyle = '#c8a86a'; for (let i = 0; i < 7; i++) x.fillRect(cx - w * .36 + i * w * .11, y + h * .14, w * .05, h * .42); halo(x, cx, y + h * .76, W * .014, '#ffcf7a') },
  tele: (x, cx, W, H, r, Yel, z, ep) => { mesa(x, cx, W, H, z, W * .075); const w = W * .058, h = H * .11, y = z - H * .075 - h; x.fillStyle = ep === 2 ? '#8a4a1c' : '#1a1a1e'; x.beginPath(); x.roundRect(cx - w / 2, y, w, h, ep === 2 ? 60 : 18); x.fill(); halo(x, cx - w * .08, y + h / 2, w * 1.1, '#9fc4ff'); x.fillStyle = '#cfe2ff'; x.beginPath(); x.roundRect(cx - w * .4, y + h * .12, w * .66, h * .74, ep === 2 ? 36 : 12); x.fill(); x.fillStyle = '#0c0c10'; for (let y2 = y + h * .14; y2 < y + h * .85; y2 += 12) x.fillRect(cx - w * .4, y2, w * .66, 4); x.strokeStyle = '#222'; x.lineWidth = 7; for (const k of [-1, 1]) { x.beginPath(); x.moveTo(cx, y); x.lineTo(cx + k * w * .35, y - h * .5); x.stroke() } },
  cintas: (x, cx, W, H, r, Yel, z) => { for (let f = 0; f < 3; f++) { const y = Yel(.19 - f * .09); x.fillStyle = '#20100a'; x.fillRect(cx - W * .05, y, W * .1, 14); for (let px = cx - W * .048; px < cx + W * .046; px += 26) { const h = H * (.035 + r() * .012); x.fillStyle = mezcla(['#101014', '#8a2a2a', '#2a4a6a', '#c8c0b0'][Math.floor(r() * 4)], '#000000', r() * .3); x.fillRect(px, y - h, 22, h); x.fillStyle = '#e8e0d0'; x.fillRect(px + 4, y - h * .7, 14, h * .35) } } },
  guirnalda: (x, cx, W, H, r, Yel) => { x.strokeStyle = '#101010'; x.lineWidth = 4; const y = Yel(.3); x.beginPath(); x.moveTo(cx - W * .06, y); x.quadraticCurveTo(cx, y + H * .08, cx + W * .06, y); x.stroke(); for (let i = 0; i <= 8; i++) { const t = i / 8, px = cx - W * .06 + t * W * .12, py = y + H * .16 * t * (1 - t) + 10; halo(x, px, py, 34, '#ffe0a0'); x.fillStyle = '#fff4d0'; elipse(x, px, py, 7, 10) } },
  planta: (x, cx, W, H, r, Yel, z) => { x.fillStyle = '#8a4a34'; poli(x, [[cx - 50, z - H * .06], [cx + 50, z - H * .06], [cx + 36, z + H * .01], [cx - 36, z + H * .01]]); for (let i = 0; i < 26; i++) { x.fillStyle = mezcla('#1c4a2a', '#4a7a3a', r()); x.save(); x.translate(cx, z - H * .06); x.rotate((r() - .5) * 2.2); elipse(x, 0, -H * (.03 + r() * .09), 17, H * .03); x.restore() } },
  estante: (x, cx, W, H, r, Yel, z) => { for (let f = 0; f < 2; f++) { const y = Yel(.17 - f * .11); x.fillStyle = '#d8d4cc'; x.fillRect(cx - W * .045, y, W * .09, 10); for (let i = 0; i < 5; i++) { x.fillStyle = mezcla('#22303a', '#d8a860', r()); const px = cx - W * .038 + i * W * .018; r() > .5 ? elipse(x, px, y - 26, 22, 26) : x.fillRect(px - 18, y - 60, 36, 60) } } },
}
// Si el recuerdo tiene un evento etiquetado, el lugar lo celebra
function adornos(x, W, H, r, Yel, Ys, ppr, enRueda, evento) {
  const e = (evento || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); if (!e) return
  const tira = (y, caida, pinta) => { for (let i = 0; i < 16; i++) { const cx = (i + .5) / 16 * W; enRueda(() => { x.strokeStyle = '#1a1212'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - W / 32, y); x.quadraticCurveTo(cx, y + caida * 2, cx + W / 32, y); x.stroke(); for (let k = 1; k < 8; k++) { const t = k / 8; pinta(cx - W / 32 + t * W / 16, y + 4 * caida * t * (1 - t), k + i) } }) } }
  if (/cumple|fiesta/.test(e)) { tira(Yel(.33), H * .02, (px, py, i) => { x.fillStyle = i % 2 ? '#f2e8d8' : '#c0392b'; poli(x, [[px - 22, py], [px + 22, py], [px, py + 54]]) }); for (let i = 0; i < 24; i++) { const px = r() * W, py = Yel(.02 + r() * .22); x.fillStyle = mezcla('#e8e0d0', '#c0392b', r()); elipse(x, px, py, 34, 44); x.strokeStyle = '#1a1212'; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py + 44); x.lineTo(px + 10, py + 150); x.stroke() } }
  else if (/casamiento|boda|bautismo|comunion/.test(e)) for (let i = 0; i < 90; i++) { const px = r() * W, py = Ys(2.4 + r() * 2.6), h = 30 + r() * 60; halo(x, px, py - h, 46, '#ffd890'); x.fillStyle = '#f4ecdc'; x.fillRect(px - 6, py - h, 12, h) }
  else if (/viaje|vacaciones/.test(e)) for (let i = 0; i < 9; i++) { const px = r() * W, py = Ys(3 + r() * 2), w = 110 + r() * 90; x.fillStyle = mezcla('#5a3018', '#2a4a5a', r()); x.beginPath(); x.roundRect(px - w / 2, py - w * .65, w, w * .65, 14); x.fill(); x.strokeStyle = '#1a0e08'; x.lineWidth = 9; x.strokeRect(px - w * .16, py - w * .8, w * .32, w * .15) }
  else tira(Yel(.33), H * .02, (px, py) => { x.fillStyle = '#f4ecdc'; elipse(x, px, py, 9, 9) })
}
function grano(x, c, r) {
  const t = document.createElement('canvas'); t.width = t.height = 256; const g = t.getContext('2d'), d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data.set([v, v, v, 22], i) } g.putImageData(d, 0, 0)
  x.fillStyle = x.createPattern(t, 'repeat'); x.fillRect(0, 0, c.width, c.height); return c
}
// Color de lo que flota en el aire de cada sala
// Cómo se mueve lo que flota en cada lugar, y la atmósfera: matiz (solo en salas grises), luz y bruma
export const AMBIENTE_SALA = {
  'Pampa': ['polvo', [1.34, 1.08, .6], .08, .12, 1.45, .1], 'Costa atlántica': ['viento', [.7, 1.04, 1.3], .18, .34, 1.1, 0], 'Patagonia': ['viento', [.62, .86, 1.42], -.02, .46, 1.35, .2],
  'Andes': ['nieve', [.72, .92, 1.42], .14, .22, 1.7, 0], 'Noroeste': ['polvo', [1.46, .98, .52], .16, .06, 1.6, 0], 'Puna': ['nieve', [.86, .82, 1.45], .2, 0, 1.9, 0],
  'Chaco': ['polvo', [1.14, 1.2, .55], -.05, .36, 1.3, .25], 'Mesopotamia': ['lluvia', [.66, 1.26, .72], .02, .6, 1.25, .25], 'Litoral': ['luciernagas', [.76, 1.2, .9], .06, .66, 1.3, .3],
  'Cuyo': ['hojas', [1.4, .98, .56], .06, .08, 1.5, .1], 'Buenos Aires': ['lluvia', [.88, .78, 1.38], -.06, .5, 1.65, .4], 'Monte y sierras': ['luciernagas', [.72, 1.2, .8], -.14, .3, 1.5, .45],
}
// sin región, manda la época: candil, sol de tarde, ámbar, penumbra de televisor, luz fría
export const AMBIENTE_CASA = [['polvo', [1.42, .94, .5], .06, 0, 1.8, .7], ['polvo', [1.18, 1.08, .78], .17, .14, .9, .1], ['polvo', [1.48, 1.02, .34], .02, .08, 1.35, .35], ['polvo', [.9, .92, 1.2], -.12, 0, 1.75, .6], ['polvo', [.62, .98, 1.42], .2, .05, 1.2, 0]]
export const AIRE = { 'Pampa': '#ffd9a0', 'Costa atlántica': '#ffffff', 'Patagonia': '#e8eef4', 'Andes': '#ffffff', 'Noroeste': '#ffc890', 'Puna': '#f4ead8', 'Chaco': '#f3e39a', 'Mesopotamia': '#e8f49a', 'Litoral': '#ffe27a', 'Cuyo': '#ffe4b4', 'Buenos Aires': '#c9b8ff', 'Monte y sierras': '#eaf2b4' }
