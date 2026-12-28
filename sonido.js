// Todo el sonido ambiente es sintetizado aquí mismo; solo las voces grabadas son reales
let c, maestro, viaje, activo = true, A, ambLugar = null, amb = null, ambAct = false, ambBaja = false, cl = null, climaEst = null, climaSi = true
const filtro = (t, f, q = .7) => { const n = c.createBiquadFilter(); n.type = t; n.frequency.value = f; n.Q.value = q; return n }
const cadena = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0] }
const gan = v => { const g = c.createGain(); g.gain.value = v; return g }
export function encender() { if (c) { c.resume(); return } c = new (window.AudioContext || webkitAudioContext)(); maestro = gan(activo ? 1 : 0); maestro.connect(c.destination); A = gan(0); A.connect(maestro); hacerEco(); aplicarA(); nave(naveNivel); ambiente(ambLugar); climaSonido(climaEst) }
export const silencio = si => { activo = !si; if (c) maestro.gain.setTargetAtTime(si ? 0 : 1, c.currentTime, .05) }
function golpe(f, dur, vol, tipo, q, cuando = 0) { if (!c) return; const t = c.currentTime + cuando, o = c.createOscillator(), g = gan(0); o.type = 'triangle'; o.frequency.setValueAtTime(f * .5, t); o.frequency.exponentialRampToValueAtTime(f * .2, t + dur); g.gain.setValueAtTime(vol * .3, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(maestro); o.start(t); o.stop(t + dur + .02) }
export const clic = () => { golpe(1500, .05, .5); golpe(420, .09, .5, 'bandpass', 2, .06) }
// Sin ruido de fondo: el ambiente vuelve en la fase de lugares. La nieve ya no suena.
export const nieve = () => {}
export function disco(n) { for (let i = 0; i <= n; i++) golpe(2300, .025, .22, 'bandpass', 3, .15 + i * .075) }
// Tono de línea (425 Hz) al descolgar un teléfono que todavía no tiene relato
let linea
export function tono(si) {
  if (linea) { linea.g.gain.setTargetAtTime(0, c.currentTime, .03); linea.o.stop(c.currentTime + .2); linea = null }
  if (!si || !c) return; const o = c.createOscillator(), g = gan(0); o.frequency.value = 425; cadena(o, g, maestro); g.gain.setTargetAtTime(.07, c.currentTime + .3, .05); o.start(); linea = { o, g }
}
export function timbre() { if (!c) return; const t = c.currentTime, g = gan(0), am = gan(.5), l = c.createOscillator(); l.frequency.value = 21; l.type = 'square'; cadena(l, gan(.5), am.gain); for (const f of [1180, 1490, 2960]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(am); o.start(t); o.stop(t + 1.3) } cadena(am, g, maestro); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .02); g.gain.setValueAtTime(.07, t + .95); g.gain.exponentialRampToValueAtTime(.0001, t + 1.25); l.start(t); l.stop(t + 1.3) }
// Viaje: motor grave o pasos sueltos. Nada de ruido continuo.
export function andar(v) {
  parar(); if (!c) return; const g = gan(0); g.connect(maestro); g.gain.setTargetAtTime(1, c.currentTime, .3); const nodos = []; let reloj
  if (v === 'gol' || v === 'kombi' || v === 'colectivo') { const o = c.createOscillator(); o.type = 'triangle'; const f = v === 'gol' ? 62 : v === 'kombi' ? 46 : 38; o.frequency.setValueAtTime(f * .6, c.currentTime); o.frequency.linearRampToValueAtTime(f, c.currentTime + 3); cadena(o, filtro('lowpass', 200), gan(.09), g); o.start(); nodos.push(o) }
  else {
    const PASOS = { sulky: [[0, .13, .30, .43], 620, 820], carreta: [[0, .36, .72, 1.05], 1450, 260], tren: [[0, .14, .46, .60], 900, 170], pie: [[0, .55], 1100, 190], nadar: [[0], 1500, 0], bici: [[0], 2600, 0] }
    const [p, T, f] = PASOS[v] || PASOS.carreta
    const paso = v === 'nadar' ? () => burbuja(g) : v === 'bici' ? () => { campanita(g, 2100, .05, 0); campanita(g, 2100, .05, .16) } : () => p.forEach(x => toc(g, f, x))
    paso(); reloj = setInterval(paso, T)
  }
  viaje = { g, nodos, reloj }
}
// Golpecito con tono (cascos, pasos, ruedas sobre las vías)
function toc(out, f, cuando) { const t = c.currentTime + cuando, o = c.createOscillator(), g = gan(0); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .45, t + .09); g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.0001, t + .1); o.connect(g); g.connect(out); o.start(t); o.stop(t + .12) }
function burbuja(out) { for (let i = 0; i < 4; i++) { const t = c.currentTime + Math.random() * 1.2, o = c.createOscillator(), g = gan(0), f = 280 + Math.random() * 300; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.4, t + .12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + .16); o.connect(g); g.connect(out); o.start(t); o.stop(t + .18) } }
function campanita(out, f, vol, cuando) { if (!c) return; const t = c.currentTime + cuando, o = c.createOscillator(), g = gan(0); o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .9); o.connect(g); g.connect(out); o.start(t); o.stop(t + 1) }
export function parar() { if (!viaje) return; const v = viaje; viaje = null; clearInterval(v.reloj); v.g.gain.setTargetAtTime(0, c.currentTime, .15); setTimeout(() => v.nodos.forEach(n => n.stop()), 900) }
export function porTelefono(el) { if (!c) return; cadena(c.createMediaElementSource(el), filtro('highpass', 320), filtro('lowpass', 3600), gan(1), maestro) }

