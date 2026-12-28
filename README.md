# Volver

**Espacio inmersivo 3D para fotografías, videos y relatos orales — local-first, proyectable y sin dependencias externas.**

> **▶ Demo online interactiva (sin instalar nada):** https://carenchushine.github.io/volver/  
> **📄 Presentación Image Campus (PDF):** [docs/PRESENTACION_IMAGE_CAMPUS.pdf](docs/PRESENTACION_IMAGE_CAMPUS.pdf)

*Volver* convierte cada fotografía en una sala habitable que te rodea. Podés girar 360°, recorrer un **salón submarino de puertas** pintadas por año, **viajar en el tiempo** según la fecha de cada imagen a bordo de vehículos de época (carreta, sulky, Kombi o Volkswagen Gol de los 90) y **descolgar un teléfono de disco** para escuchar hasta nueve voces distintas por fotografía.

![Escena de ejemplo de Volver — Campo del molino](publico/ejemplos/molino.jpg)

---

## Cómo probarlo en 1 minuto

### Requisito único
- **Node.js 18 o superior** ([nodejs.org](https://nodejs.org)).  
  **No necesitás ejecutar `npm install`**: el servidor usa exclusivamente módulos nativos de Node.js y el frontend ya incluye Three.js, GLTFLoader y el generador de QR empaquetados localmente.

### Ejecutar según tu sistema operativo

- **macOS:** hacé doble clic en **`Abrir Volver.command`** *(o ejecutá `node servidor.mjs` en Terminal)*.
- **Windows:** hacé doble clic en **`Abrir Volver.bat`** *(o ejecutá `node servidor.mjs` en PowerShell / CMD)*.
- **Linux:** ejecutá **`./abrir-volver.sh`** *(o `node servidor.mjs`)*.
- **Desde cualquier terminal con npm:**
  ```bash
  git clone https://github.com/carenchushine/volver.git
  cd volver
  npm start
  ```

Luego abrí **`http://localhost:4170`** en Chrome, Edge, Firefox o Safari.  
Para cambiar el puerto podés usar `PUERTO=8080 node servidor.mjs`.

> **Nota sobre los ejemplos incluidos:** Al iniciar por primera vez, *Volver* carga 5 escenas de ejemplo generadas proceduralmente en Blender para que puedas explorar todas las funciones de inmediato. Podés quitarlas o restaurarlas desde la interfaz.

---

## Qué podés hacer dentro de Volver

- **Videoteca y Mapa de Puertas submarino:** navegá las salas por año, región o evento, o sumergite en un salón 3D bajo el agua con tres niveles de profundidad (superficie, aguas medias y fondo). Código cromático: **rojo = tiene voz**, **gris = en silencio**.
- **Salas 3D con clima y geografía argentina:** 13 regiones (`Pampa`, `Costa atlántica`, `Patagonia`, `Andes`, `Noroeste`, `Puna`, `Chaco`, `Mesopotamia`, `Litoral`, `Cuyo`, `Buenos Aires`, `Monte y sierras`, `Interior de casa`) y 24 provincias con clima procedural determinístico (sol, nublado, lluvia, niebla, noche, viento), paisaje envolvente y soporte físico del teléfono (poste, mesa, banco, caja o tronco).
- **Viajes temporales:** al pasar de una época a otra, el vehículo cambia automáticamente según el año de la foto (carreta → sulky → Kombi → VW Gol de los 90).
- **Teléfonos de disco y relatos orales:** cada foto admite hasta 9 voces (grabación de audio real desde el navegador o texto leído con síntesis de voz local del sistema).
- **Estética VHS / Televisor de tubo (CRT):** tipografía `VT323`, OSD tipo `PLAY ▶`, modo TV activable y sonidos ambientales por región.
- **Importación de carpetas de fotos y videos:** sumá una foto desde cámara/archivo o importá carpetas enteras de fotos y videos (`MP4`, `MOV`, `WEBM`) que se reproducen dentro de su propia sala.
- **Tres modos de proyección:**
  1. **Un proyector o tele:** ventana limpia a pantalla completa sincronizada en vivo con tu consola.
  2. **Imagen 360° completa (2:1):** lista para domos, proyectores 360 o software de mapping.
  3. **Varias paredes:** de 2 a 8 proyectores cubriendo entre 60° y 360°.
  *(Incluye piloto automático tras 40 segundos de inactividad.)*
- **Invitar por QR en la misma red Wi-Fi:** abre una sala local protegida con clave aleatoria y genera un código QR para que otras personas entren desde sus celulares y sumen recuerdos o voces en tiempo real (intenta generar HTTPS local automático vía OpenSSL para permitir micrófono/cámara en móvil).

---

## Controles principales

| Acción | Control |
| --- | --- |
| Girar la mirada | Arrastrar con mouse/dedo, flechas `← →` o giroscopio en celular |
| Dar un paso / moverse | `W` `A` `S` `D` |
| Subir / bajar en el Mapa de puertas | `Q` / `E` o botones de nivel (`▲` `●` `▼`) |
| Colgar el teléfono / cerrar | `Escape` |

---

## Estructura del proyecto

```text
volver/
├── servidor.mjs                 # Servidor HTTP/HTTPS + SSE sin dependencias externas
├── package.json                 # Script `npm start` (cero dependencias)
├── Abrir Volver.command         # Lanzador para macOS
├── Abrir Volver.bat             # Lanzador para Windows
├── abrir-volver.sh              # Lanzador para Linux
├── LEEME.txt                    # Guía rápida en texto plano
├── ENTREGA_IMAGE_CAMPUS.md      # Dossier académico (Guía Rodrigo Alonso)
├── docs/
│   └── PRESENTACION_IMAGE_CAMPUS.html  # Versión maquetada lista para imprimir/PDF
├── publico/                     # Frontend (Three.js + módulos ES)
│   ├── index.html               # Interfaz principal, videoteca, mapa y modales
│   ├── app.js                   # Orquestación de salas, voces, proyección y sala QR
│   ├── mundo.js                 # Escena 3D principal (Three.js)
│   ├── puertas.js               # Salón submarino y mapa de puertas
│   ├── paisaje.js               # Paisajes y siluetas regionales
│   ├── clima.mjs                # Clima procedural determinístico por región/provincia
│   ├── regiones.mjs             # 13 regiones y 24 provincias argentinas
│   ├── sombras.js               # Iluminación y sombras
│   ├── sonido.js                # Paisaje sonoro y efectos
│   ├── importar.js              # Importador masivo de carpetas de fotos y videos
│   ├── estilo.css               # Estética VHS/CRT y díptico rojo/gris
│   ├── modelos.glb              # Modelos 3D (teléfono, vehículos de época)
│   ├── nadadora.glb             # Modelo 3D del mapa submarino
│   ├── ejemplos/                # 5 escenas de ejemplo generadas en Blender
│   └── lib/                     # Three.js, GLTFLoader, qrcode.mjs y fuente VT323 (vendored)
└── taller/                      # Scripts de Blender (Python) para assets procedurales
    ├── ejemplos.py              # Genera las 5 escenas de ejemplo
    ├── modelos.py               # Genera modelos.glb
    └── nadadora.py              # Genera nadadora.glb
```

---

## Privacidad, datos y seguridad

- **100 % local-first:** las fotos, videos, audios y relatos se guardan únicamente en la carpeta local `datos/` (`recuerdos.json` y `datos/medios/`), excluida de Git en `.gitignore`. Para hacer una copia de seguridad, basta con copiar esa carpeta.
- **Privacidad de voz:** la síntesis de voz utiliza voces locales del navegador/sistema; no se envía texto a servidores externos.
- **Seguridad de red:** el servidor incluye `Content-Security-Policy` con hash SHA-256 del importmap, validación de `Origin`/`Host`, cookies `HttpOnly` con `SameSite=Strict` y permisos restrictivos (`0o600`/`0o700`). La sala compartida por QR está pensada para **redes Wi-Fi locales de confianza**, no para exposición directa a internet público.

---

## Documentación de entrega (Image Campus)

- **Presentación en PDF (lista para ver y entregar):** [docs/PRESENTACION_IMAGE_CAMPUS.pdf](docs/PRESENTACION_IMAGE_CAMPUS.pdf)
- Documento completo en Markdown: [ENTREGA_IMAGE_CAMPUS.md](ENTREGA_IMAGE_CAMPUS.md)
- Fuente HTML imprimible: [docs/PRESENTACION_IMAGE_CAMPUS.html](docs/PRESENTACION_IMAGE_CAMPUS.html)
