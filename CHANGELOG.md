# Historial de cambios

## 2026-12-27 — Aviso al panel al publicar
- Al publicar en `main`, GitHub Actions (`.github/workflows/panel.yml`) escribe la fila de esta app en el panel «Tus proyectos» del Escritorio (fecha y título del cambio). Sin claves: usa el token firmado de GitHub. No toca la app.

## 2026-12-25 — Icono nuevo
- Sartén con huevo sobre fondo amarillo, para distinguirla de las otras apps.

## 2026-12-25 — Vencidos a la vista y cabecera más corta
- Lo vencido dice «venció hace N días» en rojo (hoy en rojo, 1–2 días en ámbar) en todas las listas.
- Celular: los contadores salen solo en Casa; «Colapsar» pasa a ícono; el botón flotante dice «Súper» y sale solo en Compras.
- ✕ (se perdió) sale de las filas de Usar primero e Inventario: está en la ficha del producto y deslizando a la izquierda.
- Texto gris más claro para que se lea mejor.

## 2026-12-24 — Recetas por componentes y huevos/yogur a flash
- **Componentes:** pestaña nueva `Componentes` en la hoja (ID, Rol, Nombre, Ingredientes, Preparacion, Tiempo_min, Fuente). Rol: **Base** (carbohidrato, acompañamiento o protagonista), **Proteína** o **Salsa**. Una pieza sirve para varias recetas (p. ej. Fideos de huevo, Huevo revuelto, Arroz blanco).
- `Recetas` gana las columnas `Base`, `Proteina`, `Salsa` (nombre del componente), `Extras` (ingredientes sueltos) y `Opcionales` ("A / B", no cuentan como falta). `Ingredientes` sigue con la lista completa, así que Qué cocinar, el plan y Siri funcionan igual.
- 15 recetas existentes armadas con componentes (las de desayuno, shakes, sopas y descartadas quedan como plato entero). Nuevas: Fideos de huevo con pollo y salsa asiática, Pita con zaatar y huevo revuelto, Shake de mango y piña. Respaldo: "Cocina · Inventario v1 — respaldo 2026-12-24 (antes de componentes)".
- App: cada receta muestra sus piezas (🍚 base · 🍗 proteína · 🥣 salsa) y los opcionales. Tarjeta nueva **🧩 Armar plato** en Cocinar: eliges una pieza de cada grupo, ves qué tienes y qué falta, y lo mandas al plan de hoy o a compras.
- **Huevos y Yogur griego** van directo a compras flash cuando quedan en "Poco" o se acaban (si ya estaban en compras, pasan a flash; no se duplican). Backend: `FlashAuto.gs`; `setCantidad` acepta el id de la compra.
- **Fijos (⚡ rayito):** cada producto en casa tiene un rayito entre la cajita del día y el nombre. Encendido = fijo: cuando queda en "Poco" o se acaba, pasa solo a compras flash. Se guarda en la columna `Fijo` del Catalogo (`setFijo`). Huevos y Yogur griego empiezan como fijos.
- **Modo súper** muestra solo lo de compras flash, separado por las categorías del súper. El botón cuenta solo lo flash y se esconde si no hay nada en flash.
- Backend: archivos nuevos `Componentes.gs` y `FlashAuto.gs`; en `Code.gs`, `getData` devuelve `comps` y `cmp` por receta, y `addCompra_`/`setCantidad` llaman a FlashAuto.

## 2026-12-24 — Clave (PIN), como en Doctor
- Cocina pide una **clave** al abrir y después de 10 minutos fuera. La primera vez se crea desde la app (mínimo 6 caracteres; sirve una contraseña fuerte del llavero del iPhone, que la rellena con Face ID).
- **La comprueba el Apps Script en cada petición** (`backend/Pin.gs`): sin la clave no se lee ni se cambia nada, aunque alguien tenga la sesión de Google. En Propiedades del script solo queda su huella (`PIN_HASH`, HMAC-SHA256 con sal al azar `PIN_SAL`); la clave no está en el repo. 5 errores seguidos → 15 minutos sin poder probar.
- **Cifra en el teléfono** la copia del inventario (`cocina_cache_v1`) y la cola de cambios (`cocina_out_v1`) con AES-GCM; la llave va envuelta con PBKDF2 (600 000 vueltas) en `cocina_lock_v1`. Abre sin conexión con la copia cifrada.
- 🔒 arriba: bloquear ahora o cambiar la clave. ¿Olvidada? `borrarPin()` en el editor y la app pide una nueva (los datos de la hoja no se tocan).
- Siri (`{key, texto}`) no cambia: sigue con `CAPTURA_KEY`. El ícono Súper y `?super=1` abren el súper después de la clave.
- Mientras el Apps Script no tenga `Pin.gs`, la app sigue funcionando como antes (sin clave).
- Estado: probado en navegador con servidor simulado (vista previa); sin probar en iPhone ni con el Apps Script real.

