// El corazón de Volver: una nave sumergida con una puerta por sala. Se recorre nadando; la cámara acompaña.
import * as THREE from 'three'
import { GLTFLoader } from './lib/GLTFLoader.js'
import { comun } from './sombras.js'

const PI = Math.PI, clamp = THREE.MathUtils.clamp, mezcla = THREE.MathUtils.lerp, suave = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) }, acerca = (k, dt) => 1 - Math.exp(-k * dt)
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), AGUA = new THREE.Color(0x05141f), PASO = 7.5, LADO = 3.9
const vs = 'varying vec3 vP; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }'
const RUIDO = 'float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float caust(vec2 q,float t){ float a=abs(sin(q.x+sin(q.y*1.3+t*.6))+sin(q.y*1.1+sin(q.x*.9-t*.45)))*.5; return pow(max(0.,1.-a),5.); }'
const material = (frag, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec3 vP; varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uT; ' + RUIDO + frag, uniforms, ...extra })

// Carteles de la puerta sobre placa oscura: el año se lee de lejos, el nombre al acercarse
const placa = (texto, w, h, px, color, borde, filo) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'
  x.fillStyle = 'rgba(6,12,20,.9)'; x.beginPath(); x.roundRect(6, 6, w - 12, h - 12, 22); x.fill(); x.lineWidth = borde; x.strokeStyle = filo; x.stroke()
  x.font = `${px}px Cinta, monospace`; while (x.measureText(texto).width > w - 70 && px > 30) x.font = `${px -= 4}px Cinta, monospace`
  x.lineWidth = px * .045; x.strokeStyle = color; x.fillStyle = color; x.strokeText(texto, w / 2, h / 2 + px * .03); x.fillText(texto, w / 2, h / 2 + px * .03)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
// El año pintado a brocha sobre la madera: pintura gastada, con chorreaduras. Sin placa ni luz propia
const pintada = texto => {
  const c = document.createElement('canvas'); c.width = 640; c.height = 300; const x = c.getContext('2d'), R = Math.random; x.textAlign = 'center'; x.textBaseline = 'middle'
  let px = 250; x.font = `${px}px Cinta, monospace`; while (x.measureText(texto).width > 590 && px > 40) x.font = `${px -= 6}px Cinta, monospace`
  x.lineJoin = 'round'; x.lineWidth = 26; x.strokeStyle = 'rgba(8,6,6,.92)'; x.strokeText(texto, 320, 140); x.lineWidth = 8; x.strokeStyle = x.fillStyle = '#efece4'; x.strokeText(texto, 320, 140); x.fillText(texto, 320, 140)
  const ancho = x.measureText(texto).width
  for (let i = 0; i < 9; i++) { const cx = 320 - ancho / 2 + R() * ancho; x.fillStyle = 'rgba(232,228,218,.75)'; x.fillRect(cx, 140 + px * .25, 3 + R() * 5, 20 + R() * 75) }
  x.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(0,0,0,${.25 + R() * .6})`; x.fillRect(R() * 640, R() * 300, 1 + R() * 5, 1 + R() * 3) }
  for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(R() * 640, R() * 300, 60 + R() * 160, 1 + R() * 2) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
// Luz cálida de adentro: más viva al centro, se apaga hacia el marco
const resplandor = () => { const c = document.createElement('canvas'); c.width = 128; c.height = 234; const x = c.getContext('2d'), g = x.createRadialGradient(64, 130, 8, 64, 120, 140); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#b9a58e'); g.addColorStop(1, '#3a2a22'); x.fillStyle = g; x.fillRect(0, 0, 128, 234); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
const burbuja = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,.15)'); g.addColorStop(.7, 'rgba(255,255,255,.5)'); g.addColorStop(.85, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) }
// Piel mojada: tonos neutros, luz de agua que le corre por encima y contorno rojo de un lado, blanco del otro
const PIELES = { piel: [0xaeb3ba, .42, .1], malla: [0x0e1013, .22, 0], vivo: [0xd9dde2, .3, .12], pelo: [0x08080a, .95, 0], labio: [0x55585f, .3, 0], oscuro: [0x08080a, .5, 0], aleta: [0x23272e, .25, .04] }
const vestir = (viejo, uT) => {
  const [color, rugoso, brillo] = PIELES[viejo.name] || PIELES.piel
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: rugoso, clearcoat: viejo.name === 'pelo' ? 0 : .7, clearcoatRoughness: .25, emissive: color, emissiveIntensity: brillo, side: viejo.name === 'pelo' || viejo.name === 'aleta' ? THREE.DoubleSide : THREE.FrontSide, transparent: viejo.name === 'aleta', opacity: viejo.name === 'aleta' ? .82 : 1 })
  m.name = viejo.name; if (m.name === 'pelo') return m; m.customProgramCacheKey = () => 'mojada'
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = uT
    sh.vertexShader = 'varying vec3 vMundo;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.)).xyz;')
    sh.fragmentShader = 'uniform float uT; varying vec3 vMundo;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ vec3 nn = normalize(normal); float borde = pow(1. - clamp(dot(nn, normalize(vViewPosition)), 0., 1.), 2.2);
  vec2 q = vMundo.xz * 9. + vMundo.y * 4.; float a = abs(sin(q.x + sin(q.y * 1.3 + uT * 1.4)) + sin(q.y * 1.1 + sin(q.x * .9 - uT * 1.1))) * .5;
  totalEmissiveRadiance += vec3(.55) * pow(max(0., 1. - a), 5.) * clamp(nn.y + .5, 0., 1.) * (.25 + diffuseColor.r);
  totalEmissiveRadiance += (nn.x < 0. ? vec3(.95, .05, .02) : vec3(.62, .66, .74)) * borde * 1.15; }`)
  }
  return m
}
// Vestido de gasa: cae desde la cintura, ondea más cuanto más abajo y termina en jirones
const vestido = uT => new THREE.Mesh(new THREE.CylinderGeometry(.105, .34, .86, 48, 24, true).translate(0, -.34, 0), new THREE.ShaderMaterial({
  uniforms: { uT }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'uniform float uT; varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; float k = 1. - uv.y, a = uv.x * 6.2831853; vec3 p = position; float ola = sin(uT * 2.6 + a * 3. + k * 7.) * .09 + sin(uT * 1.7 - a * 5. + k * 11.) * .05; p.xz *= 1. + ola * k * 2.4; p.x += sin(uT * 1.3 + k * 4.) * .09 * k * k; p.z += sin(uT * 1.1 + k * 3.) * .07 * k * k; vec4 m = modelViewMatrix * vec4(p, 1.); vV = -m.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * m; }',
  fragmentShader: 'uniform float uT; varying vec2 vUv; varying vec3 vN, vV; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } void main(){ float k = 1. - vUv.y; float jiron = .78 + .2 * h(vec2(floor(vUv.x * 38.), 1.)) + .05 * sin(vUv.x * 160.); if (k > jiron) discard; float borde = pow(1. - abs(dot(normalize(vN), normalize(vV))), 1.6); float pliegue = .5 + .5 * sin(vUv.x * 100. + sin(k * 8. + uT) * 2.); vec3 c = vec3(.24, .26, .3) + .34 * pliegue; c = mix(c, vN.x < 0. ? vec3(1., .08, .03) : vec3(.95, .97, 1.), borde); c *= .9 + .2 * h(floor(vUv * vec2(260., 180.))); gl_FragColor = vec4(c, mix(.56, .24, k) + borde * .28); }' }))