// ---------- Ambiente por lugar (fase 3): todo sintetizado, en bucle suave ----------
const rnd = (a, b) => a + Math.random() * (b - a)
function aplicarA() { if (c) A.gain.setTargetAtTime(!ambAct ? 0 : ambBaja ? .22 : 1, c.currentTime, .4) }
// Repite una acción en un intervalo aleatorio; devuelve cómo pararla
function cada(min, max, fn, tim) { let id; const paso = () => { fn(); id = setTimeout(paso, rnd(min, max) * 1000) }; id = setTimeout(paso, rnd(0, max) * 1000); tim.push({ parar: () => clearTimeout(id) }) }
// Pájaro: pocos chirridos con barrido de tono
function pajaros(out, f0, n) { if (!c) return; const t = c.currentTime; for (let i = 0; i < n; i++) { const s = t + i * rnd(.13, .25), f = f0 * rnd(.9, 1.15), o = c.createOscillator(), g = gan(0); o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(f * 1.35, s + .09); o.frequency.exponentialRampToValueAtTime(f * 1.1, s + .16); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.03, s + .02); g.gain.exponentialRampToValueAtTime(.0001, s + .18); o.connect(g); g.connect(out); o.start(s); o.stop(s + .2) } }
// Gaviota: grito largo y bajo
function gaviota(out) { if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = gan(0); o.frequency.setValueAtTime(1300, t); o.frequency.linearRampToValueAtTime(2000, t + .35); o.frequency.linearRampToValueAtTime(1500, t + .9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.025, t + .15); g.gain.linearRampToValueAtTime(0, t + 1.0); o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.05) }
// Grillo: tres chirridos cortos y agudos
function grillo(out) { if (!c) return; for (let i = 0; i < 3; i++) { const t = c.currentTime + i * .07, o = c.createOscillator(), g = gan(0); o.frequency.value = 4200; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.012, t + .008); g.gain.linearRampToValueAtTime(0, t + .04); o.connect(g); g.connect(out); o.start(t); o.stop(t + .05) } }
const NOTAS = [523, 659, 784, 988]
const AMBIENTES = {
  costa(out, n, tim) { cada(9, 20, () => gaviota(out), tim) },
  campo(out, n, tim) { cada(5, 13, () => pajaros(out, rnd(3000, 3800), 2 + Math.floor(rnd(0, 3))), tim) },
  monte(out, n, tim) { cada(3, 9, () => pajaros(out, rnd(2400, 3000), 3 + Math.floor(rnd(0, 3))), tim) },
  ciudad(out, n, tim) { cada(10, 22, () => campanita(out, NOTAS[Math.floor(rnd(0, 4))], .03, 0), tim) },
  interior(out, n, tim) { cada(1, 1, () => toc(out, 1400, 0), tim) },
  noche(out, n, tim) { cada(.8, 2.2, () => grillo(out), tim) },
}
// Cambia el ambiente del lugar; sin lugar, silencio. Con cruce suave.
export function ambiente(lugar) {
  ambLugar = lugar || null; if (!c) return
  if ((amb?.lugar || null) === ambLugar) return
  if (amb) cortar(amb); amb = null
  const construir = AMBIENTES[ambLugar]; if (!construir) return
  const nodos = [], tim = [], g = gan(0); g.connect(A); construir(g, nodos, tim); g.gain.setTargetAtTime(1, c.currentTime, 1.5)
  amb = { lugar: ambLugar, nodos, tim, g }
}
function cortar(a) { a.tim.forEach(t => t.parar()); a.g.gain.setTargetAtTime(0, c.currentTime, .6); setTimeout(() => { a.nodos.forEach(n => { try { n.stop() } catch {} }); a.g.disconnect() }, 2500) }
// Botón de ambiente sí/no, sin tocar las voces ni los vehículos
export function ambienteSonido(si) { ambAct = si; aplicarA() }
// Baja el ambiente mientras suena un relato
export function bajar(si) { ambBaja = si; aplicarA() }

