// Todo el sonido ambiente es sintetizado aquí mismo; solo las voces grabadas son reales
let c, maestro, viaje, activo = true, A, ambLugar = null, amb = null, ambAct = true, ambBaja = false
const ruido = () => { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b }
let R
const filtro = (t, f, q = .7) => { const n = c.createBiquadFilter(); n.type = t; n.frequency.value = f; n.Q.value = q; return n }
const cadena = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0] }
const gan = v => { const g = c.createGain(); g.gain.value = v; return g }
const bucle = () => { const s = c.createBufferSource(); s.buffer = R; s.loop = true; s.loopStart = Math.random(); s.start(); return s }
export function encender() { if (c) { c.resume(); return } c = new (window.AudioContext || webkitAudioContext)(); R = ruido(); maestro = gan(activo ? 1 : 0); maestro.connect(c.destination); A = gan(0); A.connect(maestro); aplicarA(); ambiente(ambLugar) }
export const silencio = si => { activo = !si; if (c) maestro.gain.setTargetAtTime(si ? 0 : 1, c.currentTime, .05) }
function golpe(f, dur, vol, tipo = 'bandpass', q = 1.2, cuando = 0) { if (!c) return; const t = c.currentTime + cuando, s = c.createBufferSource(), g = gan(0); s.buffer = R; cadena(s, filtro(tipo, f, q), g, maestro); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.start(t, Math.random(), dur + .05) }
export const clic = () => { golpe(1500, .05, .5); golpe(420, .09, .5, 'bandpass', 2, .06) }
// Sin ruido de fondo: el ambiente vuelve en la fase de lugares. La nieve ya no suena.
export const nieve = () => {}
export function disco(n) { for (let i = 0; i <= n; i++) golpe(2300, .025, .22, 'bandpass', 3, .15 + i * .075) }
export function timbre() { if (!c) return; const t = c.currentTime, g = gan(0), am = gan(.5), l = c.createOscillator(); l.frequency.value = 21; l.type = 'square'; cadena(l, gan(.5), am.gain); for (const f of [1180, 1490, 2960]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(am); o.start(t); o.stop(t + 1.3) } cadena(am, g, maestro); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .02); g.gain.setValueAtTime(.07, t + .95); g.gain.exponentialRampToValueAtTime(.0001, t + 1.25); l.start(t); l.stop(t + 1.3) }
export function andar(v) {
  parar(); if (!c) return; const g = gan(0); g.connect(maestro); g.gain.setTargetAtTime(1, c.currentTime, .3); const nodos = []; let reloj
  if (v === 'gol' || v === 'kombi') { const o = c.createOscillator(); o.type = 'sawtooth'; const f = v === 'gol' ? 62 : 44; o.frequency.setValueAtTime(f * .6, c.currentTime); o.frequency.linearRampToValueAtTime(f, c.currentTime + 3); cadena(o, filtro('lowpass', 240), gan(.12), g); o.start(); const b = bucle(); cadena(b, filtro('lowpass', 520), gan(.10), g); nodos.push(o, b) }
  else { const b = bucle(); cadena(b, filtro('lowpass', 260), gan(.10), g); nodos.push(b); const p = v === 'sulky' ? [0, .13, .30, .43] : [0, .36, .72, 1.05], T = v === 'sulky' ? 620 : 1450; const paso = () => p.forEach((x, i) => golpe(v === 'sulky' ? 900 - i * 90 : 300, .07, .28, 'bandpass', 3.5, x)); paso(); reloj = setInterval(paso, T) }
  viaje = { g, nodos, reloj }
}
export function parar() { if (!viaje) return; const v = viaje; viaje = null; clearInterval(v.reloj); v.g.gain.setTargetAtTime(0, c.currentTime, .15); setTimeout(() => v.nodos.forEach(n => n.stop()), 900) }
export function porTelefono(el) { if (!c) return; cadena(c.createMediaElementSource(el), filtro('highpass', 320), filtro('peaking', 1700, .8), filtro('lowpass', 3600), gan(1.5), maestro) }

