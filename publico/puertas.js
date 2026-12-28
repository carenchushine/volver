// Mapa de puertas: un salón bajo el agua con una puerta por sala. La nadadora bucea hasta la elegida y la abre.
import * as THREE from 'three'
import { GLTFLoader } from './lib/GLTFLoader.js'

const PI = Math.PI, mezcla = THREE.MathUtils.lerp, suave = x => x * x * (3 - 2 * x), AGUA = 0x0d1c33
const lienzoTexto = (arriba, abajo) => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 224; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'
  x.fillStyle = 'rgba(22,17,25,.86)'; x.fillRect(0, 0, 512, 224); x.strokeStyle = '#cbbfc9'; x.lineWidth = 6; x.strokeRect(6, 6, 500, 212)
  const pon = (t, y, px) => { x.font = `${px}px Cinta, monospace`; while (x.measureText(t).width > 470 && px > 26) x.font = `${px -= 4}px Cinta, monospace`; x.fillStyle = 'rgba(203,42,28,.8)'; x.fillText(t, 259, y); x.fillStyle = 'rgba(30,180,190,.7)'; x.fillText(t, 253, y); x.fillStyle = '#f1e9dc'; x.fillText(t, 256, y) }
  pon(arriba, 82, 112); pon(abajo.toUpperCase(), 170, 52)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}

