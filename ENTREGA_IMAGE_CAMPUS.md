# Volver
### Espacio inmersivo 3D de fotografías, geografía y relatos orales

---

**Autora / Integrantes:** Caren Alegre *(completar integrantes si corresponde)*  
**Institución:** Image Campus — IA para Producción Multimedia  
**Año:** 2026  
**Repositorio:** https://github.com/carenchushine/volver  
**Contacto:** alegrecaren@gmail.com  

![Imagen representativa de Volver — Escena Campo del molino](publico/ejemplos/molino.jpg)

---

## 1. Introducción (motivaciones y justificación)

*Volver* surge del deseo de transformar el archivo fotográfico familiar y comunitario en un territorio habitable. En nuestra relación cotidiana con las imágenes, las fotografías suelen quedar encerradas en carpetas digitales o álbumes cerrados, separadas de las voces, los lugares y las atmósferas que les dieron sentido. Este proyecto propone revertir ese aislamiento: convertir cada foto o video en una sala tridimensional envolvente que se puede recorrer, escuchar y compartir en vivo.

Desde el punto de vista contextual y tecnológico, *Volver* dialoga con el cruce entre artes electrónicas, conservación de la memoria oral y producción multimedia contemporánea. Frente a plataformas basadas en la nube que centralizan datos personales, la obra adopta una postura **local-first**: todo vive en la computadora que abre la sala, sin dependencias externas ni envío de recuerdos a servidores de terceros. Al mismo tiempo, se apoya en gráficos 3D en tiempo real (Three.js), generación procedural de paisajes, climas y modelos (Blender/Python), y herramientas de proyección capaces de trasladar la experiencia desde una pantalla personal hasta una instalación espacial multipared o 360°.

---

## 2. Descripción breve

*Volver* es una **instalación web interactiva y proyectable** que convierte fotografías y videos en salas 3D habitables organizadas por lugar, época y región argentina. Al ingresar, el espectador puede recorrer el archivo desde una videoteca o sumergirse en un **mapa submarino de puertas** —donde cada puerta lleva pintado su año y su color indica si posee relatos orales (rojo) o permanece en silencio (gris)— para elegir a qué recuerdo entrar.

Una vez dentro de la sala, la imagen envuelve al visitante: es posible girar 360° con el mouse, teclado, pantalla táctil o giroscopio, y desplazarse por el espacio mientras el cielo, el clima procedural y el paisaje sonoro se adaptan a la región geográfica de la toma. En cada escena hay un **teléfono de disco virtual** apoyado sobre un elemento del lugar (poste, mesa, banco, caja o tronco): al descolgarlo, el espectador escucha la historia de esa foto en la voz de hasta nueve personas distintas, ya sea mediante grabaciones reales o síntesis de voz local.

Al desplazarse de una fecha a otra, un **viaje temporal** traslada al espectador a bordo de vehículos de época acordes al año del recuerdo (carreta, sulky, Kombi o Volkswagen Gol de los noventa). La pieza funciona tanto en escritorio como proyectada a pantalla completa, en formato equirectangular 360° o distribuida en múltiples paredes, e incluye una **sala compartida por código QR** para que el público sume nuevas fotos y voces en vivo desde sus teléfonos en la misma red Wi-Fi.

---

## 3. Objetivos

### Objetivos generales
- Reflexionar sobre la fotografía y el video doméstico como espacios habitables de memoria colectiva y no como superficies estáticas.
- Explorar el potencial expresivo de la web local-first, los gráficos 3D en tiempo real y la proyección expandida para la narración documental y artística.
- Propiciar una experiencia participativa en la que el público actúe como coautor del archivo oral durante la exhibición.

### Objetivos específicos
- Implementar una aplicación web 3D sin dependencias externas que funcione de manera autónoma en red local, con almacenamiento privado en disco.
- Diseñar un sistema de navegación espacial que combine videoteca, mapa submarino de puertas con niveles de profundidad y transiciones temporales con vehículos de época.
- Integrar una cartografía regional argentina (13 regiones y 24 provincias) que determine automáticamente la atmósfera cromática, el clima procedural, las siluetas del horizonte y el paisaje sonoro de cada sala.
- Desarrollar un módulo de telefonía virtual capaz de albergar múltiples relatos por imagen (grabación de audio o lectura por síntesis local).
- Proveer salidas de proyección versátiles (pantalla única, 360° 2:1 para domos/mapping y múltiples proyectores sincronizados) junto con acceso grupal por QR en vivo.

---

## 4. Memoria conceptual

El proyecto articula cinco ejes conceptuales que estructuran tanto la experiencia sensible como sus decisiones técnicas:

