# Volver
### Espacio inmersivo 3D de fotografías, geografía argentina y relatos orales

---

**Autora:** Caren Alegre  
**Institución:** Image Campus — IA para Producción Multimedia  
**Año:** 2026  
**Demo online (sin instalar):** https://carenchushine.github.io/volver/  
**Repositorio:** https://github.com/carenchushine/volver *(commit `d035e56`)*  
**Contacto:** alegrecaren@gmail.com  

![Imagen representativa de Volver — Escena Campo del molino](publico/ejemplos/molino.jpg)

---

## 1. Introducción (motivaciones y justificación)

*Volver* nace de una necesidad profundamente emocional: el deseo de no perder las voces que sostienen nuestras fotografías. Con el paso del tiempo, las fotos familiares y los recuerdos de los lugares que habitamos suelen quedar archivados en silencio, reducidos a imágenes planas que pierden el tono, la risa, la pausa y el afecto de quienes estuvieron ahí. Este proyecto busca devolverles cuerpo, espacio y escucha: transformar cada fotografía o video en una sala habitable a la que se puede regresar.

Ese impulso afectivo atraviesa cada decisión estética y técnica de la obra. Desde la figura de la **nadadora** que bucea entre puertas sumergidas —rodeada de peces y algas— como metáfora de sumergirse en la memoria, hasta el gesto íntimo de **descolgar un teléfono de disco** en una sala silenciosa y escuchar apenas el tono de línea esperando que alguien cuente su historia. Frente a plataformas comerciales en la nube que mercantilizan los recuerdos, *Volver* elige una arquitectura **local-first**: los afectos y los relatos permanecen en la computadora de quien abre la sala, en un entorno cuidado y privado.

> **Nota sobre el alcance de esta entrega:** esta presentación corresponde a un prototipo funcional desarrollado en un plazo muy acotado. Por falta de tiempo no fue posible profundizar aún en todas las capas visuales, sonoras y de integración con flujos de IA generativa que el proyecto proyecta; sin embargo, esta versión ya logra materializar su núcleo emocional, su arquitectura completa y su funcionamiento real tanto en pantalla como en proyección.

---

## 2. Descripción breve

*Volver* es una **instalación web interactiva y proyectable** que convierte fotografías y videos en salas 3D habitables organizadas por lugar, época y región argentina. Al ingresar, el espectador puede recorrer el archivo desde una videoteca o sumergirse en un **mapa submarino de puertas** —guiado por una nadadora con vestido de gasa y melena en movimiento, rodeada de peces y algas al pie de cada umbral— donde cada puerta lleva pintado su año y su color revela su estado emocional: **rojo** cuando ya guarda una voz, **gris** cuando todavía permanece en silencio.

Dentro de cada sala, la imagen envuelve al visitante: se puede girar 360° con mouse, teclado, pantalla táctil o giroscopio, mientras el cielo, el clima procedural y el paisaje sonoro responden a la región geográfica de la toma y los controles desaparecen hasta acercarse al borde de la pantalla para no interrumpir la inmersión. En todas las salas hay un **teléfono de disco virtual** apoyado sobre un elemento del lugar (poste, mesa, banco, caja o tronco): si la foto tiene relatos, al descolgarlo se escuchan hasta nueve voces distintas (grabaciones reales o síntesis local); si nadie contó todavía su historia, se oye el tono telefónico invitando a romper ese silencio.

Al desplazarse entre distintas fechas, un **viaje temporal** traslada al espectador en vehículos de época acordes al año del recuerdo (carreta, sulky, Kombi o Volkswagen Gol de los noventa). La pieza funciona en escritorio o proyectada a pantalla completa, en formato equirectangular 360° o multipared, e incluye una **sala compartida por código QR** para que familiares o visitantes sumen fotos y voces en vivo desde sus celulares en la misma red Wi-Fi.

---

## 3. Objetivos

### Objetivos generales
- Revalorizar la fotografía y el video doméstico como espacios afectivos de memoria viva y escucha compartida.
- Explorar el cruce entre tecnología local-first, gráficos 3D en tiempo real y proyección expandida al servicio de una narrativa íntima y poética.
- Invitar al público a participar emocionalmente como coautor del archivo oral durante la exhibición.

