// Huevos y Yogur griego van directo a Compras flash cuando quedan en "Poco" o se acaban (pedido de David, 24-dic-2026).
// Solo estos dos. Si ya están en compras, se pasan a flash; nunca se duplican.
const FLASH_AUTO = ['huevos', 'yogur griego'];
function esFlashAuto_(ing) { return FLASH_AUTO.includes(String(ing || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()); }
function flashAuto_(ing) {
  if (!esFlashAuto_(ing)) return;
  ensureCol_('Lista_de_Compras', 'Flash');
  const L = rows_('Lista_de_Compras'), k = L.h.indexOf('Flash');
  L.rows.filter(c => c.Ingrediente === ing && !isTrue_(c.Comprado) && !isTrue_(c.Flash)).forEach(c => L.sh.getRange(c._r, k + 1).setValue(true));
}