// Melena de mechones finos: nacen en la coronilla, peinan el cráneo hacia atrás y después flotan
const melena = uT => {
  const R = Math.random, C = V(0, .196, -.012), E = V(.103, .108, .112), pos = [], dato = [], idx = [], TRAMOS = 18
  const afuera = (p, k) => { const d = p.clone().sub(C).divide(E), l = d.length(); if (l < k) p.copy(d.multiplyScalar(k / (l || 1)).multiply(E).add(C)); return p }
  for (let n = 0; n < 620; n++) {
    let d; do d = V(R() * 2 - 1, R() * 1.35 - .35, R() * 2 - 1).normalize(); while (d.z > (d.y > .72 ? .55 : .12))   // deja la cara libre
    const raya = d.x < -.12 ? -1 : 1, p = afuera(d.clone().multiply(E).add(C), 1.02), largo = .42 + R() * .34, capa = 1.03 + R() * .14, tono = R(), fase = R() * 7, ancho = .0035 + R() * .0045
    const dir = V(raya * (.25 + R() * .45), -.35, -1).normalize(), puntos = [p.clone()]
    for (let i = 1; i <= TRAMOS; i++) { const u = i / TRAMOS; dir.lerp(V(raya * .06 + d.x * .12, -1, -.22 - R() * .05), .2).normalize(); p.addScaledVector(dir, largo / TRAMOS); afuera(p, capa + u * .2); if (p.y < .03) p.z = Math.min(p.z, -.085 - u * .04); puntos.push(p.clone()) }
    const base = pos.length / 3
    puntos.forEach((q, i) => { const u = i / TRAMOS, t = puntos[Math.min(TRAMOS, i + 1)].clone().sub(puntos[Math.max(0, i - 1)]).normalize(), lado = t.cross(q.clone().sub(C).normalize()).normalize().multiplyScalar(ancho * (1 - u * u * .85))
      for (const k of [-1, 1]) { pos.push(q.x + lado.x * k, q.y + lado.y * k, q.z + lado.z * k); dato.push(u, tono, fase) } })
    for (let i = 0; i < TRAMOS; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('dato', new THREE.Float32BufferAttribute(dato, 3)); g.setIndex(idx)
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT }, side: THREE.DoubleSide,
    vertexShader: 'uniform float uT; attribute vec3 dato; varying vec3 vD; void main(){ vD = dato; float u = dato.x, k = u * u; vec3 p = position; p.x += sin(uT * 1.5 + u * 5. + dato.z * .35 + p.x * 14.) * .075 * k; p.z += (sin(uT * 1.15 + u * 4. + dato.z * .25) * .06 - .07) * k; p.y += sin(uT * 1.3 + dato.z) * .025 * k; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: 'varying vec3 vD; void main(){ float brillo = exp(-pow((vD.x - .14) * 9., 2.)) + .45 * exp(-pow((vD.x - .55) * 6., 2.)); vec3 c = vec3(.035, .033, .038) + .07 * vD.y + brillo * vec3(.2, .2, .23) * (.35 + .65 * vD.y); gl_FragColor = vec4(c, 1.); }' }))
  m.frustumCulled = false; return m
}
const arco = (ancho, alto) => { const s = new THREE.Shape(), r = ancho / 2; s.moveTo(-r, 0); s.lineTo(-r, alto); s.absarc(0, alto, r, PI, 0, true); s.lineTo(r, 0); s.lineTo(-r, 0); return s }

// Acabado de la imagen: brillo que sangra, tubo suave (curva, líneas, borde) y color de cinta
const PLANO = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }'
const BORRON = 'uniform sampler2D uA; uniform vec2 uD; uniform float uUmbral; varying vec2 vUv; vec3 m(vec2 u){ vec3 c=texture2D(uA,u).rgb; return c*smoothstep(uUmbral,uUmbral+.6,max(c.r,max(c.g,c.b))+step(uUmbral,0.)); } void main(){ vec3 s=m(vUv)*.227; s+=(m(vUv+uD*1.385)+m(vUv-uD*1.385))*.316; s+=(m(vUv+uD*3.23)+m(vUv-uD*3.23))*.07; gl_FragColor=vec4(s,1.); }'
// El acabado de la cinta del principio: díptico rojo y gris con corte duro, negros con ruido añil, grano, rayas y tracking
const FINAL = `uniform sampler2D uA,uB,uC; uniform float uT,uTubo,uLuz,uOscuro,uHondo; varying vec2 vUv; ${comun}
void main(){ vec2 c=vUv*2.-1.; c*=1.+vec2(.022,.032)*c.yx*c.yx*uTubo; vec2 u=c*.5+.5; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.){ gl_FragColor=vec4(0,0,0,1); return; }
  float t=floor(uT*12.); vec2 px=vec2(u.x*1.78,u.y)*480.; float fila=floor(px.y*.5);
  float banda=smoothstep(.05,0.,abs(u.y-fract(uT*.05)*1.3+.15));
  u.x+=(hash(vec2(fila,t))-.5)*.00035*uTubo+banda*(hash(vec2(fila,t+3.))-.5)*.006;
  vec2 d=vec2(.0016,0.)+(u-.5)*.0024; vec3 col=vec3(texture2D(uA,u+d).r,texture2D(uA,u).g,texture2D(uA,u-d).b);
  vec3 halo=texture2D(uB,u).rgb*.6+texture2D(uC,u).rgb*.9; col+=halo*(.18+.22*uHondo);
  float l=pow(clamp(brillo(col),0.,1.),1./2.2); l=clamp((l-.28-(1.-uHondo)*.06)*1.62+.33,0.,1.); l=mix(l,1.,uLuz);
  float tn=smoothstep(.015,.11,col.r-max(col.g,col.b));       // rojo solo donde hay una voz
  vec3 o=tono(l,tn);
  o+=brillo(halo)*mix(vec3(.50,.50,.52),vec3(.78,.16,.09),tn)*.3;
  float osc=1.-smoothstep(.05,.42,brillo(o));
  float man=ruido(floor(px*vec2(.22,.45))+t*13.7); o+=osc*(smoothstep(.60,.95,man)*vec3(.045,.03,.17)+smoothstep(.72,.98,ruido(floor(px*vec2(.3,.5))+t*5.1+90.))*vec3(.02,.07,.03));
  o+=(hash(floor(px*1.25)+t*1.7)-.5)*mix(.09,.17+uHondo*.05,osc);
  o*=1.-.09*step(.5,fract(px.y*.5));
  o*=1.-.34*smoothstep(.6,.88,ruido(u*vec2(4.,3.)+floor(uT*5.)*.41));
  o*=1.-.3*smoothstep(.55,.85,ruido(u*vec2(19.,13.)+7.))*ruido(u*vec2(90.,60.));                     // manchas de la cinta
  float raya=step(.9982,hash(vec2(floor(px.y*.7),t+11.)))*step(hash(vec2(t,4.)),u.x)*step(u.x,hash(vec2(t,4.))+.12); o+=raya*.6;
  o+=(1.-smoothstep(0.,.0012,abs(u.x-hash(vec2(floor(uT*.7),2.)))))*step(.6,hash(vec2(floor(uT*.7),5.)))*.2;
  vec2 q=u-.5; o*=1.-dot(q,q)*.85*uTubo;
  gl_FragColor=vec4(max(o,vec3(.05,.045,.062))*(1.-uOscuro),1.); }`

