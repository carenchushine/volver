// Todo el sonido ambiente es sintetizado aquí mismo; solo las voces grabadas son reales
let c, maestro, soplo, viaje, activo = true
const ruido = () => { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b }
let R
const filtro = (t, f, q = .7) => { const n = c.createBiquadFilter(); n.type = t; n.frequency.value = f; n.Q.value = q; return n }
const cadena = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0] }
const gan = v => { const g = c.createGain(); g.gain.value = v; return g }
const bucle = () => { const s = c.createBufferSource(); s.buffer = R; s.loop = true; s.loopStart = Math.random(); s.start(); return s }
export function encender() { if (c) { c.resume(); return } c = new (window.AudioContext || webkitAudioContext)(); R = ruido(); maestro = gan(activo ? 1 : 0); maestro.connect(c.destination); soplo = gan(.010); cadena(bucle(), filtro('bandpass', 3800, .4), soplo, maestro); cadena(bucle(), filtro('lowpass', 90), gan(.05), maestro) }
export const silencio = si => { activo = !si; if (c) maestro.gain.setTargetAtTime(si ? 0 : 1, c.currentTime, .05) }
function golpe(f, dur, vol, tipo = 'bandpass', q = 1.2, cuando = 0) { if (!c) return; const t = c.currentTime + cuando, s = c.createBufferSource(), g = gan(0); s.buffer = R; cadena(s, filtro(tipo, f, q), g, maestro); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.start(t, Math.random(), dur + .05) }
export const clic = () => { golpe(1500, .05, .5); golpe(420, .09, .5, 'bandpass', 2, .06) }
export const nieve = (d = .5, v = .16) => golpe(2600, d, v, 'highpass', .5)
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
