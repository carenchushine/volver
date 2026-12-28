import * as THREE from 'three'
import { GLTFLoader } from './lib/GLTFLoader.js'
import * as S from './sombras.js'
import { REGIONES } from './regiones.mjs'
import { pintarPaisaje, epocaDe, AMBIENTE_SALA, AMBIENTE_CASA } from './paisaje.js'
import { mergeGeometries } from './lib/utils/BufferGeometryUtils.js'
// Texturas de madera, corteza y tablas hechas con canvas: vetas, juntas y sombra suave arriba-abajo. Sin archivos.
const TEX = {}, MADERAS = { poste: ['#4a3424', 'vetas'], mesa: ['#5b3f26', 'tablas'], banco: ['#6e4e2e', 'tablas'], caja: ['#8a6a45', 'tablas'], tronco: ['#3d3026', 'corteza'] }
function textura(tipo) {
  if (TEX[tipo]) return TEX[tipo]
  const [base, modo] = MADERAS[tipo], c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), R = Math.random
  x.fillStyle = base; x.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(20,12,6,${.05 + R() * .22})`; x.lineWidth = .5 + R() * 2; const y0 = R() * 256, f = .02 + R() * .04; x.beginPath(); for (let px = 0; px <= 256; px += 8) { const y = y0 + Math.sin(px * f + i) * 6 + Math.sin(px * .11) * 2; px ? x.lineTo(px, y) : x.moveTo(px, y) } x.stroke() }
  if (modo === 'tablas') for (let y = 0; y < 256; y += 64) { x.fillStyle = 'rgba(12,7,4,.6)'; x.fillRect(0, y, 256, 3) }
  if (modo === 'corteza') for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(8,6,4,${.2 + R() * .4})`; x.fillRect(R() * 256, R() * 256, 2 + R() * 4, 30 + R() * 90) }
  const sombra = x.createLinearGradient(0, 0, 0, 256); sombra.addColorStop(0, 'rgba(255,240,220,.12)'); sombra.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = sombra; x.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(0,0,0,${R() * .25})`; x.fillRect(R() * 256, R() * 256, 1, 1) }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping
  return (TEX[tipo] = t)
}
const TAU = Math.PI * 2, { lerp, clamp, degToRad } = THREE.MathUtils
const suave = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt))
const corto = a => Math.atan2(Math.sin(a), Math.cos(a))
const CALOR = { blanco: [.86, .1], lona: [.7, .05], gris: [.42, .25], negro: [.035, .95], vidrio: [.05, .9], luz: [1.6, 0], rojo: [.9, 0] }
export const VEHICULOS = { pie: 'A pie', nadar: 'Nadando', bici: 'Bicicleta', carreta: 'Carreta', sulky: 'Sulky', tren: 'Tren', colectivo: 'Colectivo', kombi: 'Kombi', gol: 'VW de los 90' }
const COCHE = { // cámara a bordo, centro para verlo pasar, distancia, velocidad (m/s), duración (s)
  carreta: { abordo: [0, 2.45, -1.75], cz: -1.4, d: 7.6, v: 2.2, dur: 13 }, sulky: { abordo: [0, 2.15, .35], cz: -1.5, d: 5.6, v: 5, dur: 11.5 },
  kombi: { abordo: [0, 1.75, -2.2], cz: 0, d: 5.6, v: 17, dur: 10 }, gol: { abordo: [0, 1.42, -.75], cz: 0, d: 4.9, v: 24, dur: 9 },
  pie: { abordo: [0, 1.65, 0], cz: 0, d: 5, v: 1.5, dur: 9 }, nadar: { abordo: [0, 1.3, 0], cz: 0, d: 5, v: 1.2, dur: 10 }, bici: { abordo: [0, 1.62, .42], cz: 0, d: 4, v: 5.5, dur: 9 },
  tren: { abordo: [0, 2.75, 1.5], cz: 0, d: 8, v: 14, dur: 10 }, colectivo: { abordo: [0, 2.05, -2.5], cz: 0, d: 7.4, v: 11, dur: 10 } }
export const DURACION = Object.fromEntries(Object.entries(COCHE).map(([k, c]) => [k, c.dur]))

export class Mundo {
  constructor(lienzo, { salida = 'pantalla', pared = 1, paredes = 1, arco = 360 } = {}) {
    this.salida = salida; this.pared = pared; this.paredes = paredes; this.arco = arco
    const r = this.r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance' })
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.setPixelRatio(1)
    this.yaw = 0; this.pitch = 0; this.vYaw = 0; this.mYaw = null; this.fov = 74; this.mFov = 74; this.paso = new THREE.Vector3(); this.mPaso = new THREE.Vector3()
    this.t = 0; this.fx = 1; this.nieve = 1; this.mNieve = 0; this.blanco = 0; this.mBlanco = 0; this.barrido = 0; this.mBarrido = 0; this.estela = 0
    this.telefonos = []; this.activo = -1; this.viaje = null; this.portada = false; this.cuadros = []
    this.g = { uT: { value: 0 }, uTonoForz: { value: -1 }, uFx: { value: 1 }, uDist: { value: 0 }, uLargo: { value: 130 }, uCielo: { value: .03 }, uFin: { value: 0 }, uAsfalto: { value: 0 }, uLuz: { value: new THREE.Vector3(.5, .8, .45) } }
    this.cam = new THREE.PerspectiveCamera(74, 1, .05, 400); this.camV = new THREE.PerspectiveCamera(60, 1, .05, 400)
    this.lugar = new THREE.Scene(); this.camino = new THREE.Scene()
    this.#esfera(); this.#motas(); this.#camino(); this.#paisajes(); this.#cinta(); this.medir(); addEventListener('resize', () => { this.medir(); if (this.sitio && this.ims) { this.#ponerLaminas(); this.#ponerTelefonos(this.ims.length) } })
  }
  async cargar() {
    const g = await new GLTFLoader().loadAsync('./modelos.glb'); this.mod = {}
    g.scene.updateMatrixWorld(true); for (const o of [...g.scene.children]) this.mod[o.name] = o
    this.coches = {}
    for (const n of ['bici', 'tren', 'colectivo']) this.mod[n] = this.#modelo(n)
    for (const n of Object.keys(COCHE)) { const o = this.mod[n]; if (!o) continue; o.position.set(0, 0, 0); this.matsCoche ||= []; this.matsCoche.push(...Object.entries(this.#vestir(o, 0))); o.visible = false; this.camino.add(o); this.coches[n] = o }
  }
  // Bicicleta, tren y colectivo: formas simples con los mismos materiales que los demás vehículos (miran hacia -z)
  #modelo(tipo) {
    const g = new THREE.Group(), mats = {}
    const mat = n => mats[n] ||= Object.assign(new THREE.MeshBasicMaterial(), { name: n })
    const p = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0, nombre = '') => { const o = new THREE.Mesh(geo, mat(m)); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.name = nombre; g.add(o); return o }
    const caja = (w, h, d) => new THREE.BoxGeometry(w, h, d), cil = (r, l, s = 10) => new THREE.CylinderGeometry(r, r, l, s)
    const rueda = (r, grueso, x, z) => { const o = new THREE.Group(); o.name = 'rueda'; o.position.set(x, r, z); const aro = new THREE.Mesh(new THREE.TorusGeometry(r - grueso, grueso, 6, 22).rotateY(Math.PI / 2), mat('negro')); o.add(aro); for (let k = 0; k < 4; k++) { const rayo = new THREE.Mesh(caja(.012, (r - grueso) * 2, .012), mat('gris')); rayo.rotation.x = k * Math.PI / 4; o.add(rayo) } g.add(o) }
    if (tipo === 'bici') {
      rueda(.34, .025, 0, -.55); rueda(.34, .025, 0, .55)
      p(cil(.018, 1.05), 'negro', 0, .62, 0, Math.PI / 2 - .12); p(cil(.018, .62), 'negro', 0, .5, -.34, -.45); p(cil(.018, .55), 'negro', 0, .56, .33, .35); p(cil(.018, .8), 'negro', 0, .72, -.5, .22)
      p(cil(.02, .62), 'negro', 0, 1.12, -.42, 0, 0, Math.PI / 2); for (const x of [-.31, .31]) p(cil(.028, .14), 'blanco', x, 1.12, -.42, 0, 0, Math.PI / 2)
      p(caja(.12, .05, .26), 'negro', 0, .86, .32); p(cil(.05, .03, 14), 'blanco', .12, 1.14, -.43)
    } else if (tipo === 'tren') {
      p(cil(.85, 3.4, 20), 'negro', 0, 1.65, -1.2, Math.PI / 2); p(cil(.2, .9), 'negro', 0, 2.8, -2.4); p(cil(.3, .2), 'gris', 0, 3.3, -2.4); p(cil(.62, .1, 20), 'blanco', 0, 1.65, -2.95, Math.PI / 2)
      p(caja(2, .15, 2.2), 'negro', 0, 3.35, 1.6); for (const x of [-.95, .95]) { p(caja(.1, 2.4, .1), 'negro', x, 2.1, .6); p(caja(.1, 2.4, .1), 'negro', x, 2.1, 2.6); p(caja(.1, 1, 2), 'gris', x, 1.4, 1.6) }
      p(caja(1.9, .25, 6), 'gris', 0, .85, .1); for (const x of [-.85, .85]) for (const z of [-2.1, -.7, .9, 2.3]) rueda(.55, .09, x, z)
    } else {
      p(caja(2.4, 1, 6.2), 'gris', 0, 1.05, 0); p(caja(2.4, .25, 6.2), 'blanco', 0, 3, 0); p(caja(2.3, .12, 6), 'blanco', 0, 3.17, 0)
      for (const x of [-1.17, 1.17]) for (let z = -3; z <= 3; z += 1) p(caja(.07, 1.35, .09), 'blanco', x, 2.2, z)
      for (const x of [-1.15, 1.15]) p(caja(.08, 1.35, .14), 'blanco', x, 2.2, -3.05); p(caja(1.1, .28, .06), 'negro', 0, 2.82, -3.12)
      p(new THREE.TorusGeometry(.3, .035, 6, 20), 'negro', -.55, 1.72, -2.85, -1.1)
      for (const x of [-1.05, 1.05]) for (const z of [-2.1, 2.1]) rueda(.5, .14, x, z)
    }
    return g
  }
  figura(nombre, tono = 0, extra = {}) {
    const [c, b] = CALOR[nombre.split('.')[0]] || [.5, .2]
    return new THREE.ShaderMaterial({ vertexShader: S.figuraV, fragmentShader: S.figuraF, side: THREE.DoubleSide, defines: extra.defines || {}, uniforms: { ...this.g, uCalor: { value: c }, uBrillo: { value: b }, uTono: { value: tono }, uEncendido: { value: 0 }, uLejos: { value: extra.lejos ?? 0 } } })
  }
  #vestir(o, tono) { const m = {}; o.traverse(x => { if (x.isMesh) x.material = m[x.material.name] ||= this.figura(x.material.name, tono) }); return m }
  #esfera() {
    const A = 256, B = 128, p = [], u = [], ix = []
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = (i / A - .5) * TAU, l = (j / B - .5) * Math.PI; p.push(Math.sin(a) * Math.cos(l), Math.sin(l), -Math.cos(a) * Math.cos(l)); u.push(i / A, j / B) }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const q = j * (A + 1) + i; ix.push(q, q + 1, q + A + 2, q, q + A + 2, q + A + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix)
    const n = new THREE.DataTexture(new Uint8Array([20, 20, 20, 255]), 1, 1); n.needsUpdate = true
    this.ue = { uFoto: { value: n }, uMasc: { value: n }, uHondo: { value: n }, uForma: { value: 0 }, uN: { value: 1 }, uTonoBase: { value: 0 }, uVoz: { value: 0 }, uVozI: { value: -1 }, uPx: { value: 1 } }
    this.esfera = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: S.esferaV, fragmentShader: S.esferaF, side: THREE.DoubleSide, uniforms: { ...this.g, ...this.ue } })); this.esfera.frustumCulled = false; this.esfera.renderOrder = -2; this.laminas = []; this.lugar.add(this.esfera)
  }
  #motas() {
    const N = 2600, p = new Float32Array(N * 3), s = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) { const z = Math.random() * 1.7 - .8, a = Math.random() * TAU, q = Math.sqrt(1 - z * z); p.set([q * Math.cos(a), z, q * Math.sin(a)], i * 3); s.set([Math.random(), Math.random(), Math.random()], i * 3) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('semilla', new THREE.BufferAttribute(s, 3))
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: S.motasV, fragmentShader: S.motasF, uniforms: { ...this.g, ...this.ue }, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }))
    m.frustumCulled = false; this.lugar.add(m); this.motas = m
  }
  #camino() {
    const u = { ...this.g }
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(340, 340, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: S.caminoV, fragmentShader: S.caminoF, uniforms: u })); this.camino.add(piso)
    const cielo = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({ vertexShader: S.caminoV, fragmentShader: S.cieloF, uniforms: u, side: THREE.BackSide, depthWrite: false })); cielo.renderOrder = -1; this.camino.add(cielo)
    const L = 130, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), W = new THREE.Vector3()
    const serie = (geo, calor, n, f) => { const m = this.figura(calor, 0, { defines: { CORRE: '' }, lejos: 1 }); const o = new THREE.InstancedMesh(geo, m, n); for (let i = 0; i < n; i++) { const a = f(i); M.compose(V.set(...a.p), Q.setFromEuler(E.set(...(a.r || [0, 0, 0]))), W.set(...(a.s || [1, 1, 1]))); o.setMatrixAt(i, M) } o.frustumCulled = false; this.camino.add(o); return o }
    this.serie = serie
    const R = Math.random, hoja = new THREE.BufferGeometry(); hoja.setAttribute('position', new THREE.Float32BufferAttribute([-.035, 0, 0, .035, 0, 0, .14, .62, .05], 3)); hoja.computeVertexNormals()
    this.campo = [serie(hoja, 'gris', 5200, () => { const s = R() < .5 ? -1 : 1; return { p: [s * (2.3 + R() ** 1.8 * 17), 0, R() * L], r: [0, R() * 6.3, (R() - .5) * .5], s: [1, .5 + R(), 1] } }),
      serie(new THREE.CylinderGeometry(.05, .065, 1.25, 6).translate(0, .62, 0), 'blanco', 52, i => ({ p: [i % 2 ? 4.2 : -4.2, 0, (i >> 1) * 5], r: [0, 0, (R() - .5) * .12] })),
      ...[.45, .78, 1.1].map(h => serie(new THREE.BoxGeometry(.012, .012, 5.02).translate(0, h, 2.5), 'gris', 52, i => ({ p: [i % 2 ? 4.2 : -4.2, 0, (i >> 1) * 5] })))]
    this.via = [serie(hoja, 'gris', 2600, () => { const s = R() < .5 ? -1 : 1; return { p: [2.1 + s * (6.8 + R() ** 1.6 * 16), 0, R() * L], r: [0, R() * 6.3, 0], s: [1.2, .4 + R() * .7, 1] } }),
      serie(new THREE.CylinderGeometry(.09, .13, 7.5, 7).translate(0, 3.75, 0), 'blanco', 5, i => ({ p: [-7.4, 0, i * 26] })), serie(new THREE.BoxGeometry(2.1, .1, .1).translate(0, 6.9, 0), 'blanco', 5, i => ({ p: [-7.4, 0, i * 26] })),
      ...[-.9, 0, .9].map(x => serie(new THREE.BoxGeometry(.02, .02, 26).translate(x, 6.75, 13), 'gris', 5, i => ({ p: [-7.4, 0, i * 26] }))),
      serie(new THREE.BoxGeometry(.09, .75, .05).translate(0, .37, 0), 'blanco', 26, i => ({ p: [i % 2 ? 9 : -4.9, 0, (i >> 1) * 10] }))]
  }
  #cinta() {
    const m = (f, u) => new THREE.ShaderMaterial({ vertexShader: S.plano, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending }), n = () => ({ value: null }), v = () => ({ value: new THREE.Vector2() })
    this.corte = v(); this.mEst = m(S.estelaF, { uA: n(), uB: n(), uK: { value: 0 } }); this.mBor = m(S.borronF, { uA: n(), uD: v(), uUmbral: { value: 0 }, uCorte: this.corte })
    this.mCin = m(S.cintaF, { ...this.g, uA: n(), uH1: n(), uH2: n(), uNieve: { value: 0 }, uBlanco: { value: 0 }, uBarrido: { value: 0 }, uVin: { value: 1 }, uRes: v(), uCorte: this.corte, uReg: { value: new THREE.Vector3(1, 1, 1) }, uRegK: { value: 0 }, uClima: { value: new THREE.Vector4() }, uCl2: { value: new THREE.Vector2() }, uAgua: { value: 0 } }); this.m360 = m(S.cubo360F, { uCubo: n(), uGiro: { value: 0 } })
    this.mCrt = m(S.crtF, { uA: n(), uH: n(), uCurva: { value: new THREE.Vector2(.022, .032) }, uT: this.g.uT }); this.crt = true
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
    this.tri = new THREE.Mesh(g, this.mCin); this.tri.frustumCulled = false; this.esTri = new THREE.Scene(); this.esTri.add(this.tri); this.camTri = new THREE.Camera()
  }
  medir() {
    const w = innerWidth, h = innerHeight, f = this.salida === '360' ? 1.4 : 1, k = Math.min(devicePixelRatio, 900 * f / h, 1700 * f / w)
    const W = this.W = Math.max(2, Math.round(w * k)), H = this.H = Math.max(2, Math.round(h * k)); this.r.setSize(W, H, false)
    for (const x of this.rts || []) x.dispose()
    const rt = (w, h, d) => new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: THREE.HalfFloatType, depthBuffer: !!d, samples: d ? 4 : 0 })
    this.rts = [this.rA = rt(W, H, true), this.rB = rt(W, H), this.rC = rt(W, H), this.rD = rt(W, H), this.h1 = rt(W / 4, H / 4), this.h2 = rt(W / 4, H / 4), this.h3 = rt(W / 12, H / 12), this.h4 = rt(W / 12, H / 12)]
    if (this.salida === '360' && !this.cubo) { this.rCubo = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType }); this.cubo = new THREE.CubeCamera(.05, 400, this.rCubo) }
    this.mCin.uniforms.uRes.value.set(W, H); this.mCin.uniforms.uVin.value = this.salida === 'pantalla' ? 1 : 0; this.ue.uPx.value = H / 700 * 9
  }
  // ---------- la foto se vuelve lugar ----------
  async #imagen(url) {
    this.fotos ||= new Map(); if (this.fotos.has(url)) return this.fotos.get(url)
    const im = new Image(); im.src = url; await im.decode(); const k = Math.min(1, 2600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height)
    const d = x.getImageData(0, 0, c.width, c.height), a = d.data, H = new Uint32Array(256); let n = 0
    for (let i = 0; i < a.length; i += 64) { H[(a[i] * 77 + a[i + 1] * 151 + a[i + 2] * 28) >> 8]++; n++ }
    let lo = 0, hi = 255, s = 0; while (lo < 120 && (s += H[lo]) < n * .015) lo++; s = 0; while (hi > 135 && (s += H[hi]) < n * .02) hi--
    const T = Uint8ClampedArray.from({ length: 256 }, (_, v) => (v - lo) * 255 / (hi - lo)); for (let i = 0; i < a.length; i += 4) { a[i] = T[a[i]]; a[i + 1] = T[a[i + 1]]; a[i + 2] = T[a[i + 2]] }
    x.putImageData(d, 0, 0); if (this.fotos.size > 14) this.fotos.delete(this.fotos.keys().next().value); this.fotos.set(url, c); return c
  }
  // Tamaño de la foto en el muro según su forma: vertical, cuadrada, horizontal o panorámica. Cada una ocupa el alto que le corresponde y conserva su proporción real. Una 360 con proporción 2:1 cubre todo el muro; una que no es 2:1 se trata como foto normal.
  #encuadre(asp, es360, z) {
    if (es360 && Math.abs(asp - 2) < .08) return { ah: 360, av: 180 }
    let ah, av
    if (asp < .8) { av = 106; ah = av * asp } else if (asp < 1.25) { av = 96; ah = av * asp } else if (asp < 2.6) { ah = Math.min(asp * 80, 300); av = ah / asp } else { ah = Math.min(asp * 62, 340); av = ah / asp }
    if (av > 112) { av = 112; ah = av * asp }
    if (ah > z) { av *= z / ah; ah = z }
    return { ah, av }
  }
  async ponerSitio(sitio, indice = 0) {
    this.vid = null
    const turno = this.turno = (this.turno || 0) + 1
    const ims = await Promise.all(sitio.recuerdos.map(r => this.#imagen(r.foto).catch(() => null))); if (turno !== this.turno) return
    const max = Math.min(this.r.capabilities.maxTextureSize, matchMedia('(pointer:coarse)').matches ? 2048 : 4096), W = max, H = W / 2, n = ims.length
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); this.#paisaje(x, W, H, sitio.recuerdos.find(r => r.region)?.region); const zonas = []
    ims.forEach((im, i) => {
      if (!im) return; const asp = im.width / im.height, z = 360 / n; let ah, av
      ({ ah, av } = this.#encuadre(asp, sitio.recuerdos[i].es360, z))
      const zw = Math.round(W / n), pw = ah / 360 * W, ph = av / 180 * H, cy = sitio.recuerdos[i].es360 ? H / 2 : H * .485, y0 = cy - ph / 2
      const t = document.createElement('canvas'); t.width = zw; t.height = Math.ceil(ph); const q = t.getContext('2d'); const mini = document.createElement('canvas'); mini.width = 200; mini.height = 200 / asp; mini.getContext('2d').drawImage(im, 0, 0, mini.width, mini.height); q.imageSmoothingQuality = 'high'
      const K = Math.ceil(zw / pw / 2 + .5)
      for (let k = -K; k <= K; k++) { q.save(); q.translate(zw / 2 + k * pw, 0); if (k % 2) q.scale(-1, 1); q.drawImage(k ? mini : im, -pw / 2 - .5, 0, pw + 1, ph); q.restore() }
      for (const dx of [-W, 0, W]) {
        const X = Math.round((.5 + i / n) * W - zw / 2) + dx; if (X > W || X + zw < 0) continue
        if (y0 > 0) { x.drawImage(t, 0, 0, zw, Math.max(2, ph * .02), X, 0, zw, y0 + 1); x.drawImage(t, 0, Math.floor(ph * .97), zw, Math.max(2, ph * .025), X, y0 + ph - 1, zw, H - y0 - ph + 1) }
        x.drawImage(t, X, y0)
      }
      zonas[i] = { u: .5 + i / n, au: ah / 720, v: 1 - cy / H, av: av / 360, todo: sitio.recuerdos[i].es360 }
    })
    const mw = 512, mh = 256, m = new Uint8Array(mw * mh * 4), sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v) }
    for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) { let v = 0; for (const z of zonas) if (z && z.todo) { let d = Math.abs((i + .5) / mw - z.u); d = Math.min(d, 1 - d); const e = Math.abs((j + .5) / mh - z.v); v = Math.max(v, z.todo ? 1 : sm(z.au, z.au - .022, d) * sm(z.av, z.av - .035, e)) } m.set([v * 255, 0, 0, 255], (j * mw + i) * 4) }
    const tx = new THREE.CanvasTexture(c); tx.wrapS = THREE.RepeatWrapping; tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.anisotropy = 4
    const tm = new THREE.DataTexture(m, mw, mh); tm.wrapS = THREE.RepeatWrapping; tm.magFilter = tm.minFilter = THREE.LinearFilter; tm.needsUpdate = true
    const hd = document.createElement('canvas'); hd.width = 48; hd.height = 24; const hx = hd.getContext('2d'); hx.filter = 'none'; hx.drawImage(c, 0, 0, 48, 24); const th = new THREE.CanvasTexture(hd); th.wrapS = THREE.RepeatWrapping; th.generateMipmaps = false; th.minFilter = THREE.LinearFilter
    for (const k of ['uFoto', 'uMasc', 'uHondo']) this.ue[k].value.dispose()
    this.ue.uFoto.value = tx; this.ue.uMasc.value = tm; this.ue.uHondo.value = th; this.ue.uN.value = n; this.ue.uTonoBase.value = sitio.tono || 0; this.ue.uForma.value = 0; this.ue.uVoz.value = 0; this.ue.uVozI.value = -1; this.activo = -1
    this.sitio = sitio; this.indice = indice; this.ims = ims; this.cerca = false; this.mFov = 74; this.#ponerEntorno(); this.#ponerLaminas(); this.#ponerTelefonos(n); this.giro = null; this.yaw = this.centro(indice); this.pitch = 0; this.vYaw = 0; this.mPaso.set(0, 0, 0)
  }
  // Pinta cielo, suelo y siluetas de la región en la textura de la foto. Quedan detrás de las fotos: solo se ven donde no hay foto.
  #paisaje(x, W, H, region) {
    const p = REGIONES[region]?.paisaje; if (!p) { x.fillStyle = '#111'; x.fillRect(0, 0, W, H); return }
    const hor = H * .5, cielo = x.createLinearGradient(0, 0, 0, hor); cielo.addColorStop(0, p.cielo[0]); cielo.addColorStop(1, p.cielo[1])
    x.fillStyle = cielo; x.fillRect(0, 0, W, hor); x.fillStyle = p.suelo; x.fillRect(0, hor, W, H - hor)
    if (!p.siluetas) return
    const R = Math.random, dibuja = (n, f) => { for (let i = 0; i < n; i++) { const cx = R() * W, b = hor + R() * H * .04, s = .6 + R() * .8; for (const dx of [-W, 0, W]) f(cx + dx, b, s) } }
    x.fillStyle = p.color; x.strokeStyle = p.color
    const forma = {
      cactus: (cx, b, s) => { const h = H * .16 * s, w = H * .025 * s; x.fillRect(cx - w / 2, b - h, w, h); x.fillRect(cx + w / 2, b - h * .55, w * .9, h * .3); x.fillRect(cx + w * .95, b - h * .55 - h * .25, w * .8, h * .25); x.fillRect(cx - w / 2 - w * .9, b - h * .42, w * .9, h * .25); x.fillRect(cx - w / 2 - w * .9, b - h * .42 - h * .22, w * .8, h * .22) },
      palmeras: (cx, b, s) => { const h = H * .3 * s, w = H * .012 * s; x.fillRect(cx - w / 2, b - h, w, h); for (const a of [-1.2, -.6, 0, .6, 1.2]) { x.beginPath(); x.ellipse(cx + Math.sin(a) * H * .05 * s, b - h + Math.cos(a) * H * .01, H * .07 * s, H * .014 * s, a, 0, TAU); x.fill() } },
      alamos: (cx, b, s) => { const h = H * .34 * s; x.fillRect(cx - H * .004 * s, b - h * .3, H * .008 * s, h * .3); x.beginPath(); x.ellipse(cx, b - h * .6, H * .03 * s, h * .4, 0, 0, TAU); x.fill() },
      edificios: (cx, b, s) => { const h = H * .2 * s * (.5 + R()), w = H * .07 * s; x.fillRect(cx - w / 2, b - h, w, h) },
      arbustos: (cx, b, s) => { for (const k of [-1, 0, 1]) { x.beginPath(); x.arc(cx + k * H * .02 * s, b - H * .02 * s, H * .028 * s, 0, TAU); x.fill() } },
      dunas: (cx, b, s) => { x.beginPath(); x.ellipse(cx, b, H * .14 * s, H * .035 * s, 0, Math.PI, TAU); x.fill() },
      rocas: (cx, b, s) => { x.beginPath(); x.ellipse(cx, b - H * .012 * s, H * .035 * s, H * .022 * s, R(), 0, TAU); x.fill() },
    }[p.siluetas]
    if (forma) dibuja(p.siluetas === 'edificios' ? 26 : p.siluetas === 'arbustos' ? 70 : 22, forma)
  }
  // Clima de la foto actual (null = despejado y sin efectos, como en la proyección).
  clima(c) { const u = this.mCin.uniforms; u.uClima.value.set(c?.nubes || 0, c?.lluvia || 0, c?.niebla || 0, c?.viento || 0); u.uCl2.value.set(c?.noche || 0, c?.sol || 0) }
  // Aplica la región: tinte suave de toda la escena. Sin región, la escena queda como estaba.
  ambientar(region) {
    const r = REGIONES[region], u = this.mCin.uniforms
    u.uReg.value.set(...(r ? r.tinte : [1, 1, 1])); u.uRegK.value = r ? r.fuerza * .6 : 0
  }
  // La regla del color: rojo si alguien ya contó este recuerdo; gris si sigue en silencio
  #voz(i) { return this.sitio?.recuerdos[i]?.relatos.length ? 1 : 0 }
  #epoca(i) { const r = this.sitio?.recuerdos[i]; return !r || r.sinFecha ? 3 : epocaDe(+r.fecha.slice(0, 4)) }
  // [qué flota, matiz, luz, bruma]: lo decide la región; sin región, la época de la habitación
  #atmosfera(i) { const region = this.sitio?.recuerdos[i]?.region; return AMBIENTE_SALA[region] || AMBIENTE_CASA[this.#epoca(i)] }
  // El lugar que rodea la foto: panorama de la región y algo que flota en el aire. Las fotos 360 son su propio entorno.
  #ponerEntorno() {
    const es360 = this.sitio.recuerdos.some(r => r.es360), rec = this.sitio.recuerdos[this.indice || 0] || this.sitio.recuerdos[0], region = rec.region || 'hogar', epoca = this.#epoca(this.indice || 0)
    if (!this.entorno) {
      const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: true, uniforms: { uImg: { value: null }, uF: this.ue.uForma, uVoz: this.ue.uVoz, uT: this.g.uT, uRojo: { value: 0 }, uTinte: { value: new THREE.Vector3(1, 1, 1) }, uExpo: { value: 0 }, uBruma: { value: 0 }, uCon: { value: 1.45 }, uPen: { value: 0 }, uRes: this.mCin.uniforms.uRes },
        vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'uniform sampler2D uImg; uniform float uF,uVoz,uT; uniform float uRojo,uExpo,uBruma,uCon,uPen; uniform vec2 uRes; uniform vec3 uTinte; varying vec3 p; ' + S.comun + ' void main(){ vec3 d=normalize(p); vec2 u=vec2(atan(d.x,-d.z)/6.2831853+.5, .5+asin(clamp(d.y,-1.,1.))/3.1415927); vec3 c=texture2D(uImg,u).rgb; float l=clamp((brillo(c)-.46)*uCon+.44+uExpo,0.,1.); float bruma=uBruma*exp(-pow(d.y*5.,2.))*(.75+.5*ruido(vec2(u.x*26.+uT*.06,u.y*40.))); l=mix(l,.62,bruma); l*=1.-uPen*smoothstep(.3,1.15,length(vec2(d.x,d.y*1.6))+.02*sin(uT*9.)+.02*sin(uT*23.)); float corte=.72; float fx=gl_FragCoord.x/uRes.x; float tn=mix(step(corte,fx),step(fx,corte),uRojo); l*=1.-.7*(1.-smoothstep(.0,.004,abs(fx-corte))); l*=1.-.3*smoothstep(.55,.85,ruido(u*vec2(90.,60.)))*ruido(u*vec2(400.,260.)); l*=1.-.22*step(.93,ruido(vec2(u.x*900.,u.y*5.))); vec3 o=tono(l,tn)*mix(uTinte,vec3(1.),tn); o=mix(o,c,uVoz*.85); o*=.93+.02*sin(uT*7.3)+.015*sin(uT*2.1); o*=(.25+.75*uF)*(1.-.25*uVoz); gl_FragColor=vec4(o,tn*(1.-uVoz)); }' })
      this.entorno = new THREE.Mesh(new THREE.SphereGeometry(8, 96, 64), mat); this.entorno.renderOrder = -2; this.entorno.frustumCulled = false; this.lugar.add(this.entorno)
      const N = 420, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const a = Math.random() * TAU, r = 5.6 + Math.random() * 2; p.set([Math.sin(a) * r, -1.5 + Math.random() * 6, -Math.cos(a) * r], i * 3) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3))
      const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 15); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32)
      this.aire = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: .06, transparent: true, opacity: .6, depthWrite: false, blending: THREE.AdditiveBlending })); this.aire.frustumCulled = false; this.lugar.add(this.aire); this.paisajes3 = new Map()
    }
    this.entorno.visible = !es360; this.aire.visible = !es360; this.esfera.visible = es360
    if (es360) return
    const clave = [region, epoca, rec.evento || '', rec.id].join('|')
    let tx = this.paisajes3.get(clave)
    if (!tx) { tx = new THREE.CanvasTexture(pintarPaisaje(region, matchMedia('(pointer:coarse)').matches ? 2048 : 4096, { epoca, evento: rec.evento, semilla: rec.id })); tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter; tx.wrapS = THREE.RepeatWrapping
      if (this.paisajes3.size > 2) { const [k, v] = this.paisajes3.entries().next().value; v.dispose(); this.paisajes3.delete(k) } this.paisajes3.set(clave, tx) }
    const [flota, tinte, expo, bruma, contraste, penumbra] = this.#atmosfera(this.indice || 0), u = this.entorno.material.uniforms
    u.uImg.value = tx; u.uTinte.value.set(...tinte); u.uExpo.value = expo; u.uBruma.value = bruma; u.uCon.value = contraste; u.uPen.value = penumbra
    // lo que flota: polvo que sube, nieve y lluvia que caen, viento de costado, luciérnagas u hojas
    const fiesta = /cumple|fiesta/i.test(rec.evento || ''); this.flota = fiesta ? 'hojas' : flota
    const m = this.aire.material; m.size = { polvo: .05, viento: .05, nieve: .09, lluvia: .07, luciernagas: .13, hojas: .12 }[this.flota]; m.opacity = this.flota === 'lluvia' ? .45 : .7; m.color.set(0xf4f2f6)
    this.aire.scale.set(1, 1, 1); this.aire.rotation.set(0, 0, 0); this.aire.position.set(0, 0, 0)
  }
  #moverAire(dt) {
    const a = this.aire.geometry.attributes.position, t = this.t, k = this.flota
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i), y = a.getY(i), z = a.getZ(i)
      if (k === 'nieve') { y -= dt * (.35 + (i % 5) * .06); x += Math.sin(t + i) * dt * .15 }
      else if (k === 'lluvia') y -= dt * (5 + (i % 4))
      else if (k === 'hojas') { y -= dt * (.45 + (i % 3) * .15); x += Math.sin(t * 2 + i) * dt * .5 }
      else if (k === 'luciernagas') { x += Math.sin(t * .9 + i * 3) * dt * .35; y += Math.cos(t * 1.1 + i * 7) * dt * .3 }
      else if (k === 'viento') { const an = dt * (.22 + (i % 5) * .03), c = Math.cos(an), s = Math.sin(an); [x, z] = [x * c - z * s, x * s + z * c] }
      else y += dt * (.04 + (i % 4) * .02)
      if (y < -1.5) y += 6; if (y > 4.5) y -= 6; a.setXYZ(i, x, y, z)
    }
    a.needsUpdate = true; if (k === 'luciernagas') this.aire.material.opacity = .45 + Math.sin(t * 3) * .3
  }
  // Ángulo vertical y horizontal de lo que se ve, según la ventana
  #vista() {
    const w = innerWidth, h = innerHeight, plana = this.salida === 'pantalla', asp = plana ? w / h : 16 / 9
    const fov = plana && w < h ? 86 : 74, t = Math.tan(degToRad(Math.min(fov, 92)) / 2)
    return { asp, t }
  }
  // Cada foto es una copia plana frente a quien mira: entera, sin deformar y tan grande como permita la ventana
  #ponerLaminas() {
    for (const m of this.laminas) { this.lugar.remove(m); for (const h of m.children) { h.geometry.dispose(); h.material.dispose() } m.geometry.dispose(); m.material.uniforms.uImg.value.dispose(); m.material.dispose() }
    this.laminas = []; if (!this.sitio) return
    const n = this.ims.length, D = 5, { asp, t } = this.#vista()
    // casi toda la vista, con un margen para que respire el lugar
    const alto = 2 * D * t * .86, ancho = 2 * D * t * asp * .86, hueco = n > 1 ? 2 * D * Math.tan(Math.min(Math.PI / n, 1.2)) * .97 : Infinity
    this.ims.forEach((im, i) => {
      if (!im || this.sitio.recuerdos[i].es360 && Math.abs(im.width / im.height - 2) < .08) return
      const a = im.width / im.height
      const w = Math.min(ancho, hueco, alto * a), h = w / a
      const tx = new THREE.CanvasTexture(im); tx.anisotropy = 8
      const u = this.ue, mat = new THREE.ShaderMaterial({ vertexShader: S.laminaV, fragmentShader: S.laminaF, depthFunc: THREE.AlwaysDepth, side: THREE.DoubleSide, uniforms: { uImg: { value: tx }, uColor: { value: 0 }, uRojo: { value: this.#voz(i) }, uEpoca: { value: this.#epoca(i) }, uTinte: { value: new THREE.Vector3(...this.#atmosfera(i)[1]) }, uI: { value: i }, uAsp: { value: a }, uT: this.g.uT, uForma: u.uForma, uN: u.uN, uTonoBase: u.uTonoBase, uVoz: u.uVoz, uVozI: u.uVozI } })
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat), c = this.centro(i)
      m.position.set(Math.sin(c) * D, 0, -Math.cos(c) * D); m.rotation.y = -c; m.renderOrder = -1; m.frustumCulled = false
      m.userData = { i, foto: tx }; this.lugar.add(m); this.laminas.push(m)
      // sombra detrás de la copia, para que tenga peso
      const sombra = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.22, h * 1.25), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthFunc: THREE.AlwaysDepth, uniforms: { uF: this.ue.uForma }, vertexShader: S.laminaV, fragmentShader: 'uniform float uF; varying vec2 vUv; void main(){ vec2 p=(vUv-.5)*vec2(1.22,1.25); if(max(abs(p.x),abs(p.y-.025))<.499) discard; float d=length(max(abs(p)-.49,0.)); gl_FragColor=vec4(0.,0.,0.,.65*uF*(1.-smoothstep(0.,.11,d))); }' }))
      sombra.position.set(0, -h * .025, -.04); sombra.renderOrder = -1.5; sombra.frustumCulled = false; m.add(sombra)
    })
    if (this.vid) this.video(this.vid.i, this.vid.el)
    this.motas.visible = !this.laminas.length  // el polvo no cae sobre las caras
  }
  // El teléfono va a un costado de la foto para no taparla
  #desvio(n) { const { asp, t } = this.#vista(); return Math.min(Math.atan(t * asp) * .8, .8, n > 1 ? Math.PI / n * .8 : 9) }
  // Acercarse a un punto de la foto, y volver a verla entera
  acercar(x, y) {
    if (this.viaje || this.portada) return false
    const r = this.#rayo(x, y)
    const p = r.intersectObjects(this.laminas)[0]?.point; if (!p) return false
    this.cerca = true; this.mFov = 30; this.mirar(Math.atan2(p.x, -p.z), Math.atan2(p.y - this.cam.position.y, Math.hypot(p.x, p.z))); return true
  }
  alejar() { this.cerca = false; this.mFov = 74; this.mirar(this.centro(this.frente().i), 0) }
  // Paisaje de cada región a los costados del camino; corre con el viaje. Lejos de la ruta para no tapar el vehículo.
  #paisajes() {
    const R = Math.random, ent = (a, b) => a + R() * (b - a)
    const pz = (g, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); n.scale(sx, sy, sz); n.rotateX(rx); n.rotateY(ry); n.rotateZ(rz); n.translate(x, y, z); return n }
    const cil = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 7), bola = () => new THREE.SphereGeometry(1, 8, 6)
    const formas = {
      cactus: ['negro', 44, () => [pz(cil(.2, .24, 4), 0, 2), pz(cil(.11, .12, 1.3), .5, 2, 0, 1, 1, 1, 0, 0, 1.1), pz(cil(.11, .11, 1.1), .95, 2.7), pz(cil(.11, .12, 1.1), -.45, 1.6, 0, 1, 1, 1, 0, 0, -1.1), pz(cil(.1, .1, .9), -.85, 2.2)]],
      palmeras: ['negro', 36, () => [pz(cil(.14, .22, 7), 0, 3.5), ...Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return pz(new THREE.ConeGeometry(.3, 3, 4), Math.sin(a) * 1.3, 6.8, Math.cos(a) * 1.3, 1, 1, .25, Math.PI / 2 + .35, a) })]],
      alamos: ['negro', 46, () => [pz(cil(.14, .2, 3), 0, 1.5), pz(bola(), 0, 6.2, 0, 1.1, 4.4, 1.1)]],
      arbustos: ['negro', 130, () => [pz(bola(), 0, .6, 0, 1.1, .8, 1.1), pz(bola(), .9, .45, .3, .8, .6, .8), pz(bola(), -.8, .4, -.2, .7, .55, .7)]],
      rocas: ['negro', 60, () => [pz(new THREE.IcosahedronGeometry(1, 0), 0, .5, 0, 1.8, 1.1, 1.4, .4, .7)]],
      dunas: ['gris', 30, () => [pz(bola(), 0, -.3, 0, 7, 1.6, 5)]],
      edificios: ['gris', 56, () => [pz(new THREE.BoxGeometry(1, 1, 1), 0, .5)]],
    }
    this.paisajes = {}
    for (const [k, [calor, n, forma]] of Object.entries(formas)) {
      const o = this.serie(mergeGeometries(forma()), calor, n, i => { const e = ent(.7, 1.4); return { p: [(i % 2 ? 1 : -1) * ent(10.5, 27), 0, R() * 130], r: [0, R() * 6.3, 0], s: k === 'edificios' ? [ent(3, 6), ent(5, 18), ent(3, 6)] : [e, e, e] } })
      o.visible = false; this.paisajes[k] = o
    }
  }
  paisaje(region) { const tipo = REGIONES[region]?.paisaje.siluetas; for (const [k, o] of Object.entries(this.paisajes)) o.visible = k === tipo }
  entrar() { this.entrada = this.fx < .5 ? 0 : 1; this.egreso = null }
  salir() { return new Promise(fin => { if (this.fx < .5) return fin(); this.egreso = { t: 0, fin } ; setTimeout(fin, 1600) }) }
  // Un video ocupa el lugar de su foto dentro de la sala (null lo quita)
  video(i, el) {
    for (const m of this.laminas) { const u = m.material.uniforms; if (u.uImg.value !== m.userData.foto) { u.uImg.value.dispose(); u.uImg.value = m.userData.foto; u.uColor.value = 0 } }
    this.vid = el ? { i, el } : null; const m = el && this.laminas.find(l => l.userData.i === i); if (!m) return
    m.material.uniforms.uImg.value = new THREE.VideoTexture(el); m.material.uniforms.uColor.value = 1
  }
  centro(i) { return i / (this.sitio?.recuerdos.length || 1) * TAU }
  #ponerTelefonos(n) {
    for (const t of this.telefonos) { this.lugar.remove(t.o, t.tubo, t.cable, t.apoyo); t.cable.geometry.dispose() }
    const tipo = REGIONES[this.sitio.recuerdos.find(r => r.region)?.region]?.apoyo || 'poste'
    this.telefonos = this.sitio.recuerdos.map((r, i) => {
      const o = this.mod.telefono.clone(true), a = this.centro(i) + this.#desvio(n), d = 2.25, tono = this.#voz(i), mats = {}
      o.traverse(x => { if (x.isMesh) { const k = x.material.userData.n || x.material.name || 'negro'; x.material = mats[k] ||= Object.assign(this.figura(k, tono), { userData: { n: k } }) } })
      o.scale.setScalar(2.1); o.position.set(Math.sin(a) * d, -1.06, -Math.cos(a) * d); o.lookAt(0, -1.06, 0); o.rotateY(Math.PI)
      if (tipo === 'poste') o.add(new THREE.Mesh(new THREE.CylinderGeometry(.006, .012, .3, 10).translate(0, -.15, 0), mats.gris)); const plato = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, .008, 40).translate(0, -.005, 0), mats.blanco); o.add(plato)
      this.lugar.add(o); o.updateMatrixWorld(true); const apoyo = this.#apoyo(tipo, o.position.x, o.position.y, o.position.z, o.rotation.y)
      const tubo = o.getObjectByName('tel_tubo'), casa = tubo.matrixWorld.clone(); this.lugar.attach(tubo)
      const caja = new THREE.Mesh(new THREE.BoxGeometry(.34, .32, .34).translate(0, .1, 0), new THREE.MeshBasicMaterial()); caja.visible = false; caja.userData.i = i; o.add(caja)
      const cable = new THREE.Mesh(new THREE.BufferGeometry(), mats.negro); cable.frustumCulled = false; this.lugar.add(cable)
      const t = { i, o, tubo, casa, cable, caja, apoyo, mats, disco: o.getObjectByName('tel_disco'), giro: 0, mGiro: 0, luz: 0, suena: 0, arriba: 0 }; this.#cable(t); return t
    })
  }
  // Lo que sostiene el teléfono: desde el suelo (0,63 más abajo que su base) hasta la base del aparato.
  #apoyo(tipo, x, base, z, ry) {
    const g = new THREE.Group(), suelo = base - .63, alt = base - suelo
    const pieza = (geo, px, py, pz) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: textura(tipo) })); m.position.set(px, py, pz); g.add(m) }
    if (tipo === 'poste') pieza(new THREE.CylinderGeometry(.035, .045, alt, 10), 0, suelo + alt / 2, 0)
    else if (tipo === 'mesa') { pieza(new THREE.BoxGeometry(.9, .05, .6), 0, base - .035, 0); for (const [px, pz] of [[-.4, -.25], [.4, -.25], [-.4, .25], [.4, .25]]) pieza(new THREE.BoxGeometry(.05, alt - .05, .05), px, suelo + (alt - .05) / 2, pz) }
    else if (tipo === 'banco') { pieza(new THREE.BoxGeometry(.7, .06, .3), 0, base - .03, 0); for (const px of [-.3, .3]) pieza(new THREE.BoxGeometry(.06, alt - .06, .26), px, suelo + (alt - .06) / 2, 0) }
    else if (tipo === 'caja') pieza(new THREE.BoxGeometry(.6, alt, .6), 0, suelo + alt / 2, 0)
    else if (tipo === 'tronco') pieza(new THREE.CylinderGeometry(.24, .28, alt, 14), 0, suelo + alt / 2, 0)
    g.position.set(x, 0, z); g.rotation.y = ry; this.lugar.add(g); return g
  }
  #cable(t) {
    const a = t.o.localToWorld(new THREE.Vector3(-.115, .02, .05)), b = t.tubo.localToWorld(new THREE.Vector3(-.113, -.03, 0)), N = 150, pts = [], L = a.distanceTo(b), cae = .16 + .12 * L, v = new THREE.Vector3()
    const tg = b.clone().sub(a).normalize(), l1 = new THREE.Vector3(0, 0, 1).cross(tg).normalize(), l2 = tg.clone().cross(l1)
    for (let i = 0; i <= N; i++) { const k = i / N, q = k * TAU * 17, r = .017 * Math.min(1, k * 12, (1 - k) * 12); v.lerpVectors(a, b, k); v.y -= cae * 4 * k * (1 - k) * .6; pts.push(v.clone().addScaledVector(l1, Math.cos(q) * r).addScaledVector(l2, Math.sin(q) * r)) }
    t.cable.geometry.dispose(); t.cable.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 420, .0052, 5)
  }
  descolgar(i) { this.activo = i; this.ue.uVozI.value = i; this.mirar(this.centro(i), 0); this.golpe(.35, .3) }
  colgar() { this.activo = -1 }
  marcar(k) { const t = this.telefonos[this.activo]; if (t) t.mGiro = -(1.2 + k * .5) }
  sonar(i, s = 1.1) { const t = this.telefonos[i]; if (t) t.suena = s }
  mirar(y, p = null) { this.mYaw = this.yaw + corto(y - this.yaw); if (p !== null) this.mPitch = p }
  golpe(nieve = .8, barrido = .5) { this.nieve = Math.max(this.nieve, nieve * (this.fx < .5 ? .35 : 1)); this.barrido = Math.max(this.barrido, barrido * (this.fx < .5 ? .2 : 1)) }
  girar(dx, dy) { this.mYaw = null; this.mPitch = null; const k = degToRad(this.fov) / innerHeight; this.yaw -= dx * k; this.pitch = clamp(this.pitch + dy * k, -1.25, 1.25); const t = performance.now(), d = clamp((t - (this.tGiro || 0)) / 1000, .008, .25); this.tGiro = t; this.vYaw = clamp(lerp(this.vYaw, -dx * k / d, .5), -1.6, 1.6) }
  frente() { let m = 0, b = 9; this.telefonos.forEach((t, i) => { const d = Math.abs(corto(this.centro(i) - this.yaw)); if (d < b) { b = d; m = i } }); return { i: m, d: b } }
  // De un punto de la pantalla al punto de la escena que se ve ahí (y al revés)
  #curvar(nx, ny, inversa) {
    if (!this.crt || this.salida !== 'pantalla') return [nx, ny]
    const k = this.mCrt.uniforms.uCurva.value
    if (!inversa) return [nx * (1 + k.x * ny * ny), ny * (1 + k.y * nx * nx)]
    let x = nx, y = ny; for (let i = 0; i < 4; i++) { x = nx / (1 + k.x * y * y); y = ny / (1 + k.y * x * x) } return [x, y]
  }
  #rayo(x, y) { const r = new THREE.Raycaster(), [nx, ny] = this.#curvar(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); r.setFromCamera(new THREE.Vector2(nx, ny), this.cam); return r }
  tocar(x, y) { if (this.viaje || this.portada) return -1; const r = this.#rayo(x, y); const h = r.intersectObjects(this.telefonos.map(t => (t.caja.visible = true, t.caja)))[0]; this.telefonos.forEach(t => (t.caja.visible = false)); return h ? h.object.userData.i : -1 }
  enPantalla(i) { const t = this.telefonos[i]; if (!t) return null; const v = t.o.localToWorld(new THREE.Vector3(0, .24, 0)).project(this.cam); if (v.z > 1 || Math.abs(v.x) > 1.1) return null; const [x, y] = this.#curvar(v.x, v.y, true); return { x: (x + 1) / 2 * innerWidth, y: (1 - y) / 2 * innerHeight } }
  // ---------- viaje ----------
  viajar(vehiculo) {
    this.colgar(); const c = COCHE[vehiculo]; for (const k in this.coches) this.coches[k].visible = k === vehiculo
    const a = this.g.uAsfalto.value = vehiculo === 'gol' || vehiculo === 'kombi' || vehiculo === 'colectivo' ? 1 : 0; this.campo.forEach(o => (o.visible = !a)); this.via.forEach(o => (o.visible = !!a))
    this.golpe(vehiculo === 'nadar' ? .25 : 1, vehiculo === 'nadar' ? .2 : 1); this.yawAntes = this.yaw; this.yaw = 0; this.pitch = 0; this.mYaw = null; this.mPitch = null
    return new Promise(fin => { this.viaje = { nombre: vehiculo, c, t: 0, fin, corte: -1, auto: a } })
  }
  llegarYa() { const v = this.viaje; if (v) v.t = Math.max(v.t, v.c.dur * .9) }
  #animarCoche(v, dt) {
    const o = this.coches[v.nombre], vel = v.c.v * clamp(v.t * 1.2, .3, 1); this.g.uDist.value += vel * dt; const T = this.g.uDist.value
    if (!o) return
    o.traverse(x => {
      const n = x.name; if (n.includes('rueda')) { const R = { carreta: 1.02, sulky: .74, bici: .34, tren: .55, colectivo: .5 }[v.nombre] || .31; x.rotation.x = -T / R }
      const p = /^(caballo|buey\d)_(d|t)(i|d)(_b)?$/.exec(n); if (p) { const buey = p[1] !== 'caballo', w = T * (buey ? 2.6 : 2.0), f = (p[2] === 'd') === (p[3] === 'i') ? 0 : Math.PI, q = w + f + (p[1] === 'buey2' ? 1 : 0), A = buey ? .36 : .58; x.rotation.x = p[4] ? -Math.max(0, Math.cos(q)) * A * 1.7 * (p[2] === 'd' ? -.9 : 1) * (p[2] === 'd' ? 1 : 1) : Math.sin(q) * A }
      if (/^(caballo|buey\d)$/.test(n)) x.position.y = Math.abs(Math.sin(T * (n === 'caballo' ? 2 : 2.6))) * (n === 'caballo' ? .055 : .02)
    })
    o.position.y = v.auto ? Math.sin(T * .9) * .012 : Math.abs(Math.sin(T * 1.3)) * .02; o.rotation.z = Math.sin(T * (v.auto ? .23 : .8)) * (v.auto ? .006 : .012)
  }
  #planosViaje(v) { // cortes secos como en el vídeo: díptico, plano entero, díptico al revés, llegada
    const k = v.t / v.c.dur; if (this.salida !== 'pantalla') return [0, [['abordo', k > .4 && k < .7 ? 1 : 0]]]
    if (!this.coches[v.nombre]) return [k < .4 ? 0 : k < .7 ? 1 : 2, [['abordo', v.nombre === 'pie' && k >= .4 && k < .7 ? 1 : 0]]]
    return k < .36 ? [0, [['lado', 1], ['abordo', 0]]] : k < .52 ? [1, [['frente', 0]]] : k < .8 ? [2, [['abordo', 0], ['frente', 1]]] : [3, [['abordo', 0]]]
  }
  #camaraViaje(tipo, tono, asp) {
    const v = this.viaje, c = v.c, C = this.camV, T = this.t, k = v.t / v.c.dur; C.aspect = asp; const lejos = asp < .9 ? 1.5 : 1
    const rojo = this.tonoViaje ?? tono; this.g.uTonoForz.value = rojo; this.g.uCielo.value = rojo ? .30 : .03; this.g.uFin.value = tipo === 'abordo' ? clamp((k - .72) / .28, 0, 1) ** 2.2 : 0
    if (tipo === 'abordo') { const y = v.nombre === 'pie' ? Math.abs(Math.sin(T * 5.7)) * .05 : v.nombre === 'nadar' ? Math.sin(T * 1.4) * .16 : (this.coches[v.nombre]?.position.y || 0); C.fov = 66; C.position.set(c.abordo[0] + Math.sin(T * (v.nombre === 'nadar' ? 1.4 : .8)) * (v.nombre === 'nadar' ? .18 : .03), c.abordo[1] + y * 1.4, c.abordo[2]); this.#orientar(C, this.yaw, this.pitch - .10) }
    else if (tipo === 'lado') { C.fov = 46 - 8 * k; C.position.set(c.d * (1.3 - .35 * k) * lejos, 1.15 + .5 * k + Math.sin(T * 2.2) * .012, c.cz + 3.2 - k * 9); C.lookAt(0, 1.05, c.cz - k) }
    else { C.fov = 40; C.position.set(-2.7 * lejos + k * 1.5, .95, c.cz - c.d * 1.15 * lejos); C.lookAt(0, 1.05, c.cz) }
    for (const [n, m] of this.matsCoche) m.uniforms.uEncendido.value = tipo === 'abordo' || !/blanco|lona|gris/.test(n) ? 0 : n === 'gris' ? .25 : .62
    C.updateProjectionMatrix(); return C
  }
  #orientar(C, yaw, pitch) { const a = this.salida === 'pared' ? (this.pared - 1 - (this.paredes - 1) / 2) * degToRad(this.arco / this.paredes) : 0; C.rotation.set(this.salida === 'pared' ? 0 : pitch, -(yaw + a), 0, 'YXZ'); if (this.salida === 'pared') { C.fov = 2 * Math.atan(Math.tan(degToRad(Math.min(this.arco / this.paredes, 150)) / 2) / C.aspect) * 180 / Math.PI } }
  // ---------- cuadro ----------
  #pasar(mat, dst) { this.tri.material = mat; this.r.setRenderTarget(dst); this.r.render(this.esTri, this.camTri) }
  cuadro(dt) {
    dt = Math.min(dt, .5); const g = this.g; this.t += dt; g.uT.value = this.t % 3600; g.uFx.value = this.fx
    if (this.mYaw !== null) { this.yaw = suave(this.yaw, this.mYaw, 3.2, dt); if (Math.abs(this.yaw - this.mYaw) < .0005) this.mYaw = null } else if (!this.arrastra) { this.yaw += this.vYaw * dt; this.vYaw *= Math.exp(-4 * dt) }
    if (this.mPitch != null) this.pitch = suave(this.pitch, this.mPitch, 3.2, dt)
    this.fov = suave(this.fov, this.mFov, 6, dt); this.paso.lerp(this.mPaso, 1 - Math.exp(-4 * dt)); this.nieve = Math.max(0, this.nieve - dt * 2.4); this.barrido = this.barrido * Math.exp(-7 * dt); this.blanco = Math.max(0, this.blanco - dt * 1.9)
    this.entrada = Math.max(0, (this.entrada || 0) - dt / 3.6)
    if (this.egreso) { this.egreso.t += dt; if (this.egreso.t > 1.1) this.egreso.fin() }
    if (this.aire?.visible) this.#moverAire(dt)
    const f = this.ue.uForma; if (this.sitio && !this.viaje) f.value = Math.min(1, f.value + dt * .55)
    this.ue.uVoz.value = suave(this.ue.uVoz.value, this.activo >= 0 ? 1 : 0, 1.6, dt)
    let planos, escena, vert = false
    if (this.viaje) {
      const v = this.viaje; v.t += dt; this.#animarCoche(v, dt); const [n, p] = this.#planosViaje(v); if (n !== v.corte) { if (v.corte >= 0) this.golpe(.3, .7); v.corte = n } planos = p; escena = this.camino; this.estela = this.fx < .5 ? 0 : .5
      if (v.t >= v.c.dur) { this.viaje = null; g.uTonoForz.value = -1; g.uFin.value = 0; this.golpe(.25, .2); this.yaw = 0; v.fin(); if (this.viaje === null) { planos = [['lugar', -1]]; escena = this.lugar } }
    } else if (this.portada) { planos = [['portada', 1], ['lugar', 0]]; escena = this.lugar; this.estela = 0 } else { planos = [['lugar', -1]]; escena = this.lugar; this.estela = this.barrido > .15 ? .5 : 0 }
    if (escena === this.lugar) this.#moverTelefonos(dt)
    const r = this.r, W = this.W, H = this.H; vert = W < H && planos.length > 1; this.corte.value.set(planos.length > 1 && !vert ? 1 : 0, vert ? 1 : 0)
    if (this.salida === '360') {
      const c = this.cubo, a = planos[0]; if (a[0] === 'abordo') { this.#camaraViaje('abordo', a[1], 1); c.position.copy(this.camV.position) } else { g.uTonoForz.value = -1; c.position.set(0, 0, 0) }
      r.autoClear = true; c.update(r, escena); r.autoClear = false; this.m360.uniforms.uCubo.value = this.rCubo.texture; this.m360.uniforms.uGiro.value = this.yaw; this.#pasar(this.m360, this.rA)
    } else {
      r.setRenderTarget(this.rA); this.rA.scissorTest = false; r.clear()
      planos.forEach(([tipo, tono], i) => {
        const n = planos.length, w = vert || n < 2 ? W : W / 2, h = vert ? H / 2 : H; const x = n < 2 || vert ? 0 : i * w, y = vert ? (1 - i) * h : 0
        this.rA.viewport.set(x, y, w, h); this.rA.scissor.set(x, y, w, h); this.rA.scissorTest = n > 1; r.setRenderTarget(this.rA)
        let C; if (tipo === 'lugar' || tipo === 'portada') {
          C = this.cam; C.aspect = w / h; g.uTonoForz.value = -1; const p = tipo === 'portada'; const ent = this.entrada || 0, ega = this.egreso ? Math.min(1, this.egreso.t / 1.1) : 0, abre = ent * ent * (3 - 2 * ent) + ega * ega; C.fov = Math.min(112, (w < h ? Math.min(this.fov + 12, 92) : this.fov) + 30 * abre); C.position.copy(this.paso); C.position.y += Math.sin(this.t * .6) * .012
          this.#orientar(C, this.yaw + (p ? -.42 : this.portada ? .42 : 0) + .75 * abre * (p || this.portada ? 0 : 1), this.pitch + .09 * abre); C.updateProjectionMatrix(); C.updateMatrixWorld()
          const tb = this.ue.uTonoBase.value, nn = this.ue.uN.value; if (this.portada) { this.ue.uTonoBase.value = p ? 1 : 0; this.ue.uN.value = 1 } r.render(escena, C); this.ue.uTonoBase.value = tb; this.ue.uN.value = nn
        } else { C = this.#camaraViaje(tipo, tono, w / h); r.render(escena, C) }
      })
      this.rA.viewport.set(0, 0, W, H); this.rA.scissorTest = false
    }
    const e = this.mEst.uniforms; e.uA.value = this.rA.texture; e.uB.value = this.rC.texture; e.uK.value = this.estela; this.#pasar(this.mEst, this.rB)
    const b = this.mBor.uniforms, bo = (a, x, y, d, um = 0) => { b.uA.value = a.texture; b.uD.value.set(x, y); b.uUmbral.value = um; this.#pasar(this.mBor, d) }
    bo(this.rB, 5 / W, 0, this.h1, .66); bo(this.h1, 0, 5 / H, this.h2); bo(this.h2, 18 / W, 0, this.h3); bo(this.h3, 0, 14 / H, this.h4)
    const c = this.mCin.uniforms; c.uA.value = this.rB.texture; c.uH1.value = this.h2.texture; c.uH2.value = this.h4.texture; c.uAgua.value = this.agua = suave(this.agua || 0, this.viaje?.nombre === 'nadar' ? 1 : 0, 2.5, dt); if (this.entorno && !this.viaje && !this.portada && this.sitio) { const i = this.frente().i; this.entorno.material.uniforms.uRojo.value = this.#voz(i); for (const m of this.laminas) m.material.uniforms.uRojo.value = this.#voz(m.userData.i) } c.uNieve.value = clamp(this.nieve, 0, 1); c.uBlanco.value = this.blanco; c.uBarrido.value = this.barrido * .5
    const tubo = this.crt && this.salida === 'pantalla'; c.uVin.value = tubo ? 0 : 1; this.#pasar(this.mCin, tubo ? this.rD : null)
    if (tubo) { const k = this.mCrt.uniforms; k.uA.value = this.rD.texture; k.uH.value = this.h2.texture; this.#pasar(this.mCrt, null) }
    ;[this.rB, this.rC] = [this.rC, this.rB]
  }
  #moverTelefonos(dt) {
    const C = this.cam, estrecho = Math.min(1, C.aspect / 1.2), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Vector3(), P2 = new THREE.Vector3(), Q2 = new THREE.Quaternion()
    for (const t of this.telefonos) {
      const act = this.activo === t.i; t.suena = Math.max(0, t.suena - dt); t.luz = suave(t.luz, t.suena > 0 ? .75 : act ? .10 : 0, 7, dt); for (const k in t.mats) t.mats[k].uniforms.uEncendido.value = t.luz * (k === 'negro' ? .8 : 1)
      t.mGiro = Math.min(0, t.mGiro + dt * 2.2); t.giro = suave(t.giro, t.mGiro, 14, dt); if (t.disco) t.disco.quaternion.setFromAxisAngle(E.set(0, .728, -.685), t.giro)
      const antes = t.arriba; t.arriba = suave(t.arriba, act ? 1 : 0, act ? 3 : 4.5, dt); if (t.arriba < .002) t.arriba = 0
      if (antes === 0 && t.arriba === 0 && !t.temblo) { if (t.suena <= 0) continue }
      t.casa.decompose(P, Q, E); if (t.suena > 0) { P.y += Math.random() * .012 * this.fx; t.temblo = true } else t.temblo = false
      if (t.arriba > 0 && this.salida === 'pantalla') { P2.set(.62 * estrecho, -.10 + Math.sin(this.t * 1.3) * .012, -1.25).applyMatrix4(C.matrixWorld); Q2.copy(C.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.15, 2.2 + Math.sin(this.t * .7) * .05, 1.15))) } else { P2.copy(P); P2.y += .34; Q2.copy(Q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, .5))) }
      const k = t.arriba; t.tubo.position.lerpVectors(P, P2, k); t.tubo.position.y += Math.sin(k * Math.PI) * .12; t.tubo.quaternion.slerpQuaternions(Q, Q2, k); t.tubo.updateMatrixWorld(true); this.#cable(t)
    }
  }
}