## 2026-11-25 — Repo propio
- Cocina sale del repo de SHAAH a `trypartylol-max/cocina` (URL nueva: `/cocina/`). La ruta vieja `/shaah/cocina/` redirige aquí.
- Configuración separada en `config.js`; backend versionado en `backend/`.

## 2026-11-24/25 — Historia previa (en el repo de SHAAH, PRs #141–#152)
- Front-end en GitHub Pages con Apps Script como API (login de Google, solo el dueño).
- Lo consumido, perdido o cocinado vuelve a Compras; Compras flash; ✕ Retirar.
- Aviso diario como campana con hora configurable.
- Móvil: pestañas Casa/Compras/Cocinar, deslizar ✓/✕, cifras compactas, Agregar simple, resumen del mes.
- Usar primero (vencido/hoy/mañana/en N días, receta sugerida, botar vencidos, ⏳ Todavía está bueno).
- Inventario con filtros por lugar, cantidad ●●○ y menú por fila; Qué cocinar top 3; KPIs Cocinar ya / Flash.
- Compu: 3 columnas a pantalla completa; tarjetas plegadas con vista previa grande.
- Auto-actualización (version.json) y safe-area en iPhone.

## 2026-11-26 — Mover de lugar y de categoría
- En la ficha de un producto (tocar la fila o ⏳): botones de **Lugar** (Congelador / Nevera / Despensa / Encimera) y selector de **Categoría**.
- El cambio se guarda en el inventario y en el catálogo, así que la próxima compra de ese producto ya entra en su sitio y en compras sale en el pasillo correcto.
- Backend: nueva función `mover(id, ubi, cat)` (versión 25 de la implementación). Copia de `backend/Code.gs` sincronizada con el código vivo (incluye `autorizarDrive` y OCR con 'iw').

## 2026-11-26 — Cambiar el nombre de un producto
- ✎ en la ficha del producto (en casa) y tocando el nombre en Compras. Cambia el nombre en casa, en compras y en el catálogo; el nombre viejo queda retirado y no vuelve a compras.
- Si el producto era una sobra o "Cocinado" (p. ej. "Brisket cocinado" → "Brisket"), pasa a producto normal: al acabarse vuelve a compras con el nombre nuevo.
- Backend: `renombrar(viejo, nuevo)` (versión 26 de la implementación).

## 2026-11-26 — Ful como el edamame
- Ful / פול / habas verdes se clasifican como Verduras, congelado, en el Congelador (igual que el edamame). פול sale de Legumbres. Backend versión 27.

## 2026-11-29 — Limpieza de datos y categorías de no-comida
- "Hogar" se divide en **Higiene** (papel de flojo, pasta de dientes, enjuague, ambientador…) y **Productos de cocina** (papel aluminio, desengrasante, esponjas, bolsas…), en el clasificador del servidor y del front-end.
- Clasificador: yuca, shuit y ají amarillo.
- Lo consumido o cocinado vuelve a compras con origen **Se acabó** (antes "Consumido"/"Cocinado").
- Backend: `limpiezaV1` (una vez, desde el editor) — fechas en hora de Israel y formato yyyy-mm-dd (la hoja estaba en hora de Los Ángeles), nombres duplicados/en minúscula unificados (tomate, jerusalem artichoke → Topinambur…), Hogar → Higiene/Productos de cocina, origen corregido, ingredientes de recetas al catálogo.
- Backend: `claudeCargar` / `cargar_` para cargar recetas, compras o cosas en casa desde el editor.
- Backend publicado como **versión 28**; `limpiezaV1` ya ejecutada (respaldo previo: "Cocina · Inventario v1 — respaldo 2026-11-29").

## 2026-12-07 — Aviso visible en el móvil
- El aviso de abajo (con "Deshacer") quedaba en parte detrás de la barra de pestañas y del borde inferior del iPhone. Ahora flota encima de las pestañas, respeta el safe-area y nunca es más ancho que la pantalla.