// ---------- Ambiente por lugar (fase 3): todo sintetizado, en bucle suave ----------
const rnd = (a, b) => a + Math.random() * (b - a)
function aplicarA() { if (c) A.gain.setTargetAtTime(!ambAct ? 0 : ambBaja ? .22 : 1, c.currentTime, .4) }
// Cama de ruido filtrado en bucle. Devuelve el control de volumen.
function cama(tipo, f, q, vol, out, nodos) { const b = bucle(), g = gan(vol); cadena(b, filtro(tipo, f, q), g, out); nodos.push(b); return g }
// Oscilación lenta del volumen (viento que va y viene, grillos a su ritmo)
function vaiven(param, base, prof, periodo, nodos) { const o = c.createOscillator(), d = gan(prof); o.frequency.value = 1 / periodo; o.connect(d); d.connect(param); o.start(); nodos.push(o); param.value = base }
// Repite una acción en un intervalo aleatorio; devuelve cómo pararla
function cada(min, max, fn, tim) { let id; const paso = () => { fn(); id = setTimeout(paso, rnd(min, max) * 1000) }; id = setTimeout(paso, rnd(0, max) * 1000); tim.push({ parar: () => clearTimeout(id) }) }
// Un pulso corto de ruido (reloj, paso lejano)
function pulso(f, dur, vol, tipo, q, out) { if (!c) return; const t = c.currentTime, s = c.createBufferSource(), g = gan(0); s.buffer = R; cadena(s, filtro(tipo, f, q), g, out); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.start(t, Math.random(), dur + .05) }
// Pájaro: pocos chirridos con barrido de tono
function pajaros(out, f0, n) { if (!c) return; const t = c.currentTime; for (let i = 0; i < n; i++) { const s = t + i * rnd(.13, .25), f = f0 * rnd(.9, 1.15), o = c.createOscillator(), g = gan(0); o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(f * 1.35, s + .09); o.frequency.exponentialRampToValueAtTime(f * 1.1, s + .16); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.03, s + .02); g.gain.exponentialRampToValueAtTime(.0001, s + .18); o.connect(g); g.connect(out); o.start(s); o.stop(s + .2) } }
// Gaviota: grito largo y bajo
function gaviota(out) { if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = gan(0); o.frequency.setValueAtTime(1300, t); o.frequency.linearRampToValueAtTime(2000, t + .35); o.frequency.linearRampToValueAtTime(1500, t + .9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.025, t + .15); g.gain.linearRampToValueAtTime(0, t + 1.0); o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.05) }
// Auto que pasa: ruido que sube de tono al acercarse y se aleja
function pasa(out) { if (!c) return; const b = bucle(), f = filtro('bandpass', 280, 1.3), g = gan(0), t = c.currentTime; cadena(b, f, g, out); f.frequency.setValueAtTime(280, t); f.frequency.exponentialRampToValueAtTime(1100, t + 3.5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + 1.6); g.gain.linearRampToValueAtTime(0, t + 3.6); setTimeout(() => { try { b.stop() } catch {} }, 4000) }
const AMBIENTES = {
  costa(out, n, tim) { const v = cama('bandpass', 700, .6, .08, out, n); vaiven(v.gain, .08, .06, 11, n); cama('lowpass', 260, .7, .05, out, n); cada(18, 40, () => gaviota(out), tim) },
  campo(out, n, tim) { const v = cama('bandpass', 1400, .6, .07, out, n); vaiven(v.gain, .07, .04, 7, n); cada(3, 9, () => pajaros(out, rnd(3000, 3800), 2 + Math.floor(rnd(0, 3))), tim) },
  monte(out, n, tim) { const v = cama('bandpass', 650, .7, .08, out, n); vaiven(v.gain, .08, .05, 6, n); cada(2, 6, () => pajaros(out, rnd(2400, 3000), 3 + Math.floor(rnd(0, 3))), tim); cada(12, 25, () => pajaros(out, 3600, 5), tim) },
  ciudad(out, n, tim) { const v = cama('lowpass', 380, .5, .06, out, n); vaiven(v.gain, .06, .03, 9, n); const z = c.createOscillator(), zg = gan(.012); z.frequency.value = 58; z.connect(zg); zg.connect(out); z.start(); n.push(z); cada(6, 16, () => pasa(out), tim) },
  interior(out, n, tim) { cama('lowpass', 150, .6, .035, out, n); cada(1, 1, () => pulso(2700, .015, .035, 'highpass', 1, out), tim) },
  noche(out, n, tim) { const g1 = cama('bandpass', 4300, 22, .02, out, n); vaiven(g1.gain, .02, .018, 1 / 16, n); const g2 = cama('bandpass', 3800, 20, .015, out, n); vaiven(g2.gain, .015, .013, 1 / 13, n); const v = cama('lowpass', 300, .6, .04, out, n); vaiven(v.gain, .04, .03, 14, n) },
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