### Objetivos específicos
- Implementar una aplicación web 3D sin dependencias externas que funcione de forma autónoma y privada en red local.
- Integrar una cartografía de 13 regiones y 24 provincias argentinas con clima procedural determinístico, horizontes y paisajes sonoros propios.
- Diseñar un mapa submarino de puertas habitado por una nadadora, peces y algas, junto con transiciones temporales en vehículos 3D de época.
- Habilitar el teléfono de disco en todas las salas (con hasta 9 voces por foto y tono de línea en las salas silenciosas).
- Proveer salidas de proyección (pantalla única, 360° 2:1 y multipared de 2 a 8 proyectores) e invitación por QR en vivo.

---

## 4. Memoria conceptual

El proyecto se apoya en cinco ejes conceptuales donde lo emocional y lo técnico se entrelazan:

1. **La fotografía como refugio habitable:** volver a una foto no es mirarla desde afuera, sino volver a entrar en ella. Cuando varias fotografías pertenecen al mismo lugar, comparten una misma sala ocupando distintos tramos de la vuelta, reconstruyendo el espacio afectivo a partir de fragmentos.
2. **Bucear en la memoria (la nadadora y el díptico rojo/gris):** el *Mapa de puertas* sumerge el archivo bajo el agua. La nadadora con vestido de gasa y pelo de hebras que avanza entre peces y algas encarna el movimiento lento y sensible de recordar; el color **rojo** señala los recuerdos que ya tienen voz y el **gris** los que aún esperan ser nombrados.
3. **El silencio y la escucha en el teléfono de disco:** descolgar el teléfono en cualquier sala —incluso cuando todavía nadie grabó su historia y solo suena el tono de línea— vuelve palpable la ausencia y la urgencia de escuchar a quienes aún pueden contar lo vivido. Cuando hay varias voces, el teléfono demuestra que un mismo día alberga múltiples verdades afectivas.
4. **Geografía emocional y clima determinístico:** cada recuerdo pertenece a una región argentina con su luz, su viento, su lluvia o su niebla. El clima procedural con semilla fija le devuelve a cada imagen una atmósfera constante y reconocible sin depender de internet.
5. **Materialidad doméstica (VHS / CRT) y viaje en el tiempo:** la tipografía `VT323`, las marcas de reproducción (`PLAY ▶`), el modo televisor de tubo y los vehículos de cada época (carreta, sulky, Kombi, Gol de los 90) evocan los soportes físicos con los que generaciones enteras guardaron su historia.

---

## 5. Desarrollo del proyecto

*Volver* se estructura en cinco subsistemas integrados:

### 5.1. Servidor local-first y sala compartida (`servidor.mjs`)
Node.js nativo sin dependencias externas. Persiste recuerdos y medios en `./datos/` (con permisos `0o600`/`0o700`), soporta streaming de video por rangos HTTP (`206 Partial Content`) y sincroniza en vivo mediante *Server-Sent Events* (`/api/vivo`). La invitación por QR abre una sala Wi-Fi local protegida con clave aleatoria y certificado HTTPS local vía OpenSSL para habilitar cámara y micrófono en celulares.

### 5.2. Escena 3D, paisajes y clima (`mundo.js`, `paisaje.js`, `clima.mjs`, `regiones.mjs`, `sombras.js`)
Motor en **Three.js** empaquetado localmente. Compone la fotografía o el video dentro de la sala, genera el paisaje regional, el clima procedural y los viajes temporales con vehículos 3D. Cuando se incorporan recuerdos propios, el sistema deja un único ejemplo visible para dar protagonismo inmediato al archivo personal.

### 5.3. Mapa submarino de puertas (`puertas.js`, `nadadora.glb`)
Salón sumergido con tres niveles de profundidad (superficie, aguas medias y fondo), puertas fechadas en rojo y gris, algas al pie de los umbrales, peces en los costados y una nadadora 3D seguida por la cámara.

