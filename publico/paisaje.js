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

export function pintarPaisaje(region, W = 4096) {
  const d = R[region] || R.hogar, H = W / 2, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = azar(region || 'hogar')
  const ppr = W / TAU, hor = H / 2, Yel = e => (.5 - e / Math.PI) * H, Ys = dist => Yel(Math.atan(-OJO / dist))
  const enRueda = f => { for (const k of [-W, 0, W]) { x.save(); x.translate(k, 0); f(); x.restore() } }
  if (d.casa) { casa(x, W, H, r, Yel, Ys, ppr, enRueda); return grano(x, c, r) }
  // cielo, sol o luna y nubes
  const g = x.createLinearGradient(0, H * .1, 0, hor); g.addColorStop(0, d.cielo[0]); g.addColorStop(.6, d.cielo[1]); g.addColorStop(1, d.cielo[2]); x.fillStyle = g; x.fillRect(0, 0, W, hor)
  const [az, el, luz] = d.sol, sx = W / 2 + az * ppr, sy = Yel(el)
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
// Una habitación: paredes empapeladas, piso de tablas, ventanas con luz, lámparas y cuadros
function casa(x, W, H, r, Yel, Ys, ppr, enRueda) {
  const zocalo = Ys(5.2), g = x.createLinearGradient(0, 0, 0, zocalo); g.addColorStop(0, '#1d1210'); g.addColorStop(.55, '#6e4436'); g.addColorStop(1, '#8a5a40'); x.fillStyle = g; x.fillRect(0, 0, W, zocalo)
  for (let px = 0; px < W; px += W / 96) { x.fillStyle = '#00000022'; x.fillRect(px, 0, W / 300, zocalo); x.fillStyle = '#f0c89018'; for (let y = H * .12; y < zocalo - 30; y += 70) { elipse(x, px + W / 180, y + (px % 2) * 30, 7, 11) } }
  const s = x.createLinearGradient(0, zocalo, 0, H); s.addColorStop(0, '#5a3a24'); s.addColorStop(1, '#1c100a'); x.fillStyle = s; x.fillRect(0, zocalo, W, H - zocalo)
  x.strokeStyle = '#120a0699'; for (let dist = 1.5; dist < 5.2; dist *= 1.11) { x.lineWidth = 9 / dist; x.beginPath(); x.moveTo(0, Ys(dist)); x.lineTo(W, Ys(dist)); x.stroke(); for (let px = r() * 300; px < W; px += 1.3 * ppr / dist) { x.beginPath(); x.moveTo(px, Ys(dist)); x.lineTo(px, Ys(dist * 1.11)); x.stroke() } }
  x.fillStyle = '#2a170f'; x.fillRect(0, zocalo - H * .014, W, H * .022); x.fillRect(0, Yel(.02), W, H * .006)
  for (let i = 0; i < 8; i++) {
    const cx = (i + .5) / 8 * W
    enRueda(() => {
      if (i % 2) { const w = W * .05, y = Yel(.26), h = H * .2, lg = x.createLinearGradient(0, y, 0, y + h); lg.addColorStop(0, '#f8e3b8'); lg.addColorStop(1, '#c98f74'); x.fillStyle = '#2a170f'; x.fillRect(cx - w / 2 - 14, y - 14, w + 28, h + 28); x.fillStyle = lg; x.fillRect(cx - w / 2, y, w, h); x.fillStyle = '#2a170f'; x.fillRect(cx - 4, y, 8, h); x.fillRect(cx - w / 2, y + h * .45, w, 8)
        for (const k of [-1, 1]) { x.fillStyle = '#7a2f3ccc'; poli(x, [[cx + k * w * .52, y - 20], [cx + k * w * .9, y - 20], [cx + k * w * .8, y + h * 1.25], [cx + k * w * .44, y + h * 1.25], [cx + k * w * .66, y + h * .6]]) }
        const brillo = x.createRadialGradient(cx, zocalo + H * .08, 0, cx, zocalo + H * .08, W * .08); brillo.addColorStop(0, '#ffd9a052'); brillo.addColorStop(1, '#ffd9a000'); x.fillStyle = brillo; x.fillRect(cx - W * .08, zocalo, W * .16, H * .18) }
      else { for (let k = 0; k < 3; k++) { const w = W * (.012 + r() * .012), h = w * (1 + r() * .4), px = cx + (k - 1) * W * .026, py = Yel(.2 - (k % 2) * .07); x.fillStyle = '#c39a5c'; x.fillRect(px - w / 2 - 7, py - 7, w + 14, h + 14); x.fillStyle = mezcla('#3a2c2a', '#b08a6a', r()); x.fillRect(px - w / 2, py, w, h) }
        const ly = Yel(.08), halo = x.createRadialGradient(cx + W * .045, ly, 4, cx + W * .045, ly, W * .06); halo.addColorStop(0, '#ffe6b4ee'); halo.addColorStop(.15, '#ffc880aa'); halo.addColorStop(1, '#ffc88000'); x.fillStyle = halo; x.fillRect(cx - W * .02, ly - W * .06, W * .13, W * .12); x.fillStyle = '#e9c58c'; poli(x, [[cx + W * .037, ly], [cx + W * .053, ly], [cx + W * .058, ly + H * .04], [cx + W * .032, ly + H * .04]]); x.fillStyle = '#1b0f0a'; x.fillRect(cx + W * .0437, ly + H * .04, W * .0026, zocalo - ly - H * .02)
          x.fillRect(cx - W * .04, zocalo - H * .075, W * .07, H * .018); x.fillRect(cx - W * .035, zocalo - H * .06, W * .006, H * .075); x.fillRect(cx + W * .018, zocalo - H * .06, W * .006, H * .075) }
    })
  }
}
function grano(x, c, r) {
  const t = document.createElement('canvas'); t.width = t.height = 256; const g = t.getContext('2d'), d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data.set([v, v, v, 22], i) } g.putImageData(d, 0, 0)
  x.fillStyle = x.createPattern(t, 'repeat'); x.fillRect(0, 0, c.width, c.height); return c
}
// Color de lo que flota en el aire de cada sala
export const AIRE = { 'Pampa': '#ffd9a0', 'Costa atlántica': '#ffffff', 'Patagonia': '#e8eef4', 'Andes': '#ffffff', 'Noroeste': '#ffc890', 'Puna': '#f4ead8', 'Chaco': '#f3e39a', 'Mesopotamia': '#e8f49a', 'Litoral': '#ffe27a', 'Cuyo': '#ffe4b4', 'Buenos Aires': '#c9b8ff', 'Monte y sierras': '#eaf2b4' }
