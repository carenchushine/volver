// Regiones de la Argentina para cada sala. Es la única lista: la página y el servidor la usan.
// tinte: color que se mezcla suavemente con la escena. fuerza: cuánto se nota.
// sonido: ambiente de la fase 3. apoyo: sobre qué está el teléfono (poste, mesa, banco, caja o tronco).
// paisaje: lo que se pinta en la textura de la foto, en las zonas sin foto (cielo, suelo y siluetas).
//   cielo: [arriba, horizonte]. suelo: color del piso. siluetas: tipo de vegetación o null. color: color de las siluetas.
export const REGIONES = {
  'Pampa': { apoyo: 'poste', tinte: [1.06, 1.0, .84], fuerza: .22, sonido: 'campo', paisaje: { cielo: ['#3b4a5c', '#e8d9b5'], suelo: '#4a4032', siluetas: null, color: '#1a1510' } },
  'Costa atlántica': { apoyo: 'caja', tinte: [.86, 1.0, 1.1], fuerza: .22, sonido: 'costa', paisaje: { cielo: ['#4f7fa3', '#f0e6cf'], suelo: '#c8b48a', siluetas: 'dunas', color: '#2a3a44' } },
  'Patagonia': { apoyo: 'tronco', tinte: [.9, .96, 1.12], fuerza: .28, sonido: 'campo', paisaje: { cielo: ['#5d7b93', '#d9d4c6'], suelo: '#6b6258', siluetas: 'rocas', color: '#211d1a' } },
  'Noroeste': { apoyo: 'tronco', tinte: [1.12, .9, .7], fuerza: .28, sonido: 'monte', paisaje: { cielo: ['#b5693e', '#f3d7a6'], suelo: '#8a6a43', siluetas: 'cactus', color: '#2a1a0e' } },
  'Litoral': { apoyo: 'banco', tinte: [.96, 1.06, .78], fuerza: .24, sonido: 'monte', paisaje: { cielo: ['#5f9fb0', '#e9e3b0'], suelo: '#5b7a3a', siluetas: 'palmeras', color: '#1c2a14' } },
  'Cuyo': { apoyo: 'poste', tinte: [1.1, .96, .8], fuerza: .22, sonido: 'campo', paisaje: { cielo: ['#7fa9cc', '#efe3c8'], suelo: '#9a7b50', siluetas: 'alamos', color: '#2a2216' } },
  'Buenos Aires': { apoyo: 'banco', tinte: [.9, .9, 1.0], fuerza: .2, sonido: 'ciudad', paisaje: { cielo: ['#3d4358', '#d5a77a'], suelo: '#2e2e33', siluetas: 'edificios', color: '#141418' } },
  'Monte y sierras': { apoyo: 'tronco', tinte: [.86, 1.04, .84], fuerza: .26, sonido: 'monte', paisaje: { cielo: ['#41707f', '#d8dcc0'], suelo: '#3f5a33', siluetas: 'arbustos', color: '#17240f' } },
  'Interior de casa': { apoyo: 'mesa', tinte: [1.1, .86, .62], fuerza: .32, sonido: 'interior', paisaje: { cielo: ['#2e2119', '#8a6442'], suelo: '#2a1f16', siluetas: null, color: '#150f0a' } },
}
// Región de los recuerdos de ejemplo (los que ya existían sin región)
export const REGION_EJEMPLO = { 'ej-monte': 'Monte y sierras', 'ej-molino': 'Pampa', 'ej-galeria': 'Pampa', 'ej-ruta': 'Litoral', 'ej-costa': 'Costa atlántica' }