### 5.4. Teléfono, voces e importación (`app.js`, `sonido.js`, `importar.js`)
Teléfono activo en todas las salas (con tono si no hay relatos aún, o hasta 9 voces por foto mediante grabación de audio o síntesis de voz local), barra de controles discreta que se despliega solo al acercarse al borde inferior, importador masivo de carpetas de fotos y videos, y edición de fechas y etiquetas.

### 5.5. Proyección expandida y taller procedural (`taller/modelos.py`, `taller/nadadora.py`, `taller/ejemplos.py`)
Ventanas limpias sincronizadas en tres salidas: pantalla única, equirectangular 360° (2:1) y multipared (2 a 8 proyectores entre 60° y 360°), con piloto automático tras 40 segundos. Todos los modelos 3D (`modelos.glb`, `nadadora.glb`) y las escenas de ejemplo fueron generados mediante scripts reproducibles de Blender en Python.

![Escena de ejemplo de Volver — La costa 1994](publico/ejemplos/costa.jpg)

---

## 6. Plan de realización *(sin presupuesto)*

### Evaluación del estado inicial
Prototipo funcional completo versionado en GitHub (`carenchushine/volver`, commit `41a31a5`), ejecutable sin `npm install` en macOS, Windows y Linux. Dado el tiempo acotado disponible para esta entrega, se priorizó lograr una experiencia sensible, íntegra y proyectable, dejando abiertas líneas concretas de profundización estética y técnica.

### Fases y etapas de trabajo
- **Fases 1 a 4 *(completadas)*:** arquitectura local-first y seguridad; cartografía regional argentina, clima, vehículos y teléfonos; mapa submarino con nadadora, peces y algas, estética VHS/CRT e importación masiva; lanzadores multiplataforma y dossier de presentación.
- **Fase 5 *(profundización futura — pendiente por falta de tiempo en esta instancia)*:**
  - Refinamiento visual y sonoro de las atmósferas, texturas y animaciones de transición.
  - Integración con flujos locales de **IA generativa / ComfyUI** (Módulos 5 y 6) para expandir fotografías antiguas en 360° (*outpainting*), reconstruir profundidad y enriquecer la transición entre épocas en hardware propio.
  - Montaje en sala con proyector, parlantes y jornada participativa de carga colectiva por QR.

### Recursos propios y necesidades de exhibición
- **Propios:** prototipo web 3D operativo, código fuente en GitHub, scripts de Blender y computadora portátil.
- **Para exhibición:** proyector(es) o pantalla de gran formato, audio amplificado, iluminación controlada y red Wi-Fi local.

---

## 7. Notas

1. Por la brevedad del plazo de entrega, no se dispuso de más tiempo para profundizar en una segunda iteración de pulido visual y en la integración directa con pipelines de IA generativa local; el proyecto queda preparado y documentado para continuar esa etapa sin rehacer su base.
2. Las cinco escenas de ejemplo fueron generadas proceduralmente en Blender para permitir probar la obra sin exponer fotografías privadas.
3. La sala compartida por QR está diseñada para redes Wi-Fi locales de confianza durante exhibiciones o encuentros.

---

## 8. Bibliografía y referencias

- Alonso, Rodrigo. *Presentación de Proyectos — Guía Tentativa*. Material de cátedra, Image Campus.
- Ramirez, Rodrigo. *IA para Producción Multimedia — Módulos 5 y 6 (Ecosistema Generativo y ComfyUI)*. Image Campus, 2026.
- Documentación oficial de Three.js, Blender Python API, Web Audio API, Web Speech API y Node.js.

---

## 9. Anexo técnico

- **Ejecución (Node.js ≥ 18, cero dependencias):** doble clic en `Abrir Volver.command` (macOS), `Abrir Volver.bat` (Windows), `./abrir-volver.sh` (Linux) o `npm start` → `http://localhost:4170`.
- **Seguridad y privacidad:** almacenamiento local en `datos/` (`0o600`/`0o700`), CSP con hash SHA-256, validación de `Host`/`Origin`, cookies `HttpOnly; SameSite=Strict` y síntesis de voz local.
- **Controles:** mouse/touch o flechas para girar; `W A S D` para dar un paso; `Q`/`E` para subir/bajar en el mapa submarino; `Escape` para colgar el teléfono.