export class MapaPuertas {
  constructor(lienzo, { alElegir, alNadar, alAbrir } = {}) {
    this.lienzo = lienzo; this.alElegir = alElegir; this.alNadar = alNadar; this.alAbrir = alAbrir
    const r = this.r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 1.6))
    const e = this.escena = new THREE.Scene(); e.background = new THREE.Color(AGUA); e.fog = new THREE.FogExp2(AGUA, .028)
    this.camara = new THREE.PerspectiveCamera(58, 1, .1, 200); this.mira = new THREE.Vector3(0, 1.8, -3)
    e.add(new THREE.HemisphereLight(0xbfe4ff, 0x241a30, 1.7)); const sol = new THREE.DirectionalLight(0xfff0dd, 2.2); sol.position.set(3, 12, 6); e.add(sol)
    this.#fondo(); this.puertas = []; this.grupo = new THREE.Group(); e.add(this.grupo)
    this.nadadora = new THREE.Group(); this.cuerpo = new THREE.Group(); this.nadadora.add(this.cuerpo); this.nadadora.position.set(0, 2.4, 7); this.nadadora.rotation.y = PI; e.add(this.nadadora)
    this.huesos = {}; this.listo = new GLTFLoader().loadAsync('/nadadora.glb').then(g => { g.scene.scale.setScalar(1.15); this.cuerpo.add(g.scene); g.scene.traverse(o => { if (/^(cabeza|brazo|antebrazo|pierna|canilla)/.test(o.name)) this.huesos[o.name] = o }) })
    this.t = 0; this.fase = 0; this.nado = 0; this.avance = 0; this.viaje = null
    this.rayo = new THREE.Raycaster()
    let toque = null
    lienzo.addEventListener('pointerdown', ev => { toque = [ev.clientX, ev.clientY, 0] })
    lienzo.addEventListener('pointermove', ev => { if (!toque) { lienzo.style.cursor = this.#puertaEn(ev) ? 'pointer' : 'grab'; return } const dy = ev.clientY - toque[1]; toque[2] += Math.abs(dy) + Math.abs(ev.clientX - toque[0]); this.#recorrer(dy * .03); toque[0] = ev.clientX; toque[1] = ev.clientY })
    lienzo.addEventListener('pointerup', ev => { if (toque && toque[2] < 8) { const p = this.#puertaEn(ev); if (p) this.ir(p.id) } toque = null })
    lienzo.addEventListener('wheel', ev => { ev.preventDefault(); this.#recorrer(-ev.deltaY * .012) }, { passive: false })
    addEventListener('resize', () => this.#medir())
  }
  // suelo con reflejos de agua, haces de luz, columnas y burbujas
  #fondo() {
    this.uT = { value: 0 }
    const suelo = new THREE.Mesh(new THREE.PlaneGeometry(300, 300).rotateX(-PI / 2), new THREE.ShaderMaterial({ uniforms: { uT: this.uT }, vertexShader: 'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: 'uniform float uT; varying vec3 p; float onda(vec2 q){ return abs(sin(q.x+sin(q.y*1.3+uT*.7))+sin(q.y*1.1+sin(q.x*.9-uT*.5)))*.5; } void main(){ float c=pow(1.-onda(p.xz*.9),5.)+.6*pow(1.-onda(p.zx*.55+3.),6.); float azulejo=step(.04,fract(p.x*.5))*step(.04,fract(p.z*.5)); vec3 col=vec3(.012,.035,.065)*(.6+.4*azulejo)+vec3(.09,.28,.34)*c; col=mix(col,vec3(.0042,.0116,.0331),smoothstep(12.,60.,length(p-cameraPosition))); gl_FragColor=vec4(col,1.); \n#include <colorspace_fragment>\n }' }))
    suelo.position.y = -.4; this.escena.add(suelo)
    const haz = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: .045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    this.haces = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(2.2, 22, 16, 1, true), haz); m.position.set((i % 3 - 1) * 9 + Math.random() * 4, 9, -i * 6 + 6); m.rotation.z = .25; this.escena.add(m); return m })
    const col = new THREE.MeshStandardMaterial({ color: 0x34506e, roughness: .9 })
    for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.55, .65, 16, 14), col); m.position.set(i % 2 ? 13 : -13, 7.5, 6 - (i >> 1) * 8); this.escena.add(m) }
    const n = 700, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(Math.random() - .5) * 34, Math.random() * 12, 14 - Math.random() * 70], i * 3)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    this.burbujas = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcfeaff, size: .06, transparent: true, opacity: .55, depthWrite: false })); this.escena.add(this.burbujas)
  }
  #puerta(s, i, n) {
    const porFila = innerWidth < 700 ? 2 : 4, fila = Math.floor(i / porFila), enFila = Math.min(porFila, n - fila * porFila), col = i - fila * porFila
    const g = new THREE.Group(); g.position.set((col - (enFila - 1) / 2) * 3.7 + (fila % 2 ? 1.6 : 0), 0, -fila * 6.5); this.grupo.add(g)
    const marco = new THREE.MeshStandardMaterial({ color: 0x8c7a8a, roughness: .6 }), color = [0x7d2f4b, 0x2d4f7c, 0x3f6b58, 0x7a5a2c][i % 4]
    const caja = (w, h, d, x, y, z, m, padre = g) => { const c = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); c.position.set(x, y, z); padre.add(c); return c }
    caja(.2, 3.5, .3, -1.1, 1.75, 0, marco); caja(.2, 3.5, .3, 1.1, 1.75, 0, marco); caja(2.4, .22, .3, 0, 3.55, 0, marco); caja(2.7, .2, .9, 0, -.05, .2, marco)
    // detrás de la puerta, la foto de la sala (recién se ve al abrir)
    const foto = new THREE.Mesh(new THREE.PlaneGeometry(2, 3.3), new THREE.MeshBasicMaterial({ color: 0x1a1420, fog: false })); foto.position.set(0, 1.75, -.14); g.add(foto)
    const bisagra = new THREE.Group(); bisagra.position.set(-1, 0, .02); g.add(bisagra)
    const hoja = new THREE.MeshStandardMaterial({ color, roughness: .55, emissive: color, emissiveIntensity: .12 })
    caja(2, 3.4, .12, 1, 1.72, 0, hoja, bisagra); for (const y of [.9, 2.45]) caja(1.45, 1.1, .03, 1, y, .075, hoja, bisagra)
    const pomo = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe0b86a, metalness: .7, roughness: .3 })); pomo.position.set(1.75, 1.65, .14); bisagra.add(pomo)
    const rotulo = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.09), new THREE.MeshBasicMaterial({ map: lienzoTexto(s.anio, s.titulo), transparent: true })); rotulo.position.set(0, 4.35, .05); g.add(rotulo)
    g.traverse(o => (o.userData.id = s.id))
    return { ...s, g, bisagra, foto, abierta: 0 }
  }
  async abrir(salas) {
    await Promise.all([this.listo, document.fonts.load('40px Cinta')])
    const firma = JSON.stringify(salas) + (innerWidth < 700)
    if (firma !== this.firma) {
      this.firma = firma
      this.grupo.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose() } }); this.grupo.clear()
      this.puertas = salas.map((s, i) => this.#puerta(s, i, salas.length))
      this.minZ = Math.min(0, ...this.puertas.map(p => p.g.position.z))
    }
    for (const p of this.puertas) { p.abierta = 0; p.bisagra.rotation.y = 0 }
    // al volver de una sala, sale por la puerta que abrió
    const ultima = this.puertas.find(p => p.id === this.ultima); if (ultima) this.nadadora.position.set(ultima.g.position.x - .25, 1.6, ultima.g.position.z + 2)
    this.viaje = null; this.#medir(); this.activo = true; this.antes = performance.now()
    // la nadadora queda donde estaba; la cámara vuelve a la vista general de esa zona
    this.avance = THREE.MathUtils.clamp(this.nadadora.position.z < 3 ? this.nadadora.position.z - 1 : 0, this.minZ, 0)
    this.#vistaGeneral(1)
    cancelAnimationFrame(this.cuadroId); const paso = t => { if (!this.activo) return; this.cuadroId = requestAnimationFrame(paso); this.cuadro(Math.min(.25, (t - this.antes) / 1000)); this.antes = t }; this.cuadroId = requestAnimationFrame(paso)
  }
  cerrar() { this.activo = false; cancelAnimationFrame(this.cuadroId); if (this.viaje) { this.viaje = null; this.alNadar?.(false) } }
  #medir() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.camara.aspect = w / h; this.camara.fov = w < h ? 74 : 58; this.camara.updateProjectionMatrix() }
  #recorrer(d) { if (!this.viaje) this.avance = THREE.MathUtils.clamp(this.avance - d, this.minZ || 0, 0) }
  #vistaGeneral(k) {
    const lejos = this.camara.aspect < 1 ? 15 : 12.5
    this.camara.position.lerp(new THREE.Vector3(0, 4.6, lejos + this.avance), k); this.mira.lerp(new THREE.Vector3(0, 2.1, -2 + this.avance), k); this.camara.lookAt(this.mira)
  }
  #puertaEn(ev) {
    this.rayo.setFromCamera(new THREE.Vector2(ev.clientX / innerWidth * 2 - 1, 1 - ev.clientY / innerHeight * 2), this.camara)
    const h = this.rayo.intersectObjects(this.grupo.children, true)[0]; return h ? this.puertas.find(p => p.id === h.object.userData.id) : null
  }
  // Nadar hasta una puerta, abrirla y entrar
  ir(id) {
    const p = this.puertas.find(x => x.id === id); if (!p || this.viaje) return
    this.ultima = id
    const a = this.nadadora.position.clone(), d = p.g.position, fin = new THREE.Vector3(d.x - .25, 1.45, d.z + 1.45)
    const medio = a.clone().lerp(fin, .5); medio.y += 1.6; medio.x += a.x < fin.x ? -1.4 : 1.4
    const curva = new THREE.CatmullRomCurve3([a, medio, new THREE.Vector3(fin.x, fin.y + .35, fin.z + 2.2), fin])
    this.viaje = { p, curva, t: 0, dura: THREE.MathUtils.clamp(curva.getLength() / 4.2, 2.4, 5.5), fase: 'nada' }
    if (!p.cargada) { p.cargada = true; new THREE.TextureLoader().load(p.fotoUrl, tx => { tx.colorSpace = THREE.SRGBColorSpace; const ar = tx.image.width / tx.image.height, cuadro = 2 / 3.3; if (ar > cuadro) { tx.repeat.x = cuadro / ar; tx.offset.x = (1 - tx.repeat.x) / 2 } else { tx.repeat.y = ar / cuadro; tx.offset.y = (1 - tx.repeat.y) / 2 } p.foto.material.map = tx; p.foto.material.color.set(0xffffff); p.foto.material.needsUpdate = true }) }
    this.alNadar?.(true)
  }
  #mover(dt) {
    const H = this.huesos, v = this.viaje
    const nadando = v?.fase === 'nada'; this.nado = mezcla(this.nado, nadando ? 1 : 0, 1 - Math.exp(-3.5 * dt))
    const k = this.nado, abre = v?.fase === 'abre' || v?.fase === 'entra'
    this.fase += dt * mezcla(1.6, 5.2, k); const f = this.fase
    // flotando, casi de pie y remando; nadando, horizontal con brazada de crol y patada
    this.cuerpo.rotation.x = mezcla(abre ? .12 : .42, PI / 2, k); this.cuerpo.rotation.z = Math.sin(f) * .22 * k
    for (const [lado, s, des] of [['I', 1, 0], ['D', -1, PI]]) {
      const b = H['brazo' + lado], ab = H['antebrazo' + lado], pi = H['pierna' + lado], ca = H['canilla' + lado]; if (!b) continue
      const giro = (f + des) % (PI * 2), estira = abre && lado === 'D'
      b.rotation.x = estira ? mezcla(b.rotation.x, -PI * .52, .12) : k > .5 ? giro : mezcla(b.rotation.x > PI ? b.rotation.x - PI * 2 : b.rotation.x, .15 * Math.sin(f + des), .08)
      b.rotation.z = s * (estira ? .05 : mezcla(.75 + .28 * Math.sin(f), .14, k))
      ab.rotation.x = estira ? mezcla(ab.rotation.x, -.15, .12) : -(.25 + mezcla(.45 + .2 * Math.cos(f), .9 * Math.max(0, Math.sin(giro)), k))
      pi.rotation.x = Math.sin(f * mezcla(1.4, 2.6, k) + des) * mezcla(.3, .34, k)
      ca.rotation.x = .22 + Math.sin(f * mezcla(1.4, 2.6, k) + des - .9) * .22
    }
    if (H.cabeza) { H.cabeza.rotation.x = -.95 * k; H.cabeza.rotation.y = Math.sin(f) * .3 * k }
  }
  cuadro(dt) {
    this.t += dt; this.uT.value = this.t % 600; const v = this.viaje, N = this.nadadora
    if (!v) {
      N.position.y += Math.sin(this.t * 1.3) * .004
      const mirar = new THREE.Vector3(Math.sin(this.t * .25) * 1.2, N.position.y, N.position.z - 6); this.#girar(mirar, dt * 1.5); this.#vistaGeneral(1 - Math.exp(-2.5 * dt))
    } else if (v.fase === 'nada') {
      v.t = Math.min(v.dura, v.t + dt); const u = suave(v.t / v.dura); N.position.copy(v.curva.getPointAt(u))
      this.#girar(u < .92 ? v.curva.getPointAt(Math.min(1, u + .06)) : new THREE.Vector3(v.p.g.position.x - .25, N.position.y, v.p.g.position.z - 4), dt * 7)
      const sigue = new THREE.Vector3(N.position.x + 2.6 * (1 - u * .7), N.position.y + 1.5, N.position.z + 5.2)
      this.camara.position.lerp(sigue, 1 - Math.exp(-2.6 * dt)); this.mira.lerp(new THREE.Vector3(N.position.x, N.position.y + .5 * u, N.position.z - 1.5), 1 - Math.exp(-4 * dt)); this.camara.lookAt(this.mira)
      if (v.t >= v.dura) { v.fase = 'abre'; v.t = 0; this.alNadar?.(false); this.alAbrir?.() }
    } else {
      const d = v.p.g.position
      this.#girar(new THREE.Vector3(d.x - .25, N.position.y, d.z - 4), dt * 5)
      if (v.fase === 'abre') {
        v.t += dt; const u = suave(Math.min(1, v.t / 1.3)); v.p.bisagra.rotation.y = 1.95 * suave(Math.max(0, Math.min(1, (v.t - .35) / 1)))
        this.camara.position.lerp(new THREE.Vector3(d.x + 1.5, 2.5, d.z + 6.2), 1 - Math.exp(-3 * dt)); this.mira.lerp(new THREE.Vector3(d.x, 1.8, d.z), 1 - Math.exp(-3 * dt)); this.camara.lookAt(this.mira)
        if (u >= 1 && v.t > 1.7) { v.fase = 'entra'; v.t = 0 }
      } else {
        v.t += dt; N.position.lerp(new THREE.Vector3(d.x, 1.6, d.z - .6), 1 - Math.exp(-3 * dt))
        this.camara.position.lerp(new THREE.Vector3(d.x, 1.75, d.z + .9), 1 - Math.exp(-3.2 * dt)); this.mira.lerp(new THREE.Vector3(d.x, 1.75, d.z - 2), 1 - Math.exp(-4 * dt)); this.camara.lookAt(this.mira)
        if (v.t > 1.05) { const id = v.p.id; this.viaje = null; this.activo = false; this.alElegir?.(id); return }
      }
    }
    this.#mover(dt)
    const p = this.burbujas.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * (.25 + (i % 5) * .07); if (y > 12) y = 0; p.setY(i, y) } p.needsUpdate = true
    this.haces.forEach((h, i) => (h.rotation.z = .22 + Math.sin(this.t * .3 + i) * .06))
    this.r.render(this.escena, this.camara)
  }
  #girar(hacia, k) {
    const m = new THREE.Matrix4().lookAt(hacia, this.nadadora.position, new THREE.Vector3(0, 1, 0)), q = new THREE.Quaternion().setFromRotationMatrix(m)
    this.nadadora.quaternion.slerp(q, Math.min(1, k))
  }
}
