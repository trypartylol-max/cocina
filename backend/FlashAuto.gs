// "Fijos": productos que pasan solos a Compras flash cuando quedan en "Poco" o se acaban (pedido de David, 24-dic-2026).
// Se marcan con el rayito en la app (columna Fijo del Catalogo). Empezaron como fijos Huevos y Yogur griego.
// Si ya están en compras, se pasan a flash; nunca se duplican.
function esFlashAuto_(ing) { const c = rows_('Catalogo').rows.find(x => x.Ingrediente === ing); return !!c && isTrue_(c.Fijo); }
function flashAuto_(ing) {
  if (!esFlashAuto_(ing)) return;
  ensureCol_('Lista_de_Compras', 'Flash');
  const L = rows_('Lista_de_Compras'), k = L.h.indexOf('Flash');
  L.rows.filter(c => c.Ingrediente === ing && !isTrue_(c.Comprado) && !isTrue_(c.Flash)).forEach(c => L.sh.getRange(c._r, k + 1).setValue(true));
}
// Rayito de la app: marca o quita un fijo. Si se marca y ya queda poco en casa, va a flash enseguida.
function setFijo(ing, on, cid) {
  ing = String(ing || '').trim(); if (!ing) throw new Error('Falta el producto');
  ensureCol_('Catalogo', 'Fijo'); ensureCat_(ing);
  const C = rows_('Catalogo'), k = C.h.indexOf('Fijo');
  C.rows.filter(c => c.Ingrediente === ing).forEach(c => C.sh.getRange(c._r, k + 1).setValue(!!on));
  if (on && rows_('Inventario').rows.some(o => o.Ingrediente === ing && !o.Salida && o.Cantidad === 'Poco')) addCompra_(ing, 'Queda poco', cid);
  return 'ok';
}
