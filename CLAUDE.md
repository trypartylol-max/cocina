# CLAUDE.md — Cocina

App personal de inventario de cocina. Proyecto **independiente** de SHAAH: no usa la Bitácora de SHAAH ni sus tests. El historial va en `CHANGELOG.md`.

## Estructura
- `index.html` (HTML + CSS), `app.js` (lógica), `lock.js` (clave), `api.js` (puente con la API: imita `google.script.run` con `GS()`), `config.js` (URL de la API de esta instalación).
- `vendor/supabase-2.118.0.js` (login; mismo archivo y SRI que SHAAH).
- `backend/Code.gs` + `backend/appsscript.json`: copia del proyecto Apps Script **"Cocina web"** (id `1z9tZ1Y3RwaK2qMknvn2SicfGnzugtt1PVC3FD6sGvf3KhGCdNgEU-Jdm`), sobre la hoja "Cocina · Inventario v1". El código vivo está en Apps Script; mantén esta copia igual tras cada cambio.

## Backend (Apps Script)
- `doPost` recibe `{jwt, fn, args}`, valida el JWT de Supabase contra `/auth/v1/user` y exige `OWNER`. Solo llama funciones de la lista `API`.
- Implementación web: ejecutar como el dueño, acceso "Cualquiera". Para publicar un cambio: editar en el editor de Apps Script → guardar → Implementar → Gestionar implementaciones → editar → **Nueva versión** → Implementar (la URL no cambia).
- **Cargar datos sin la web (para Claude):** en el editor, pegar los datos en `claudeCargar` (`{recetas, compras, casa}`), guardar y ejecutarla con ▷ Run; el log dice qué entró. Para pegar código: `monaco.editor.getModels()[0]` en la página del editor (o `fetch` del raw de GitHub) y Cmd+S. Elegir la función en el selector buscando su nombre con `find` y `scroll_to`. Antes de cambios masivos, copia de respaldo de la hoja en Drive.
- La hoja y el script están en hora de Israel (`Asia/Jerusalem`); fechas como `yyyy-mm-dd`. Categorías de no-comida (en la hoja, planas): **Higiene**, **Limpieza**, **Productos de cocina** y **Otro**. En la app se agrupan bajo **Otros** con esas subcategorías (`NOFOOD` / `par()` en app.js). No hay "Hogar".
- Columnas añadidas sobre la marcha con `ensureCol_`: `Flash` (Lista_de_Compras), `Retirado` (Catalogo), `Vence_nuevo` / `Usar_antes` / `Extensiones` / `Revisado` (Inventario). `append_` pone formato `yyyy-mm-dd` a las columnas de fecha de cada fila nueva.
- **Clave (PIN):** `backend/Pin.gs`. `doPost` llama a `pinPuerta_(b)` tras `authOk_`: `pinEstado`/`pinCrear` sin clave; todo lo demás exige `b.pin` (huella `PIN_HASH` + `PIN_SAL` en Propiedades del script; nunca en el repo). `borrarPin()` desde el editor si la olvida. Front-end: `lock.js` (pantalla, cifrado local AES-GCM/PBKDF2, autobloqueo 10 min); `api.js` manda `pin`.
- **Captura por Siri:** `doPost` con `{key, texto}` (sin JWT) llama a `capturar(texto)` y responde texto plano. La clave está en Propiedades del script (`CAPTURA_KEY`); `capturaClave()` la crea o la muestra. Frases: "se acabó X", "compra/necesito X", "compré X", "sobró X", "boté X", "me comí X"; sin verbo → a compras. Preguntas (`consultar_`, con "?" o empezando por "qué/cuál/cuánto"): qué usar, qué como hoy/mañana, qué falta comprar, ¿tengo X?. Varias cosas con comas o "y".
- **Recetas por componentes:** pestaña `Componentes` (Rol: Base / Proteína / Salsa) y columnas `Base`, `Proteina`, `Salsa`, `Extras`, `Opcionales` en `Recetas` (ver `backend/Componentes.gs`). Al añadir o cambiar una receta o un componente desde la hoja, mantén `Ingredientes` de la receta = unión de sus componentes + Extras (Qué cocinar, el plan y Siri leen esa columna). Desayunos, shakes y sopas pueden quedar sin componentes.
- **Fijos:** columna `Fijo` en Catalogo (rayito ⚡ en cada producto de casa, `setFijo`). Un fijo pasa solo a compras flash al quedar en "Poco" o acabarse (`backend/FlashAuto.gs`, y `flashAuto` en app.js). Empezaron Huevos y Yogur griego.
- **Plan de comidas:** pestaña `Plan` (ID, Fecha, Plato, Receta, Nota); `planAdd`/`planDel`; `recDeTexto_` / `matchRec` ligan texto libre a una receta. La pestaña `Menu_y_Opciones` (menú de 3 opciones) ya no se usa en la app.
- Front-end: los cambios van a una cola (`cocina_out_v1` en localStorage) que se reintenta sin conexión; `addInventario` ignora un ID que ya existe (reintentos).

## Publicar el front-end
- GitHub Pages sirve `main`. El propietario revisa antes: no hagas merge de un cambio visible sin su "publica".
- **Cache-busting obligatorio** en cada cambio: actualiza `?v=<8 primeros del sha256>` de `app.js`/`api.js`/`lock.js` en `index.html`, y pon la misma marca nueva en `<meta name="cocina-v">` y en `version.json` (la app compara ambas y se recarga sola, también en el icono del iPhone).
- Verifica el despliegue comparando hashes de lo publicado.

## Diseño
- Móvil (≤900 px): pestañas abajo (Casa / Compras / Cocinar), cifras en una fila, deslizar ✓/✕.
- Compu (>900 px): 3 columnas a pantalla completa con scroll propio; tarjetas plegadas con vista previa grande. Se juzga a 2560 px.

## Sesiones en la nube
- Entorno **David · Proyectos**.
- `main` está protegida: solo entra por PR.
- PRs y merge con `gh api` (REST); `gh pr` no funciona.