// Peces que cruzan por los costados y por arriba, lejos de las puertas y de la nadadora; algas en las orillas
const ondular = (m, uT, codigo, clave) => { m.customProgramCacheKey = () => clave; m.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + codigo) }; return m }
const formaPez = () => {
  const cuerpo = new THREE.SphereGeometry(.5, 12, 8).scale(.22, .34, 1).toNonIndexed(), cola = new THREE.BufferGeometry(), aleta = [0, 0, -.45, 0, .2, -.78, 0, -.2, -.78, 0, .15, .1, 0, .32, -.18, 0, .13, -.22]
  cola.setAttribute('position', new THREE.Float32BufferAttribute(aleta, 3)); cola.computeVertexNormals(); cola.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2))
  const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, new THREE.Float32BufferAttribute([...cuerpo.attributes[k].array, ...cola.attributes[k].array], 3)); return g
}
const formaAlga = () => { const g = new THREE.PlaneGeometry(.24, 1, 2, 10).translate(0, .5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * .85) * (1 + .35 * Math.sin(y * 17))) } g.computeVertexNormals(); return g }

// Tres alturas: cuanto más atrás en el tiempo, más hondo
export const NIVELES = [-8, 0, 8]
// Mugre para piedra y madera: manchas, chorreaduras y picaduras
const mugre = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), R = Math.random; x.fillStyle = '#d8d4cc'; x.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(20,14,10,${.05 + R() * .22})`; x.beginPath(); x.ellipse(R() * 256, R() * 256, 4 + R() * 30, 3 + R() * 20, R() * 3, 0, PI * 2); x.fill() }
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(12,8,6,${.15 + R() * .35})`; x.fillRect(R() * 256, R() * 200, 1 + R() * 3, 20 + R() * 90) }
  for (let i = 0; i < 1800; i++) { x.fillStyle = R() > .3 ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.5)'; x.fillRect(R() * 256, R() * 256, 1 + R() * 2, 1 + R() * 2) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t }

