// Componentes de recetas: piezas que se combinan entre platos.
// Pestaña "Componentes": ID, Rol (Base | Proteína | Salsa), Nombre, Ingredientes ("A , B"), Preparacion, Tiempo_min, Fuente.
//   Base = el carbohidrato, el acompañamiento o el protagonista del plato (fideos, arroz, pita con zaatar...).
// En "Recetas": Base, Proteina, Salsa (nombre del componente), Extras (ingredientes sueltos) y Opcionales ("A / B", no cuentan para "falta").
// La columna Ingredientes de cada receta sigue siendo la lista completa: Qué cocinar, el plan y Siri la usan igual que antes.
function componentes_() {
  if (!sh_('Componentes')) return [];
  return rows_('Componentes').rows.map(c => ({ id: c.ID, rol: String(c.Rol || '').trim(), n: String(c.Nombre || '').trim(), ing: split_(c.Ingredientes), prep: String(c.Preparacion || ''), min: c.Tiempo_min || '' })).filter(c => c.n);
}
function recComp_(r) {
  const o = {};
  [['Base', 'base'], ['Proteina', 'proteina'], ['Salsa', 'salsa']].forEach(k => { if (r[k[0]]) o[k[1]] = String(r[k[0]]).trim(); });
  if (r.Extras) o.extras = split_(r.Extras);
  if (r.Opcionales) o.opc = String(r.Opcionales).split('/').map(s => s.trim()).filter(Boolean);
  return o;
}