1. **La fotografía expandida como lugar:** en *Volver*, la imagen deja de ser un rectángulo observado desde afuera para convertirse en un entorno que rodea al espectador. Cuando varias fotografías pertenecen al mismo lugar, comparten el espacio de la sala y ocupan distintos tramos de la vuelta, reconstruyendo un territorio común a partir de fragmentos.
2. **El salón submarino de puertas y la memoria sumergida:** el *Mapa de puertas* sitúa los recuerdos bajo el agua, en un salón con tres niveles de profundidad (superficie, aguas medias y fondo). Nadar entre puertas fechadas evoca el acto de bucear en la memoria; el díptico cromático **rojo (con voz) / gris (en silencio)** vuelve visible qué recuerdos ya fueron narrados y cuáles esperan ser contados.
3. **Polifonía oral y el gesto del teléfono de disco:** una misma imagen nunca pertenece a una sola versión de los hechos. El teléfono de disco —objeto doméstico cargado de intimidad y distancia— permite marcar distintos números para escuchar cómo diferentes personas recuerdan el mismo instante.
4. **Geografía afectiva y clima determinístico:** cada recuerdo se inscribe en una región de la Argentina. En lugar de un fondo neutro, el sistema pinta el cielo, el suelo, la vegetación y el clima (lluvia, viento, niebla, sol o noche) a partir de una semilla fija asociada a cada foto, otorgando coherencia geográfica y sensorial sin depender de APIs externas.
5. **Estética de archivo doméstico (VHS / TV de tubo) y viaje temporal:** la tipografía `VT323`, las sobreimpresiones de estado (`PLAY ▶`), el filtro opcional de televisor de tubo (`TV: sí`) y los vehículos característicos de cada década (carreta, sulky, Kombi, Gol de los 90) anclan el recorrido digital en la materialidad de los soportes y objetos de la cultura cotidiana rioplatense.

---

## 5. Desarrollo del proyecto

Para su implementación, *Volver* se descompone en cinco subsistemas coordinados:

### 5.1. Servidor local-first y sala compartida (`servidor.mjs`)
Escrito en Node.js puro sin librerías externas. Sirve el frontend, gestiona el archivo persistente en `./datos/recuerdos.json` y `./datos/medios/` (con permisos restrictivos `0o600`/`0o700`), soporta streaming de video por rangos HTTP (`206 Partial Content`) y sincroniza eventos en tiempo real mediante *Server-Sent Events* (`/api/vivo`). Al abrir una sala para invitar público, levanta un puerto en la red Wi-Fi local protegido con clave aleatoria, genera un código QR y crea un certificado HTTPS local vía OpenSSL para habilitar cámara y micrófono en celulares.

### 5.2. Escena 3D, paisajes y clima (`mundo.js`, `paisaje.js`, `clima.mjs`, `regiones.mjs`, `sombras.js`)
Construida sobre **Three.js** empaquetado localmente. Renderiza la fotografía o el video dentro de la sala, compone los paisajes regionales en las zonas abiertas del horizonte, anima el clima procedural (partículas de lluvia, viento, niebla, luz solar o nocturna) y ejecuta las transiciones temporales con los vehículos 3D.

### 5.3. Mapa submarino de puertas (`puertas.js`, `nadadora.glb`)
Escena 3D dedicada al recorrido global del archivo: un salón sumergido con puertas pintadas con los años de cada sala, desplazamiento fluido por teclado/rueda/arrastre y selector de profundidad.

### 5.4. Teléfono, voces e importación (`app.js`, `sonido.js`, `importar.js`)
Gestiona el álbum, la edición de fechas y etiquetas, la importación masiva de carpetas completas de fotos y videos, la grabación de voz directa desde el navegador (`MediaRecorder`), la síntesis de voz local y el paisaje sonoro ambiental específico por región.

### 5.5. Proyección expandida y taller de assets (`taller/modelos.py`, `taller/nadadora.py`, `taller/ejemplos.py`)
El sistema de proyección abre ventanas limpias sincronizadas con la consola del operador en tres formatos: pantalla única, equirectangular 360° (2:1) y multipared (2 a 8 proyectores configurables entre 60° y 360°), con recorrido automático tras 40 segundos de inactividad. Todos los modelos 3D (`modelos.glb`, `nadadora.glb`) y las 5 escenas de ejemplo (`publico/ejemplos/*.jpg`) fueron generados mediante scripts reproducibles de Blender en Python.

![Escena de ejemplo de Volver — La costa 1994](publico/ejemplos/costa.jpg)

---

## 6. Plan de realización *(sin presupuesto)*

### Evaluación del estado inicial
El proyecto se encuentra en estado de **prototipo funcional completo**, versionado en GitHub (`carenchushine/volver`, commit `f9d9d58`), probado localmente y ejecutable sin instalación de paquetes externos en macOS, Windows y Linux.