export class MapaPuertas {
  constructor(lienzo, { alElegir, alNadar, alAbrir, alCerca, alNivel, alBrazada, conTubo } = {}) {
    Object.assign(this, { lienzo, alElegir, alNadar, alAbrir, alCerca, alNivel, alBrazada, conTubo })
    const r = this.r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance' })
    const e = this.escena = new THREE.Scene(); e.background = AGUA; e.fog = new THREE.FogExp2(AGUA, .036)
    this.camara = new THREE.PerspectiveCamera(56, 1, .1, 220); this.mira = V(0, 2, -6); this.camara.position.set(0, 4, 9)
    this.cielo = new THREE.HemisphereLight(0x9fd4f0, 0x0a0710, .9); this.sol = new THREE.DirectionalLight(0xdff0ff, 1.3); this.sol.position.set(-4, 14, 3); e.add(this.cielo, this.sol)
    this.contra = new THREE.PointLight(0xeef1f8, 16, 12, 1.6); e.add(this.contra)                 // recorta la silueta de la nadadora
    this.clave = new THREE.PointLight(0xffffff, 17, 7, 1.8); e.add(this.clave)                     // y esta la ilumina de frente a la cámara
    this.luces = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffb56b, 0, 14, 1.5); e.add(l); return l })  // acompañan a las puertas cercanas
    this.uT = { value: 0 }; this.uNiebla = { value: new THREE.Color(0x05141f) }; this.uDens = { value: .036 }; this.uSol = { value: 1 }; this.nivel = 1; this.mugre = mugre(); this.grupo = new THREE.Group(); this.arquitectura = new THREE.Group(); e.add(this.grupo, this.arquitectura)
    this.#agua(); this.#post()
    this.nadadora = new THREE.Group(); this.cuerpo = new THREE.Group(); this.nadadora.add(this.cuerpo); this.nadadora.position.set(0, 2.2, 1); this.nadadora.rotation.y = PI; e.add(this.nadadora)
    this.huesos = {}; this.pelo = []; this.listo = new GLTFLoader().loadAsync('./nadadora.glb').then(g => {
      g.scene.scale.setScalar(1.34); g.scene.position.y = -.2; this.cuerpo.add(g.scene); const ropa = new Map()
      g.scene.traverse(o => { if (/^(cabeza|brazo|antebrazo|pierna|canilla)[ID]?$/.test(o.name)) this.huesos[o.name] = o; const m = /^pelo(\d)_(\d)$/.exec(o.name); if (m) this.pelo.push({ o, k: +m[1], t: +m[2] })
        if (o.isMesh) { if (!ropa.has(o.material)) ropa.set(o.material, vestir(o.material, this.uT)); o.material = ropa.get(o.material) } })
      g.scene.getObjectByName('cadera')?.add(vestido(this.uT))
      for (const p of this.pelo) if (!p.t) p.o.visible = false   // los mechones gruesos del modelo se cambian por hebras
      this.huesos.cabeza?.add(melena(this.uT)) })
    this.fase = 0; this.vel = V(); this.meta = V(0, 2.2, 1); this.viaje = null; this.puertas = []; this.teclas = new Set()
    this.#controles()
  }

  // Superficie, suelo de losas con reflejos, haces de luz, polvo en suspensión y burbujas
  #agua() {
    const e = this.escena, u = { uT: this.uT, uNiebla: this.uNiebla, uDens: this.uDens }
    const suelo = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-PI / 2), material(`void main(){
      vec2 q=vP.xz; vec2 losa=q/1.8+vec2(floor(q.y/1.8)*.5,0.); vec2 f=abs(fract(losa)-.5); float junta=smoothstep(.46,.495,max(f.x,f.y));
      vec3 col=mix(vec3(.018,.036,.05),vec3(.04,.06,.075),h(floor(losa)))*(.7+.6*n(q*2.3));
      col*=1.-junta*.75; col+=vec3(.08,.3,.36)*(caust(q*.9,uT)+.7*caust(q.yx*.5+3.,uT*1.2))*(1.-junta);
      col+=vec3(.05,.052,.056)*exp(-abs(q.x)*.9)*(1.-junta);           // senda tibia por el centro
      float niebla=1.-exp(-pow(length(vP-cameraPosition)*uDens,2.)); gl_FragColor=vec4(mix(col,uNiebla,niebla),1.); }`.replace('void main', 'uniform vec3 uNiebla; uniform float uDens; void main'), u))
    suelo.position.y = NIVELES[0] - .42; e.add(suelo)
    const techo = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(PI / 2), material(`void main(){
      vec2 q=vP.xz*.35; float c=caust(q,uT*1.1)+caust(q*1.7+5.,uT*.8); float lejos=exp(-length(vP.xz-cameraPosition.xz)*.035);
      gl_FragColor=vec4(vec3(.12,.42,.55)*c*lejos*1.3,1.); }`, u, { blending: THREE.AdditiveBlending, depthWrite: false }))
    techo.position.y = 17; e.add(techo)
    const rayo = material(`uniform float uF; void main(){
      float filo=pow(abs(dot(normalize(vN),normalize(vV))),2.5); float alto=smoothstep(0.,.35,vUv.y)*(1.-smoothstep(.75,1.,vUv.y));
      float veta=.55+.9*n(vec2(vUv.x*14.+uT*.12+uF,uT*.07)); float cerca=smoothstep(2.,8.,length(vP-cameraPosition));
      gl_FragColor=vec4(vec3(.22,.55,.75)*filo*alto*veta*cerca*.2*uSol,1.); }`.replace('void main', 'uniform float uSol; void main'), { ...u, uF: { value: 0 }, uSol: this.uSol }, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    this.haces = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.5 + Math.random(), 2.4 + Math.random() * 1.6, 20, 24, 1, true), rayo); m.position.set((Math.random() - .5) * 15, 7, 4 - i * 6); m.scale.y = 1.25; m.rotation.z = .22; e.add(m); return m })
    const punto = (n, caja, tam, color, sube) => {
      const p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([Math.random() * caja.x, Math.random() * caja.y, Math.random() * caja.z], i * 3); s[i] = Math.random() }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1))
      const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: this.uT, uCaja: { value: caja }, uTam: { value: tam }, uCol: { value: new THREE.Color(color) }, uSube: { value: sube }, uAlto: { value: 800 } },
        vertexShader: 'attribute float s; uniform float uT,uTam,uSube,uAlto; uniform vec3 uCaja; varying float vA; void main(){ vec3 q=position+vec3(sin(uT*.3+s*40.)*.4,uT*uSube*(.4+s),cos(uT*.23+s*31.)*.4); vec3 c=cameraPosition; q=mod(q-c+uCaja*.5,uCaja)-uCaja*.5+c; vec4 mv=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*mv; gl_PointSize=uTam*(.4+s)*uAlto/max(1.,-mv.z)*.01; vA=(.35+.65*s)*exp(mv.z*.07)*smoothstep(.6,2.5,-mv.z); }',
        fragmentShader: 'uniform vec3 uCol; varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(uCol*vA*smoothstep(.5,.05,d),1.); }' }))
      m.frustumCulled = false; e.add(m); return m
    }
    this.polvo = [punto(2600, V(30, 16, 40), 3.2, 0x8fc6dd, .02), punto(160, V(26, 16, 34), 9, 0xbfe6ff, .55), punto(60, V(16, 10, 18), 3.5, 0xdde6ee, .08)]
    // estela de burbujas de la nadadora
    const N = 220, p = new Float32Array(N * 3).fill(-99); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    this.estela = new THREE.Points(g, new THREE.PointsMaterial({ map: burbuja(), color: 0xcfeeff, size: .09, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending })); this.estela.frustumCulled = false; this.estela.userData = { i: 0, resto: 0 }; e.add(this.estela)
  }

  // La nave: arcos, columnas y, al fondo, la luz hacia la que se nada
  #nave() {
    this.arquitectura.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose() } }); this.arquitectura.clear()
    const piedra = new THREE.MeshStandardMaterial({ color: 0x5a6670, roughness: .95, map: this.mugre }), poner = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); this.arquitectura.add(o); return o }
    const gris = piedra, roja = piedra.clone(); roja.color.set(0xc0281a)
    const tramos = Math.ceil((-this.fondo + 30) / PASO)
    for (let k = -1; k < tramos; k++) {
      const z = 4 - k * PASO
      for (const x of [-9.5, 9.5]) { const piedra = x < 0 ? roja : gris; poner(new THREE.CylinderGeometry(.55, .75, 22, 18), piedra, x, 2.6, z); poner(new THREE.BoxGeometry(2, .5, 2), piedra, x, -8.2, z); poner(new THREE.BoxGeometry(1.7, .45, 1.7), piedra, x, 13.8, z); for (const y of NIVELES) poner(new THREE.TorusGeometry(.78, .14, 8, 24).rotateX(PI / 2), piedra, x, y - .5, z); for (let a = 0; a < 8; a++) poner(new THREE.CylinderGeometry(.09, .11, 21.6, 6), piedra, x + Math.cos(a * PI / 4) * .65, 2.7, z + Math.sin(a * PI / 4) * .65) }
      poner(new THREE.TorusGeometry(9.5, .32, 10, 48, PI), piedra, 0, 14, z); poner(new THREE.TorusGeometry(8.6, .13, 8, 48, PI), piedra, 0, 14, z)
      for (const x of [-9.5, 9.5]) for (const y of [-.7, 7.3, 14]) poner(new THREE.BoxGeometry(.6, .35, PASO), piedra, x, y, z - PASO / 2)
    }
    // díptico: un muro rojo a un lado y uno gris al otro, sucios los dos
    const largo = -this.fondo + 80, sucio = this.mugre.clone(); sucio.repeat.set(largo / 9, 3); sucio.needsUpdate = true
    for (const [lado, color] of [[-1, 0xb0180c], [1, 0x5c5e66]]) poner(new THREE.PlaneGeometry(largo, 40).rotateY(-lado * PI / 2), new THREE.MeshBasicMaterial({ map: sucio, color }), lado * 11.6, 3, this.fondo / 2)
    this.#vida(poner)
    const z = this.fondo - 26
    const brillo = poner(new THREE.CircleGeometry(5.5, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, .62, .8), fog: false, transparent: true, opacity: .35 }), 0, 5, z)
    for (const r of [6.4, 7.6]) poner(new THREE.TorusGeometry(r, .12, 8, 64), new THREE.MeshBasicMaterial({ color: 0x2f6f88, fog: false, transparent: true, opacity: .5 }), 0, 5, z)
  }

  #vida(poner) {
    const R = Math.random, o = new THREE.Object3D(), color = new THREE.Color(), largo = -this.fondo + 30
    // cardúmenes: cada uno recorre su carril, pegado a una pared o por encima de los dinteles
    this.cardumenes = []
    for (const nivel of NIVELES) for (let c = 0; c < 4; c++) {
      const alto = c > 1, lado = c % 2 ? 1 : -1
      this.cardumenes.push({ x: lado * (alto ? .8 + R() * 3.4 : 6.2 + R() * 1.2), y: nivel + (alto ? 5 + R() * 1.2 : 1 + R() * 3.4), z: R() * largo, v: (.5 + R() * .9) * (R() > .5 ? 1 : -1), peces: Array.from({ length: alto ? 7 : 11 }, () => ({ dx: (R() - .5) * 1.3, dy: (R() - .5) * .9, dz: (R() - .5) * 3, s: .5 + R() * .45, f: R() * 7 })) })
    }
    const cuantos = this.cardumenes.reduce((n, c) => n + c.peces.length, 0)
    this.peces = poner(formaPez(), ondular(new THREE.MeshStandardMaterial({ color: 0xaab0b8, roughness: .35, metalness: .55, side: THREE.DoubleSide, emissive: 0x6a6e76 }), this.uT, 'transformed.x += sin(position.z * 5. - uT * 9. + float(gl_InstanceID)) * .16 * (.3 - position.z);', 'pez'), 0, 0, 0)
    this.peces.removeFromParent(); this.peces = new THREE.InstancedMesh(this.peces.geometry, this.peces.material, cuantos); this.peces.frustumCulled = false; this.arquitectura.add(this.peces)
    this.#nadarPeces(0)
    // algas: matas al pie de las columnas y sobre las vigas de cada piso; rojas de un lado, grises del otro
    const hoja = formaAlga(), mata = ondular(new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide, map: this.mugre, emissive: 0x2a2a2e }), this.uT, 'vec4 base = instanceMatrix[3]; float k = position.y * position.y; transformed.x += sin(uT * 1.2 + base.x * 3. + base.z + position.y * 3.) * .55 * k; transformed.z += cos(uT * .9 + base.z * 2. + position.y * 2.) * .22 * k;', 'alga')
    const pisos = [-8.2, -.5, 7.5], total = Math.ceil(largo / 3.4) * 2 * pisos.length * 9 + this.puertas.length * 14, algas = new THREE.InstancedMesh(hoja, mata, total); let n = 0
    for (const y of pisos) for (const lado of [-1, 1]) for (let z = 2; z > 2 - largo && n + 9 <= total; z -= 3.4) {
      const cx = lado * (7 + R() * 2.2), cz = z + (R() - .5) * 2, alto = .8 + R() * 2.6
      for (let h = 0; h < 9; h++, n++) { o.position.set(cx + (R() - .5) * 1.1, y, cz + (R() - .5) * 1.1); o.rotation.set((R() - .5) * .35, R() * PI, (R() - .5) * .4); o.scale.set(.6 + R(), alto * (.45 + R() * .7), 1); o.updateMatrix(); algas.setMatrixAt(n, o.matrix); algas.setColorAt(n, color.set(lado < 0 ? 0x9a2418 : 0x5b6a62).multiplyScalar(.6 + R() * .7)) }
    }
    for (const p of this.puertas) for (const lado of [-1, 1]) for (let h = 0; h < 7; h++, n++) {
      o.position.copy(p.g.localToWorld(V(lado * (2.15 + R() * .55), -.45, .2 + R() * 1.1))); o.rotation.set((R() - .5) * .4, R() * PI, lado * -R() * .35); o.scale.set(.7 + R() * .7, .5 + R() * 1.1, 1); o.updateMatrix(); algas.setMatrixAt(n, o.matrix); algas.setColorAt(n, color.set(p.voz ? 0xb02c1c : 0x74827a).multiplyScalar(.7 + R() * .6)) }
    algas.count = n; algas.frustumCulled = false; this.arquitectura.add(algas)
  }

  #nadarPeces(dt) {
    if (!this.peces) return
    const o = this.molde ||= new THREE.Object3D(), largo = -this.fondo + 30, t = this.uT.value; let n = 0
    for (const c of this.cardumenes) {
      c.z = (((c.z + c.v * dt) % largo) + largo) % largo
      for (const p of c.peces) { o.position.set(c.x + p.dx + Math.sin(t * .7 + p.f) * .25, c.y + p.dy + Math.sin(t * 1.3 + p.f) * .14, 6 - c.z + p.dz); o.rotation.set(Math.sin(t * 1.3 + p.f) * -.08, (c.v > 0 ? PI : 0) + Math.cos(t * .7 + p.f) * .18, 0); o.scale.setScalar(p.s); o.updateMatrix(); this.peces.setMatrixAt(n++, o.matrix) }
    }
    this.peces.instanceMatrix.needsUpdate = true
  }

  #puerta(s, i, orden) {
    const lado = orden % 2 ? 1 : -1, nivel = s.nivel ?? 1, g = new THREE.Group(); g.position.set(lado * LADO, NIVELES[nivel], -6 - orden * PASO * .72 - nivel * 1.2); g.rotation.y = -lado * .52; this.grupo.add(g)
    const tono = s.voz ? [0xa3140a, 0xff3a1c] : [0x50525a, 0xcdd6e4], filo = s.voz ? '#e0261a' : '#b9bcc4'
    const piedra = new THREE.MeshStandardMaterial({ color: 0x8a8a86, roughness: .95, map: this.mugre }), madera = new THREE.MeshStandardMaterial({ color: tono[0], roughness: .7, metalness: .08, map: this.mugre }), bronce = new THREE.MeshStandardMaterial({ color: s.voz ? 0xd96a4a : 0xc4c8ce, metalness: .85, roughness: .28 })
    const poner = (geo, m, x, y, z, padre = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); padre.add(o); return o }, caja = (w, h, d) => new THREE.BoxGeometry(w, h, d)
    // marco macizo de piedra con arco, sobre escalones
    const marco = arco(3.3, 3.05); marco.holes.push(arco(2.3, 3.05));
     poner(new THREE.ExtrudeGeometry(marco, { depth: .7, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 2, curveSegments: 32 }), piedra, 0, 0, -.45)
    poner(caja(4.2, .22, 1.9), piedra, 0, -.11, .15); poner(caja(3.7, .2, 1.3), piedra, 0, -.31, .25); 
    for (const x of [-1.42, 1.42]) { poner(caja(.66, .34, .92), piedra, x, .2, -.1); poner(caja(.6, .2, .86), piedra, x, 3.05, -.1) }
    // las de arriba cuelgan sobre una losa rota que baja hasta perderse
    if (nivel) { poner(caja(5.4, .45, 3.6), piedra, 0, -.66, .5); poner(new THREE.CylinderGeometry(.5, .12, 3.2, 7), piedra, 0, -2.4, -.2); for (const x of [-2.2, 2.3]) poner(new THREE.CylinderGeometry(.16, .03, 1.6, 5), piedra, x, -1.6, .6) }
    // la luz de adentro: se escapa por las rendijas; al abrir se ve la sala
    const luz = poner(new THREE.ShapeGeometry(arco(2.3, 3.05), 32), new THREE.MeshBasicMaterial({ map: this.resplandor ||= resplandor(), color: new THREE.Color(tono[1]), fog: false }), 0, 0, -.38)
    const uv = luz.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) + 1.15) / 2.3, uv.getY(k) / 4.2)
    const bisagra = new THREE.Group(); bisagra.position.set(-1.1, 0, .06); g.add(bisagra)
    poner(new THREE.ExtrudeGeometry(arco(2.18, 3.02), { depth: .16, bevelEnabled: false, curveSegments: 32 }), madera, 1.1, .03, -.08, bisagra)
    for (const y of [.9, 2.35]) { poner(caja(1.55, 1.15, .08), madera, 1.1, y, .1, bisagra); poner(caja(1.2, .8, .06), madera, 1.1, y, .16, bisagra) }
    for (const y of [.42, 3.05]) poner(caja(1.5, .07, .05), bronce, .8, y, .1, bisagra)
    poner(new THREE.TorusGeometry(.15, .032, 10, 24), bronce, 1.85, 1.62, .19, bisagra); poner(new THREE.SphereGeometry(.07, 16, 12), bronce, 1.85, 1.77, .17, bisagra)
    // derrame de luz sobre el suelo
    const derrame = poner(new THREE.PlaneGeometry(4.6, 5.5).rotateX(-PI / 2), material(`uniform vec3 uCol; uniform float uK; void main(){ float a=(1.-smoothstep(.1,.5,abs(vUv.x-.5)*(1.6-vUv.y*.0)))*pow(vUv.y,2.); a*=.85+.3*n(vP.xz*2.+uT*.4); gl_FragColor=vec4(uCol*a*uK,1.); }`, { uT: this.uT, uCol: { value: new THREE.Color(tono[1]) }, uK: { value: .35 } }, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 0, .02, 3.2)
    // el año va en una piedra encastrada en el dintel; el nombre, en una chapa atornillada a la hoja
    const grabado = map => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(.9, .9, .9), fog: false })
    const chapa = poner(new THREE.PlaneGeometry(1.95, .914), new THREE.MeshBasicMaterial({ map: pintada(s.anio), transparent: true, depthWrite: false, color: new THREE.Color(.9, .9, .9) }), 1.1, 2.38, .205, bisagra)
    poner(new THREE.PlaneGeometry(1.7, .36), grabado(placa(s.titulo.toUpperCase(), 700, 148, 76, '#e8e8e8', 10, filo)), 1.1, .9, .2, bisagra)
    for (const x of [.32, 1.88]) poner(new THREE.SphereGeometry(.035, 8, 6), bronce, x, .9, .21, bisagra)
    g.traverse(o => (o.userData.id = s.id)); g.updateMatrixWorld(true)
    return { ...s, i, nivel, g, lado, bisagra, luz, derrame, chapa, tono: new THREE.Color(tono[1]), cerca: 0, frente: g.localToWorld(V(0, 1.7, 2.6)), dentro: g.localToWorld(V(0, 1.7, -.9)) }
  }

  #post() {
    const rt = (m = false) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: m, samples: m ? 4 : 0 })
    this.rt = { a: rt(true), b1: rt(), b2: rt(), c1: rt(), c2: rt() }
    const sh = (f, u) => new THREE.ShaderMaterial({ vertexShader: PLANO, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false })
    this.mBorron = sh(BORRON, { uA: { value: null }, uD: { value: new THREE.Vector2() }, uUmbral: { value: 0 } })
    this.mFinal = sh(FINAL, { uA: { value: null }, uB: { value: null }, uC: { value: null }, uT: this.uT, uTubo: { value: 1 }, uLuz: { value: 0 }, uOscuro: { value: 1 }, uHondo: { value: 0 } })
    this.tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mFinal); this.tri.frustumCulled = false; this.esTri = new THREE.Scene(); this.esTri.add(this.tri); this.camTri = new THREE.Camera()
  }
  #medir() {
    const w = innerWidth, h = innerHeight, k = Math.min(devicePixelRatio, 1.5, 1800 / w) * (this.calidad || 1); this.r.setPixelRatio(k); this.r.setSize(w, h, false)
    const W = w * k | 0, H = h * k | 0; this.rt.a.setSize(W, H); this.rt.b1.setSize(W >> 2, H >> 2); this.rt.b2.setSize(W >> 2, H >> 2); this.rt.c1.setSize(W >> 4, H >> 4); this.rt.c2.setSize(W >> 4, H >> 4)
    this.camara.aspect = w / h; this.camara.updateProjectionMatrix(); for (const p of this.polvo) p.material.uniforms.uAlto.value = H
  }
  #dibujar() {
    const r = this.r, R = this.rt, pasar = (m, dst) => { this.tri.material = m; r.setRenderTarget(dst); r.render(this.esTri, this.camTri) }, u = this.mBorron.uniforms
    r.setRenderTarget(R.a); r.render(this.escena, this.camara)
    const borrar = (a, dst, x, y, um = 0) => { u.uA.value = a.texture; u.uD.value.set(x, y); u.uUmbral.value = um; pasar(this.mBorron, dst) }
    borrar(R.a, R.b1, 1 / R.b1.width, 0, .95); borrar(R.b1, R.b2, 0, 1.4 / R.b1.height); borrar(R.b2, R.b1, 1.6 / R.b1.width, 0); borrar(R.b1, R.c1, 1 / R.c1.width, 0); borrar(R.c1, R.c2, 0, 1.5 / R.c1.height); borrar(R.c2, R.c1, 1.5 / R.c1.width, 0)
    const f = this.mFinal.uniforms; f.uA.value = R.a.texture; f.uB.value = R.b1.texture; f.uC.value = R.c1.texture; f.uTubo.value = this.conTubo?.() === false ? 0 : 1; pasar(this.mFinal, null)
  }

  #controles() {
    const L = this.lienzo; let toque = null
    L.addEventListener('pointerdown', e => { toque = { x: e.clientX, y: e.clientY, d: 0 }; L.setPointerCapture(e.pointerId) })
    L.addEventListener('pointermove', e => {
      this.puntero = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]
      if (!toque) { L.style.cursor = this.#puertaEn(e) ? 'pointer' : 'grab'; return }
      const dx = e.clientX - toque.x, dy = e.clientY - toque.y; toque.d += Math.abs(dx) + Math.abs(dy); toque.x = e.clientX; toque.y = e.clientY; this.#empujar(dy * .045, dx * .012)
    })
    L.addEventListener('pointerup', e => { if (toque && toque.d < 8) { const p = this.#puertaEn(e); if (p) this.ir(p.id) } toque = null })
    L.addEventListener('pointercancel', () => (toque = null))
    let rueda = 0; L.addEventListener('wheel', e => { e.preventDefault(); if (e.shiftKey) { const d = e.deltaY || e.deltaX; if (performance.now() - rueda > 500 && Math.abs(d) > 4) { rueda = performance.now(); this.subir(d < 0 ? 1 : -1) } return } this.#empujar(-e.deltaY * .018, e.deltaX * .006) }, { passive: false })
    addEventListener('keydown', e => { if (!this.activo || e.target.closest?.('input,textarea,select,dialog')) return; const k = e.key.toLowerCase()
      if (k === 'q' || k === 'pageup') { e.preventDefault(); this.subir(1) } else if (k === 'e' || k === 'pagedown') { e.preventDefault(); this.subir(-1) }
      else if (k === 'enter' && this.cercana && !e.target.closest?.('button')) this.ir(this.cercana.id); else if (/^(arrow(up|down|left|right)|[wasd])$/.test(k)) { e.preventDefault(); this.teclas.add(k) } })
    addEventListener('keyup', e => this.teclas.delete(e.key.toLowerCase())); addEventListener('blur', () => this.teclas.clear())
    addEventListener('resize', () => this.activo && this.#medir())
  }
  // subir o bajar un nivel
  subir(d) { this.irANivel(this.nivel + d) }
  irANivel(n) { if (this.viaje) return; this.nivel = clamp(n, 0, 2); this.meta.y = NIVELES[this.nivel] + 2.2; this.alNivel?.(this.nivel) }
  // avanzar (negativo = hacia el fondo) y moverse de lado
  #empujar(dz, dx) { if (this.viaje) return; const z = this.nadadora.position.z; this.meta.z = clamp(clamp(this.meta.z + clamp(dz, -1.3, 1.3), z - 7, z + 7), this.fondo - 1, 2); this.meta.x = clamp(this.meta.x + dx, -3, 3) }
  #puertaEn(e) {
    let x = e.clientX / innerWidth * 2 - 1, y = 1 - e.clientY / innerHeight * 2
    if (this.conTubo?.() !== false) [x, y] = [x * (1 + .018 * y * y), y * (1 + .028 * x * x)]
    const rayo = new THREE.Raycaster(); rayo.setFromCamera(new THREE.Vector2(x, y), this.camara)
    const h = rayo.intersectObjects(this.grupo.children, true)[0]; return h ? this.puertas.find(p => p.id === h.object.userData.id) : null
  }

  async abrir(salas) {
    await Promise.all([this.listo, document.fonts.load('40px Cinta')])
    const firma = JSON.stringify(salas)
    if (firma !== this.firma) {
      this.firma = firma
      this.grupo.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map !== this.resplandor && o.material.map !== this.mugre) o.material.map?.dispose(); o.material.dispose() } }); this.grupo.clear()
      const cuenta = [0, 0, 0]; this.puertas = salas.map((s, i) => this.#puerta(s, i, cuenta[s.nivel ?? 1]++)); this.fondo = Math.min(-2, ...this.puertas.map(p => p.frente.z)); this.#nave()
      for (const p of this.puertas) this.#verFoto(p)
    }
    for (const p of this.puertas) p.bisagra.rotation.y = 0
    const u = this.puertas.find(p => p.id === this.ultima)
    if (u) { this.nadadora.position.copy(u.frente).add(V(-u.lado * .8, .1, .6)); this.meta.copy(this.nadadora.position); this.nivel = u.nivel }
    else { if (!this.puertas.some(p => p.nivel === this.nivel)) this.nivel = this.puertas[0]?.nivel ?? 1; this.nadadora.position.y = this.meta.y = NIVELES[this.nivel] + 2.2 }
    this.alNivel?.(this.nivel)
    this.meta.z = clamp(this.meta.z, this.fondo - 1, 2); this.vel.set(0, 0, 0); this.viaje = null; this.cercana = undefined; this.teclas.clear()
    this.#medir(); this.activo = true; this.entrada = 1
    this.camara.position.copy(this.nadadora.position).add(V(u ? -u.lado * 2 : 0, u ? 1.5 : 5, u ? 6 : 11)); this.mira.copy(this.nadadora.position).add(V(0, 1, -5))
    let antes = performance.now(); cancelAnimationFrame(this.cuadroId)
    let suma = 0, n = 0
    const paso = t => { if (!this.activo) return; this.cuadroId = requestAnimationFrame(paso); const d = (t - antes) / 1000; this.cuadro(clamp(d, 0, .1)); antes = t
      if (document.visibilityState === 'visible' && d < .2) { suma += d; if (++n === 120) { if (suma / n > .024 && (this.calidad || 1) > .55) { this.calidad = (this.calidad || 1) - .2; this.#medir() } suma = n = 0 } } }; this.cuadroId = requestAnimationFrame(paso)
  }
  #verFoto(p) {
    new THREE.TextureLoader().load(p.fotoUrl, tx => {
      tx.colorSpace = THREE.SRGBColorSpace; const a = tx.image.width / tx.image.height, hueco = 2.3 / 4.2
      if (a > hueco) { tx.repeat.x = hueco / a; tx.offset.x = (1 - tx.repeat.x) / 2 } else { tx.repeat.y = a / hueco; tx.offset.y = (1 - tx.repeat.y) / 2 }
      p.foto = tx
    })
  }
  cerrar() { this.activo = false; cancelAnimationFrame(this.cuadroId); if (this.viaje) { this.viaje = null; this.alNadar?.(false) } }

  // Saltarse lo que falta del nado
  llegar() { if (!this.viaje) return; const id = this.viaje.p.id; this.viaje = null; this.activo = false; this.alNadar?.(false); this.alElegir?.(id) }
  // Nadar hasta una puerta, abrirla y entrar
  ir(id) {
    const p = this.puertas.find(x => x.id === id); if (!p || this.viaje) return
    this.ultima = id; this.nivel = p.nivel; this.alNivel?.(this.nivel); const a = this.nadadora.position.clone(), fin = p.frente.clone(), largo = a.distanceTo(fin)
    // si la puerta está cerca, primero toma distancia por el medio de la nave
    const cerca = largo < 11, puntos = cerca ? [a, V(p.lado * -1.4, mezcla(a.y, fin.y, .3) + 1.2, fin.z + 8.5), V(p.lado * -1.8, fin.y + .9, fin.z + 4.5), p.g.localToWorld(V(0, 1.85, 4.6)), fin]
      : [a, a.clone().lerp(fin, .3).add(V(-p.lado * 1.6, 1.3, 0)), a.clone().lerp(fin, .72).add(V(-p.lado * 1.1, .5, 0)), p.g.localToWorld(V(0, 1.85, 4.6)), fin]
    this.viaje = { p, curva: new THREE.CatmullRomCurve3(puntos, false, 'centripetal'), t: 0, dura: clamp(largo / 4.2, 4.5, 8), fase: 'nada' }
    this.alNadar?.(true); this.alCerca?.(null)
  }

  #mover(dt, rapidez) {
    const H = this.huesos, v = this.viaje, abre = v && v.fase !== 'nada'
    this.nado = mezcla(this.nado || 0, abre ? 0 : clamp(rapidez / 3, 0, 1), acerca(3, dt))
    const k = this.nado; this.fase += dt * mezcla(1.5, 4.6, k); const f = this.fase
    const golpe = Math.floor(f / PI); if (golpe !== this.golpeAnt) { this.golpeAnt = golpe; if (k > .25) this.alBrazada?.(k) }
    this.cuerpo.rotation.x = mezcla(abre ? .14 : .55, PI / 2, suave(k * 1.25))
    this.cuerpo.position.y = Math.sin(f * 2) * .05 * k + Math.sin(this.uT.value * 1.1) * .07 * (1 - k)
    this.cuerpo.rotation.z = Math.sin(f) * .28 * k
    for (const [lado, s, des] of [['I', 1, 0], ['D', -1, PI]]) {
      const b = H['brazo' + lado], ab = H['antebrazo' + lado], pi = H['pierna' + lado], ca = H['canilla' + lado]; if (!b) continue
      const giro = (((f + des) % (PI * 2)) + PI * 2) % (PI * 2), crol = clamp((k - .25) / .4, 0, 1), estira = abre && lado === 'D'
      // brazada: el ángulo en reposo y el del crol se mezclan por el camino más corto
      const reposo = .3 * Math.sin(f + des), meta = estira ? -PI * .52 : reposo + Math.atan2(Math.sin(giro - reposo), Math.cos(giro - reposo)) * crol
      b.rotation.x += Math.atan2(Math.sin(meta - b.rotation.x), Math.cos(meta - b.rotation.x)) * acerca(estira ? 5 : 22, dt)
      b.rotation.z = s * (estira ? .05 : mezcla(.8 + .3 * Math.sin(f), .12, crol))
      ab.rotation.x = mezcla(ab.rotation.x, estira ? -.12 : -(.2 + mezcla(.55 + .25 * Math.cos(f + des), 1.1 * Math.max(0, Math.sin(giro)), crol)), acerca(14, dt))
      pi.rotation.x = Math.sin(f * mezcla(1.3, 2.7, k) + des) * mezcla(.26, .34, k) - .08 * (1 - k)
      ca.rotation.x = .25 + Math.sin(f * mezcla(1.3, 2.7, k) + des - 1) * .24
    }
    if (H.cabeza) { H.cabeza.rotation.x = -1 * suave(k * 1.25); H.cabeza.rotation.y = Math.sin(f) * .32 * k }
    // el pelo flota: se abre y ondea quieta, y se estira hacia atrás al nadar
    const t = this.uT.value
    for (const p of this.pelo) { p.o.rotation.x = mezcla((p.t ? .24 : .5) + Math.sin(t * 1.5 + p.k * 1.3 + p.t * 1.1) * .2, (p.t ? .03 : .2) + Math.sin(t * 7 - p.t * 1.4 + p.k) * .11, k); p.o.rotation.z = Math.sin(t * 1.1 + p.k * .7 + p.t) * mezcla(.08, .04, k) + (p.t ? 0 : (p.k === 0 || p.k === 3 ? -.05 : p.k === 1 ? 0 : .05)) }
  }
  // La nadadora se orienta hacia donde va, con peso: gira despacio y se ladea en las curvas
  #orientar(dir, dt, k) {
    if (dir.lengthSq() < 1e-5) return
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(dir, V(), V(0, 1, 0)))
    this.nadadora.quaternion.slerp(q, acerca(k, dt))
  }

  cuadro(dt) {
    if (!this.puertas) return
    this.uT.value += dt; const t = this.uT.value, v = this.viaje, N = this.nadadora, C = this.camara, f = this.mFinal.uniforms, antes = N.position.clone(), angosta = C.aspect < 1
    this.entrada = Math.max(0, (this.entrada || 0) - dt * .7); let luz = 0, oscuro = this.entrada
    const camara = V(), mira = V(); let kc = 2.2, km = 3, fov = angosta ? 70 : 56
    if (!v) {
      const tec = x => this.teclas.has(x) ? 1 : 0, ava = tec('arrowup') + tec('w') - tec('arrowdown') - tec('s'), lat = tec('arrowright') + tec('d') - tec('arrowleft') - tec('a')
      if (ava || lat) this.#empujar(-ava * dt * 7, lat * dt * 4)
      // inercia: un resorte amortiguado la arrastra hacia donde se la guía
      const meta = this.meta.clone(); meta.y = NIVELES[this.nivel] + 2.2 + Math.sin(t * .8) * .18
      this.vel.addScaledVector(meta.sub(N.position), 7 * dt).multiplyScalar(Math.exp(-4.6 * dt)); N.position.addScaledVector(this.vel, dt)
      const rap = this.vel.length(), dir = rap > .35 ? this.vel.clone().normalize() : V(Math.sin(t * .23) * .25, 0, -1)
      this.#orientar(dir, dt, rap > .35 ? 4 : 1.2)
      const p = this.puntero || [0, 0]
      const mano = this.mano ||= [0, 0]; mano[0] = mezcla(mano[0], p[0], acerca(2, dt)); mano[1] = mezcla(mano[1], p[1], acerca(2, dt)); kc = 3; km = 3.6
      camara.set(N.position.x * .55 + mano[0] * .65 + Math.sin(t * .17) * .25, N.position.y + 1.45 - mano[1] * .4, N.position.z + (angosta ? 7 : 4.9) + Math.min(rap, 6) * .35)
      mira.set(N.position.x * .8 + mano[0] * .3, N.position.y + .55, N.position.z - 4.5); fov += Math.min(rap, 6) * .8
      let cercana = null, mejor = 6.5; for (const q of this.puertas) { const d = Math.abs(N.position.z - q.frente.z) + Math.abs(N.position.x - q.frente.x) * .25 + Math.abs(N.position.y - q.frente.y) * 1.5; if (d < mejor) { mejor = d; cercana = q } }
      if (cercana !== this.cercana) { this.cercana = cercana; this.alCerca?.(cercana) }
    } else if (v.fase === 'nada') {
      v.t += dt; const u = suave(v.t / v.dura); v.curva.getPointAt(u, N.position)
      this.#orientar(u < .93 ? v.curva.getTangentAt(Math.min(1, u + .04)) : v.p.dentro.clone().sub(N.position).setY(0).normalize(), dt, 6)
      // tres planos encadenados: de costado, por detrás y, al llegar, por encima del hombro
      const lat = V(-v.p.lado * mezcla(1.9, 1.1, u), mezcla(.7, 1.2, u), mezcla(3.3, 3.9, Math.sin(u * PI)))
      camara.copy(N.position).add(lat); mira.copy(N.position).lerp(v.p.dentro, suave((u - .45) / .55) * .65); mira.y += .35; kc = 6; km = 9; fov += Math.sin(u * PI) * 5
      if (v.t >= v.dura) { v.fase = 'abre'; v.t = 0; this.alNadar?.(false); this.alAbrir?.() }
    } else {
      this.#orientar(v.p.dentro.clone().sub(N.position).setY(0).normalize(), dt, 3)
      if (v.fase === 'abre') {
        v.t += dt; const a = suave((v.t - .7) / 1.7); v.p.bisagra.rotation.y = 1.9 * a
        camara.copy(v.p.g.localToWorld(V(v.p.lado * 1.7, 2.5, mezcla(6.4, 5, a)))); mira.copy(v.p.g.localToWorld(V(0, 2, -.3))); kc = 2.4; fov -= 4 * a; luz = a * a * .08
        if (v.t > 2.7) { v.fase = 'entra'; v.t = 0 }
      } else {
        v.t += dt; const a = suave(v.t / 1.7); N.position.lerp(v.p.dentro, acerca(2.6, dt))
        camara.copy(v.p.g.localToWorld(V(0, 2, mezcla(3.6, .35, a)))); mira.copy(v.p.g.localToWorld(V(0, 1.9, -3))); kc = km = 4.5; fov += a * 16; luz = .08 + a * a * .75
        if (v.t > 1.8) { const id = v.p.id; this.viaje = null; this.activo = false; f.uLuz.value = 1.2; this.#dibujar(); this.alElegir?.(id); return }
      }
    }
    C.position.lerp(camara, acerca(kc, dt)); this.mira.lerp(mira, acerca(km, dt)); C.lookAt(this.mira)
    C.rotateZ(Math.sin(t * .31) * .006 - this.vel.x * .003)                         // la cámara flota
    C.fov = mezcla(C.fov, fov, acerca(3, dt)); C.updateProjectionMatrix()
    const rapidez = N.position.distanceTo(antes) / Math.max(dt, 1e-4); this.#mover(dt, rapidez)
    this.contra.position.copy(N.position).add(V(.8, 1.4, -1.8)); this.clave.position.copy(C.position).lerp(N.position, .62).add(V(-.9, .9, 0))
    // las puertas cercanas se encienden
    const orden = [...this.puertas].sort((a, b) => a.frente.distanceToSquared(N.position) - b.frente.distanceToSquared(N.position))
    this.luces.forEach((l, i) => { const p = orden[i]; if (!p) return void (l.intensity = 0); l.position.copy(p.g.localToWorld(V(0, 2.2, 1.1))); l.color.copy(p.tono); l.intensity = 9 + p.cerca * 8 + p.bisagra.rotation.y * 5 })
    for (const p of this.puertas) {
      p.cerca = mezcla(p.cerca, p === this.cercana || v?.p === p ? 1 : 0, acerca(3, dt))
      const abierta = p.bisagra.rotation.y / 1.9, m = p.luz.material
      if (abierta > .02 && p.foto) { m.map = p.foto; m.color.setScalar(mezcla(1.25, .92, abierta)) }
      else { m.map = this.resplandor; m.color.copy(p.tono).multiplyScalar(1.6 + p.cerca * .7 + Math.sin(t * 1.7 + p.i) * .06) }
      p.derrame.material.uniforms.uK.value = .16 + p.cerca * .22 + abierta * .6
      p.chapa.material.color.setScalar(.75 + p.cerca * .25)
    }
    this.#nadarPeces(dt)
    // burbujas que deja al nadar
    const est = this.estela.userData, pos = this.estela.geometry.attributes.position
    est.resto += dt * Math.min(rapidez, 8) * 9
    while (est.resto > 1) { est.resto--; const b = N.localToWorld(V((Math.random() - .5) * .35, (Math.random() - .5) * .3, -.7 - Math.random() * .5)); pos.setXYZ(est.i = (est.i + 1) % pos.count, b.x, b.y, b.z) }
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) > -50) { pos.setY(i, pos.getY(i) + dt * (.35 + (i % 7) * .05)); pos.setX(i, pos.getX(i) + Math.sin(t * 3 + i) * dt * .12); if (pos.getY(i) > 17) pos.setY(i, -99) }
    pos.needsUpdate = true
    this.haces.forEach((h, i) => { h.rotation.z = .22 + Math.sin(t * .2 + i) * .05 })
    // arriba entra el sol; abajo el agua se cierra y oscurece
    const alto = clamp((C.position.y + 4.4) / 16, 0, 1)
    this.escena.background.setHex(0x01050b).lerp(this.tmpColor ||= new THREE.Color(0x102f3e), alto * alto); this.escena.fog.color.copy(this.escena.background); this.uNiebla.value.copy(this.escena.background)
    this.escena.fog.density = this.uDens.value = mezcla(.056, .03, alto); this.cielo.intensity = mezcla(.5, 1.15, alto); this.sol.intensity = mezcla(.4, 1.25, alto); this.uSol.value = mezcla(.15, .8, alto); f.uHondo.value = 1 - alto
    f.uLuz.value = luz; f.uOscuro.value = oscuro
    this.#dibujar()
  }
}