## 2026-12-07 — Búsqueda legible en el móvil
- Los resultados "En casa" de la búsqueda usaban la fila con 5 botones (poco / ⚡ / se acabó / ✓ / ✕) y el nombre quedaba en una sola letra. Ahora usan la fila compacta del inventario: nombre completo, lugar y vencimiento, cantidad ●●○, ✓ y ✕. Tocar la fila abre la ficha con el resto de acciones.
- La ficha de un producto (tocar la fila) muestra la **receta sugerida** completa: ingredientes que tienes/faltan, pasos, "Agregar lo que falta" y "Cociné esto". En la fila de "Usar primero" el nombre de la receta quedaba cortado.

## 2026-12-08 — Receta sugerida plegada
- En la ficha del producto la receta sugerida queda plegada en una línea ("👨‍🍳 nombre de la receta ›"); se abre al tocarla.
- Al abrirla: nombre completo en la línea de arriba (sin repetirlo), tipo y minutos, ingredientes, pasos como texto limpio, y dos botones en fila — **✓ Cociné esto** (verde) y **🛒 Agregar faltantes** —; "Quitar receta" pasa a un enlace pequeño.

## 2026-12-08 — Auditoría
- **Fechas:** las filas nuevas salían como `12/7/2026`; ahora toda fila nueva lleva formato `yyyy-mm-dd` y se normalizaron 581 celdas.
- **Pasos de recetas en el móvil:** ya no salen en una caja gris (el CSS del botón "⋯" usaba la clase `.more`; ahora `#aMore`).
- **Guardado a prueba de mala señal:** cola local con reintentos cada 15 s, al volver la conexión o al abrir la app; muestra "N por guardar".
- **⏳ con límite:** se cuentan las extensiones (`Extensiones`); desde la 3.ª la ficha pregunta "¿de verdad sigue ahí y bueno?".
- **🧹 Repasar casa:** botón en Inventario con lo que lleva tiempo sin confirmar (perecederos 7 días, resto 21, congelador no); "Sigue", "se acabó" o ✕, y "Todo lo demás sigue". Columna `Revisado`.
- **Cociné esto** marca la receta como Probada.
- **Captura por Siri** sin abrir la app (ver CLAUDE.md).
- Datos: Pollo para nagets → nuggets, Ful → Conservas, Aire comprimido → Productos de cocina, menú viejo borrado, hoja Panel (AppSheet) borrada, `limpiezaV1` fuera del código. Backend versión 29. Respaldo: "Cocina · Inventario v1 — respaldo 2026-12-08".

## 2026-12-09 — Categorías corregidas
- Nueva categoría **Limpieza** 🧽 (desengrasante, esponjas, ambientador, aire comprimido, jabón, lejía…). **Productos de cocina** 🧻 queda para papeles, bolsas y film. Cuidado personal (pasta de dientes, Listerine, champú…) y lo de regalo van a **Otro**. "Higiene" desaparece.
- **Ful** vuelve a ser verdura congelada (congelador).
- Revisión: Batata chips → tipo Congelado; Topinambur → perecedero (6 días).
- Backend versión 30.
- Ajuste: vuelve **Higiene** (pasta de dientes, Listerine, champú…); **Aire comprimido** y lo de regalo → Otro. En Compras e Inventario todo lo que no es comida se agrupa en **Otros**, con subgrupos Higiene / Limpieza / Productos de cocina / Otros; en el selector de categoría van en un grupo "Otros". Backend versión 31.

## 2026-12-09 — Plan de comidas
- La tarjeta "Menú de la semana" pasa a ser **Plan de comidas**: 7 días, en cada uno escribes lo que vas a comer (varios platos) con autocompletado de tus recetas. Si el texto coincide con una receta ("mac and cheese con extra queso…" → Mac and cheese vegetariano) queda ligado: muestra 👨‍🍳 y cuánto falta, y al tocarlo abre la receta. Pestaña nueva **Plan** en la hoja; el aviso del mediodía dice "Plan de hoy".
- Siri: "mañana quiero hacerme un smoothie…", "el viernes voy a cocinar…" → al plan de ese día.
- El grupo **Otros** (no comida) de Compras e Inventario viene plegado, para no alargar las listas; se abre a mano.
- Backend versión 32 (Plan). La "Sopa de lentejas rojas con coco" elegida para hoy pasó al Plan.

## 2026-12-09 — Se actualiza sola al volver
- Al volver a la app (por ejemplo después de anotar algo con Siri) trae los datos nuevos del servidor al instante; además se refresca cada 45 s mientras está abierta. Antes solo cargaba al abrirla desde cero o con ↻.