// Clima en el sonido: gotas sueltas, campanitas de viento y grillos de noche. Va por el bus de ambiente.
export function climaSonido(est) {
  climaEst = est; if (!c) return
  if (cl) cortar(cl); cl = null
  if (!est || !climaSi) return
  const nodos = [], tim = [], g = gan(0); g.connect(A)
  if (est.viento > .6) cada(6, 16, () => { for (let i = 0; i < 3; i++) campanita(g, NOTAS[Math.floor(rnd(0, 4))] * 2, .015, i * .22) }, tim)
  if (est.lluvia > .05) cada(.12, .4, () => campanita(g, rnd(1300, 2600), .008 * est.lluvia, 0), tim)
  if (est.noche > .5) cada(.8, 2.2, () => grillo(g), tim)
  g.gain.setTargetAtTime(1, c.currentTime, 1.5)
  cl = { nodos, tim, g }
}
export function climaOn(si) { climaSi = si; if (!si && cl) { cortar(cl); cl = null } else if (si) climaSonido(climaEst) }

// ---------- La nave bajo el agua: todo con tonos y un eco, sin ruido de fondo ----------
let eco = null, naveNivel = null, naveNodo = null
function hacerEco() { eco = gan(1); const d = c.createDelay(1), lp = filtro('lowpass', 1500), vuelta = gan(.36); d.delayTime.value = .43; eco.connect(maestro); eco.connect(d); d.connect(lp); lp.connect(vuelta); vuelta.connect(d); lp.connect(maestro) }
// una voz sintética: de f0 a f1, con entrada y salida suaves
function voz(f0, f1, dur, vol, { tipo = 'sine', cuando = 0, ataque = .02, out = eco } = {}) {
  if (!c) return; const t = c.currentTime + cuando, o = c.createOscillator(), g = gan(0); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05)
}
export function burbujas(n = 4, out) { for (let i = 0; i < n; i++) { const f = rnd(260, 720); voz(f, f * rnd(1.8, 2.8), rnd(.07, .16), rnd(.015, .045), { cuando: rnd(0, .9), ataque: .012, out: out || eco }) } }
// brazada: un empuje grave de agua y unas burbujas que se escapan
export function brazada(fuerza = 1) { voz(rnd(150, 190), 60, .42, .07 * fuerza, { ataque: .12 }); voz(rnd(90, 110), 45, .5, .05 * fuerza, { tipo: 'triangle', ataque: .16 }); if (Math.random() < .7) burbujas(2 + Math.floor(rnd(0, 3))) }
// puerta: el picaporte, la madera que cruje y la luz que entra
export function puerta() {
  voz(620, 210, .09, .14, { tipo: 'triangle', ataque: .004 }); voz(380, 120, .14, .12, { tipo: 'triangle', cuando: .12, ataque: .004 })
  for (let i = 0; i < 7; i++) voz(rnd(84, 118), rnd(96, 150), .34, .03, { tipo: 'sawtooth', cuando: .5 + i * .17, ataque: .08 })
  for (const [i, f] of [262, 330, 392, 523, 659].entries()) voz(f, f * 1.004, 3.2, .022, { cuando: 1 + i * .14, ataque: .7 })
  burbujas(12)
}
// cruzar el umbral: sube al entrar, baja al salir
export function cruzar(sentido = 1) { const [a, b] = sentido > 0 ? [110, 660] : [520, 90]; voz(a, b, 1.3, .06, { ataque: .35 }); voz(a * 1.5, b * 1.5, 1.3, .03, { ataque: .45 }); burbujas(8) }
export function cambiarNivel(d) { const [a, b] = d > 0 ? [150, 420] : [330, 80]; voz(a, b, 1.1, .05, { ataque: .2 }); burbujas(7) }
export function cercaPuerta() { voz(784, 784, .9, .016, { ataque: .06 }); voz(1175, 1175, .7, .008, { cuando: .08 }) }
// Ambiente de la nave según la profundidad (0 fondo, 1 medias, 2 superficie). null lo apaga.
export function nave(nivel) {
  naveNivel = nivel; if (!c) return
  if (naveNodo?.nivel === nivel) return
  if (naveNodo) cortar(naveNodo); naveNodo = null; if (nivel == null) return
  const nodos = [], tim = [], g = gan(0), aEco = gan(.6); g.connect(A); g.connect(aEco); aEco.connect(eco); nodos.push({ stop: () => aEco.disconnect() })
  const fondo = (f, vol, periodo) => { const o = c.createOscillator(), v = gan(vol), l = c.createOscillator(), p = gan(vol * .6); o.frequency.value = f; l.frequency.value = 1 / periodo; l.connect(p); p.connect(v.gain); o.connect(v); v.connect(g); o.start(); l.start(); nodos.push(o, l) }
  if (nivel === 0) { fondo(55, .05, 9); fondo(82.6, .03, 13); cada(9, 18, () => { const f = rnd(130, 210); voz(f, f * rnd(.55, 1.6), rnd(2, 3.4), .045, { ataque: .8, out: g }) }, tim); cada(5, 10, () => burbujas(3, g), tim) }
  else if (nivel === 1) { fondo(98, .024, 11); cada(2.5, 6, () => burbujas(2 + Math.floor(rnd(0, 3)), g), tim); cada(8, 15, () => { const f = [294, 330, 392][Math.floor(rnd(0, 3))]; voz(f, f * .99, 2.4, .02, { ataque: .9, out: g }) }, tim) }
  else { cada(.9, 2.6, () => { const f = rnd(900, 2100); voz(f, f * .82, .28, .018, { ataque: .005, out: g }) }, tim); cada(3, 7, () => { for (const [i, f] of [1047, 1319, 1568].entries()) voz(f, f, 1.2, .009, { cuando: i * .16, out: g }) }, tim); cada(4, 8, () => burbujas(5, g), tim) }
  g.gain.setTargetAtTime(1, c.currentTime, 1.2)
  naveNodo = { nivel, nodos, tim, g }
}