### Fases y etapas de trabajo

- **Fase 1 — Arquitectura local-first y escena base *(completada)***
  - Etapa crítica: servidor Node.js sin dependencias, almacenamiento persistente en `datos/`, seguridad de sala y renderizado 3D con Three.js.
- **Fase 2 — Cartografía regional, clima, vehículos y teléfonos *(completada)***
  - Implementación de las 13 regiones y 24 provincias argentinas, clima determinístico, paisajes sonoros, vehículos de época y grabación/reproducción de hasta 9 voces por fotografía.
- **Fase 3 — Mapa submarino, estética VHS/CRT e importación masiva *(completada)***
  - Desarrollo del salón bajo el agua (`puertas.js`, `nadadora.glb`), filtro de televisor de tubo, código visual rojo/gris, soporte de videos en sala y edición de fechas.
- **Fase 4 — Preparación pública y documentación de entrega *(completada)***
  - Lanzadores multiplataforma (`Abrir Volver.command`, `Abrir Volver.bat`, `abrir-volver.sh`), `package.json`, `README.md` y dossier de presentación para Image Campus.
- **Fase 5 — Expansión con IA generativa y exhibición en sala *(etapa futura)***
  - Integración opcional con flujos locales de **ComfyUI** (estudiados en los Módulos 5 y 6 de Image Campus) para realizar *outpainting* 360° de fotografías antiguas e interpolación de profundidad en hardware propio (Apple Silicon / GPU NVIDIA).
  - Montaje en sala con proyector, parlantes y dinámica abierta de carga colectiva mediante código QR.

### Recursos propios
- Prototipo web 3D completo y operativo, código fuente en GitHub y scripts de Blender.
- Computadora portátil (macOS Apple Silicon) con Node.js para operar la sala y proyectar.
- Formación técnica y conceptual adquirida en *IA para Producción Multimedia* (Image Campus).

### Necesidades para la instancia de exhibición
- **Técnicas:** proyector o pantalla de gran formato (o múltiples proyectores en modo multipared), salida de audio amplificada y red Wi-Fi local para la participación por QR.
- **Gestión:** espacio con iluminación controlada que realce la proyección y la atmósfera de cada sala.

---

## 7. Notas

1. Las cinco fotografías incluidas por defecto (`monte`, `molino`, `galeria`, `ruta`, `costa`) son ejemplos sintéticos generados en Blender para demostrar el funcionamiento del sistema sin exponer material privado.
2. La función de invitación por QR está diseñada exclusivamente para redes Wi-Fi locales de confianza durante muestras, clases o reuniones familiares.

---

## 8. Bibliografía y referencias

- Alonso, Rodrigo. *Presentación de Proyectos — Guía Tentativa*. Material de cátedra, Image Campus.
- Ramirez, Rodrigo. *IA para Producción Multimedia — Módulo 5: Las bases del ecosistema: de la PC al Canvas*. Image Campus, 2026.
- Ramirez, Rodrigo. *IA para Producción Multimedia — Módulo 6: Instalación de Comfy / Control Creativo*. Image Campus, 2026.
- Documentación técnica de **Three.js**, **Blender Python API**, **Web Audio API**, **Web Speech API** y **Node.js**.

---

## 9. Anexo

### Glosario breve
- **Local-first:** arquitectura de software en la que los datos y el procesamiento residen prioritariamente en el dispositivo del usuario, garantizando privacidad y funcionamiento offline.
- **Equirectangular 360° (2:1):** proyección panorámica que mapea una esfera completa en una imagen rectangular de proporción 2:1, estándar en domos y software de projection mapping.
- **SSE (Server-Sent Events):** canal unidireccional sobre HTTP que permite al servidor actualizar en vivo la proyección y a todos los participantes conectados cuando se suma una foto o una voz.
- **CRT / OSD:** *Cathode Ray Tube* (televisor de tubo) y *On-Screen Display* (textos sobreimpresos tipo videograbadora VHS).
- **GLB (glTF binario):** formato compacto para escenas y modelos 3D en la web.

### Detalles técnicos y verificación
- **Requisitos:** Node.js ≥ 18 (`npm start` o `node servidor.mjs`), cero dependencias `npm`.
- **Puertos:** `4170` (consola local), `4171` (sala HTTP en LAN), `4172` (sala HTTPS local vía OpenSSL).
- **Seguridad:** encabezados `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Content-Security-Policy` con hash SHA-256 del importmap, validación de `Host`/`Origin` y cookies `HttpOnly; SameSite=Strict`.
- **Controles:** mouse/touch o flechas para girar; `W A S D` para desplazarse; `Q`/`E` para subir/bajar en el mapa submarino; `Escape` para colgar el teléfono.