## 2026-12-13 — Vencimiento renovado en la ficha
- La sección "Todavía está bueno · vence en… +1/+2/+3/+1 semana" pasa a un bloque **⏳ Vence** con el estado actual en color (vencido / hoy / mañana / en N días + fecha) y atajos en una fila: **Hoy · Mañana · +3 días · +1 sem · 📅** (calendario para cualquier fecha). La opción marcada es la fecha actual.
- Elegir una fecha anterior a la actual = "usar antes" (no cuenta como extensión); posterior = extender (cuenta para el aviso de la 3.ª vez). "Quitar fecha manual" deshace el "usar antes".
- El botón "⚡ Usar primero" de la ficha se quita (lo cubren Hoy / Mañana).

## 2026-12-14 — Cinco mejoras (backend v33)
- **Plan → compras:** botón "🛒 Falta para el plan" bajo el plan de comidas; pasa a Compras lo que falta para las recetas de los próximos 7 días.
- **Siri responde:** preguntas por el atajo ("¿qué tengo que usar?", "¿qué como hoy/mañana?", "¿qué falta comprar?", "¿tengo X?"). `consultar_` en `capturar`. "tengo X" sin signo de pregunta sigue agregando a casa.
- **Modo súper:** botón en Compras; lista a pantalla completa por pasillo, letra grande, pantalla encendida (Wake Lock); tocar = comprado → casa con su fecha.
- **Botados:** `getData` devuelve `bot` (botados en 90 días) y `mes.prev`; en compras aparece "⚠ se botó ×N · compra menos" y el resumen del mes compara con el mes anterior.
- **Juntar repetidos:** botón 🔁 en Inventario; deja una sola fila (la de fecha más lejana), las demás salen como `Eliminado` (no vuelven a compras).
- Datos: Yogur griego y Salsa aioli → Nevera (inventario y catálogo).

## 2026-12-16 — Ajustes de vista (móvil y compu)
- Solo presentación (CSS en `index.html`); sin cambios de funciones, textos ni datos.
- Móvil: botones y zonas táctiles de al menos ~40 px (✓ ✕ ⏳ ⚡, filtros, chips, ✕ del plan, casillas); nombres y detalles de las filas en hasta 2 líneas en vez de cortarse; "⋯ 📷 +" del Agregar abierto ya no se aplastan; la ficha con nombre largo ya no tapa "Cerrar"; cantidad lleno/medio/poco en una fila; el modo súper respeta la muesca del iPhone.
- Compu: el campo Agregar ya no queda estrecho; en cada columna solo la última tarjeta abierta llena el alto (sin hueco vacío dentro de "Usar primero" a 2560 px); las vistas previas largas ("Mañana · …") y los recuadros del inventario ya no se salen de la tarjeta.
- Ambos: la insignia "vencido/mañana" cabe en su recuadro; fondo oscuro también fuera del degradado.

## 2026-12-18 — Modo súper a un toque
- Móvil: botón flotante 🛒 redondo abajo a la derecha, encima de las pestañas, con el número de cosas por comprar. Se ve en Casa, Compras y Cocinar mientras la lista tenga algo.
- Compu: botón "🛒 Modo súper · N" arriba a la derecha de la cabecera.
- Los dos abren el modo súper; el botón de la tarjeta Compras sigue igual. Con el botón flotante visible, el aviso de abajo sube para no taparse.

## 2026-12-18 — Link directo al modo súper (para Siri)
- `…/cocina/?super=1` (o `#super`) abre Cocina con el modo súper ya abierto, también con la lista vacía ("Todo comprado"). Se abre una sola vez: el parámetro se quita del link, así que recargar no lo vuelve a abrir.
- Si al abrir llega una versión nueva y la app se recarga sola, el modo súper sigue abierto.
- Pensado para un atajo de iPhone "Modo súper" (Abrir URL), sin ícono nuevo en la pantalla de inicio.
- Compu: con la tarjeta de Compras plegada, el botón "🛒 Modo súper · N" sigue visible debajo de la vista previa.

## 2026-12-18 — Arreglo del link al modo súper
- El link `?super=1` ya no se pierde si la app pide entrar con Google antes de cargar (se guarda en la sesión del navegador hasta abrir el súper).
- Si añades Cocina a la pantalla de inicio desde ese link, el ícono se llama "Súper" y abre directo en el modo súper (`manifest-super.webmanifest`). El ícono normal de Cocina sigue igual.
