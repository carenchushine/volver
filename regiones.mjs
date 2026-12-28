// Regiones de la Argentina para cada sala. Es la única lista: la página y el servidor la usan.
// tinte: color que se mezcla suavemente con la escena. fuerza: cuánto se nota.
// clima: pesos de cada estado (sol, nublado, lluvia, niebla, noche) y viento habitual. Sin clima: Interior de casa.
// sonido: ambiente de la fase 3. apoyo: sobre qué está el teléfono (poste, mesa, banco, caja o tronco).
// paisaje: lo que se pinta en la textura de la foto, en las zonas sin foto (cielo, suelo y siluetas).
//   cielo: [arriba, horizonte]. suelo: color del piso. siluetas: tipo de vegetación o null. color: color de las siluetas.
export const REGIONES = {
  'Pampa': { clima: { sol: .35, nublado: .3, lluvia: .18, niebla: .1, noche: .07, viento: .55 }, apoyo: 'poste', tinte: [1.06, 1.0, .84], fuerza: .22, sonido: 'campo', paisaje: { cielo: ['#3b4a5c', '#e8d9b5'], suelo: '#4a4032', siluetas: null, color: '#1a1510' } },
  'Costa atlántica': { clima: { sol: .3, nublado: .3, lluvia: .15, niebla: .15, noche: .05, viento: .75 }, apoyo: 'caja', tinte: [.86, 1.0, 1.1], fuerza: .22, sonido: 'costa', paisaje: { cielo: ['#4f7fa3', '#f0e6cf'], suelo: '#c8b48a', siluetas: 'dunas', color: '#2a3a44' } },
  'Patagonia': { clima: { sol: .25, nublado: .3, lluvia: .2, niebla: .1, noche: .05, viento: .95 }, apoyo: 'tronco', tinte: [.9, .96, 1.12], fuerza: .28, sonido: 'campo', paisaje: { cielo: ['#5d7b93', '#d9d4c6'], suelo: '#6b6258', siluetas: 'rocas', color: '#211d1a' } },
  'Andes': { clima: { sol: .3, nublado: .3, lluvia: .2, niebla: .1, noche: .1, viento: .7 }, apoyo: 'caja', tinte: [.9, .95, 1.12], fuerza: .26, sonido: 'campo', paisaje: { cielo: ['#2f5f8a', '#cfe0ea'], suelo: '#6b6a66', siluetas: 'rocas', color: '#1d1f22' } },
  'Noroeste': { clima: { sol: .6, nublado: .1, lluvia: .05, niebla: .03, noche: .2, viento: .3 }, apoyo: 'tronco', tinte: [1.12, .9, .7], fuerza: .28, sonido: 'monte', paisaje: { cielo: ['#b5693e', '#f3d7a6'], suelo: '#8a6a43', siluetas: 'cactus', color: '#2a1a0e' } },
  'Puna': { clima: { sol: .55, nublado: .15, lluvia: .05, niebla: .02, noche: .25, viento: .6 }, apoyo: 'poste', tinte: [1.1, .98, .86], fuerza: .26, sonido: 'campo', paisaje: { cielo: ['#4b6fa0', '#f2e2c4'], suelo: '#9a8062', siluetas: 'rocas', color: '#2a2118' } },
  'Chaco': { clima: { sol: .5, nublado: .2, lluvia: .2, niebla: .05, noche: .05, viento: .35 }, apoyo: 'tronco', tinte: [.92, 1.04, .78], fuerza: .26, sonido: 'monte', paisaje: { cielo: ['#6c8a5a', '#e7e0b2'], suelo: '#4f5e2a', siluetas: 'arbustos', color: '#1a2410' } },
  'Mesopotamia': { clima: { sol: .25, nublado: .3, lluvia: .3, niebla: .15, noche: .05, viento: .3 }, apoyo: 'banco', tinte: [.9, 1.08, .86], fuerza: .24, sonido: 'monte', paisaje: { cielo: ['#4a8f80', '#e9efc4'], suelo: '#3f6b2a', siluetas: 'palmeras', color: '#15260f' } },
  'Litoral': { clima: { sol: .25, nublado: .3, lluvia: .3, niebla: .15, noche: .05, viento: .35 }, apoyo: 'banco', tinte: [.96, 1.06, .78], fuerza: .24, sonido: 'monte', paisaje: { cielo: ['#5f9fb0', '#e9e3b0'], suelo: '#5b7a3a', siluetas: 'palmeras', color: '#1c2a14' } },
  'Cuyo': { clima: { sol: .6, nublado: .1, lluvia: .05, niebla: .02, noche: .15, viento: .65 }, apoyo: 'poste', tinte: [1.1, .96, .8], fuerza: .22, sonido: 'campo', paisaje: { cielo: ['#7fa9cc', '#efe3c8'], suelo: '#9a7b50', siluetas: 'alamos', color: '#2a2216' } },
  'Buenos Aires': { clima: { sol: .3, nublado: .3, lluvia: .2, niebla: .1, noche: .1, viento: .4 }, apoyo: 'banco', tinte: [.9, .9, 1.0], fuerza: .2, sonido: 'ciudad', paisaje: { cielo: ['#3d4358', '#d5a77a'], suelo: '#2e2e33', siluetas: 'edificios', color: '#141418' } },
  'Monte y sierras': { clima: { sol: .4, nublado: .2, lluvia: .2, niebla: .05, noche: .1, viento: .4 }, apoyo: 'tronco', tinte: [.86, 1.04, .84], fuerza: .26, sonido: 'monte', paisaje: { cielo: ['#41707f', '#d8dcc0'], suelo: '#3f5a33', siluetas: 'arbustos', color: '#17240f' } },
  'Interior de casa': { apoyo: 'mesa', tinte: [1.1, .86, .62], fuerza: .32, sonido: 'interior', paisaje: { cielo: ['#2e2119', '#8a6442'], suelo: '#2a1f16', siluetas: null, color: '#150f0a' } },
}
// Provincias: sugieren una región y dan una ubicación aproximada (lat, lon) para orientar. No es un mapa exacto.
export const PROVINCIAS = {
  'Ciudad de Buenos Aires': { region: 'Buenos Aires', coord: [-34.6, -58.4] },
  'Buenos Aires': { region: 'Pampa', coord: [-36.7, -60.1] },
  'Catamarca': { region: 'Noroeste', coord: [-27.3, -66.9] },
  'Chaco': { region: 'Chaco', coord: [-26.4, -60.8] },
  'Chubut': { region: 'Patagonia', coord: [-43.8, -68.5] },
  'Córdoba': { region: 'Monte y sierras', coord: [-31.4, -64.2] },
  'Corrientes': { region: 'Mesopotamia', coord: [-28.8, -58.0] },
  'Entre Ríos': { region: 'Litoral', coord: [-31.7, -60.5] },
  'Formosa': { region: 'Chaco', coord: [-24.9, -59.9] },
  'Jujuy': { region: 'Puna', coord: [-23.2, -65.3] },
  'La Pampa': { region: 'Pampa', coord: [-37.1, -65.4] },
  'La Rioja': { region: 'Noroeste', coord: [-29.4, -66.9] },
  'Mendoza': { region: 'Cuyo', coord: [-34.6, -68.9] },
  'Misiones': { region: 'Mesopotamia', coord: [-27.0, -55.9] },
  'Neuquén': { region: 'Andes', coord: [-38.9, -69.9] },
  'Río Negro': { region: 'Patagonia', coord: [-40.5, -67.2] },
  'Salta': { region: 'Noroeste', coord: [-24.8, -65.4] },
  'San Juan': { region: 'Cuyo', coord: [-31.6, -68.7] },
  'San Luis': { region: 'Cuyo', coord: [-33.8, -66.0] },
  'Santa Cruz': { region: 'Patagonia', coord: [-49.0, -70.5] },
  'Santa Fe': { region: 'Litoral', coord: [-31.4, -61.0] },
  'Santiago del Estero': { region: 'Chaco', coord: [-27.8, -64.3] },
  'Tierra del Fuego': { region: 'Patagonia', coord: [-54.0, -68.0] },
  'Tucumán': { region: 'Noroeste', coord: [-26.8, -65.2] },
}
// Región de los recuerdos de ejemplo (los que ya existían sin región)
export const REGION_EJEMPLO = { 'ej-monte': 'Monte y sierras', 'ej-molino': 'Pampa', 'ej-galeria': 'Pampa', 'ej-ruta': 'Litoral', 'ej-costa': 'Costa atlántica' }
