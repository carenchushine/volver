// Clima procedural por recuerdo: sale del perfil de la región (y de la provincia, si hay), con una semilla fija por recuerdo.
// No usa internet ni APIs: siempre da lo mismo para la misma foto.
import { REGIONES, PROVINCIAS } from './regiones.mjs'
const semilla = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
const azar = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
// Devuelve { estado, nubes, lluvia, niebla, viento, noche, sol } con valores de 0 a 1, o null si la región no tiene clima.
export function climaDe(region, provincia, id) {
  const base = REGIONES[region]?.clima; if (!base) return null
  const r = azar(semilla(id || region)), a = { ...base }
  const p = PROVINCIAS[provincia]
  if (p) { const [lat, lon] = p.coord; if (lon > -62) a.lluvia *= 1.3; if (lon < -65 && lat > -33) a.lluvia *= .7; if (lat < -38) a.viento *= 1.25 }
  const pesos = [['sol', a.sol], ['nublado', a.nublado], ['lluvia', a.lluvia], ['niebla', a.niebla], ['noche', a.noche]]
  let k = r() * pesos.reduce((t, [, w]) => t + w, 0), estado = 'sol'
  for (const [n, w] of pesos) { if ((k -= w) < 0) { estado = n; break } }
  const viento = Math.min(1, a.viento * (.7 + .6 * r()))
  return { estado, viento, nubes: { nublado: .8, lluvia: .7, niebla: .5, noche: .3, sol: .05 }[estado], lluvia: estado === 'lluvia' ? .5 + .5 * r() : 0, niebla: estado === 'niebla' ? .6 + .4 * r() : 0, noche: estado === 'noche' ? 1 : 0, sol: estado === 'sol' ? 1 : 0 }
}
