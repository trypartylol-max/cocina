// ===== Clave (PIN) de Cocina =====
// Sin la clave, la API no lee ni cambia nada (aunque la sesión de Google sea la tuya).
// La clave NO está en el repo ni en este código: en Propiedades del script solo se guarda su huella
// (PIN_HASH = HMAC-SHA256 de la clave con una sal al azar, PIN_SAL). La primera vez se crea desde la app.
// ¿La olvidaste? Ejecuta borrarPin() aquí en el editor: la app te pedirá una nueva (los datos de la hoja no se tocan).
// La captura por Siri ({key, texto}) no pasa por aquí: sigue con su propia clave (CAPTURA_KEY).
const PIN_MIN = 6, PIN_INTENTOS = 5, PIN_ESPERA = 900; // 5 errores seguidos → 15 minutos sin poder probar

// Se llama desde doPost después de comprobar la sesión de Google.
// Devuelve la respuesta si la petición termina aquí (funciones de la clave o clave mala), o null para seguir.
function pinPuerta_(b) {
  const a = b.args || [];
  if (b.fn === 'pinEstado') return { ok: true, data: { hay: !!pinHash_() } };
  if (b.fn === 'pinCrear') return pinCrear_(a[0]);
  const mal = pinMal_(b.pin); if (mal) return mal;
  if (b.fn === 'pinProbar') return { ok: true, data: true };
  if (b.fn === 'pinCambiar') return pinGuardar_(a[0]);
  return null;
}
function pinHash_() { return PropertiesService.getScriptProperties().getProperty('PIN_HASH'); }
function pinHuella_(pin) {
  const P = PropertiesService.getScriptProperties(); let sal = P.getProperty('PIN_SAL');
  if (!sal) { sal = Utilities.getUuid() + Utilities.getUuid(); P.setProperty('PIN_SAL', sal); }
  return Utilities.base64Encode(Utilities.computeHmacSha256Signature(String(pin), sal));
}
function pinIgual_(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
function pinMal_(pin) {
  const h = pinHash_(); if (!h) return { ok: false, error: 'pin_falta' };
  if (!pin) return { ok: false, error: 'pin' }; // sin clave (app vieja o bloqueada): no cuenta como intento
  const C = CacheService.getScriptCache(), n = Number(C.get('pin_fallos') || 0);
  if (n >= PIN_INTENTOS) return { ok: false, error: 'pin_bloqueado' };
  if (pinIgual_(pinHuella_(pin), h)) { if (n) C.remove('pin_fallos'); return null; }
  C.put('pin_fallos', String(n + 1), PIN_ESPERA);
  return { ok: false, error: n + 1 >= PIN_INTENTOS ? 'pin_bloqueado' : 'pin' };
}
function pinCrear_(pin) {
  const L = LockService.getScriptLock(); L.waitLock(10000);
  try { return pinHash_() ? { ok: false, error: 'pin_ya' } : pinGuardar_(pin); } finally { L.releaseLock(); }
}
function pinGuardar_(pin) {
  if (!pin || String(pin).length < PIN_MIN) return { ok: false, error: 'La clave necesita al menos ' + PIN_MIN + ' caracteres.' };
  PropertiesService.getScriptProperties().setProperty('PIN_HASH', pinHuella_(pin));
  CacheService.getScriptCache().remove('pin_fallos');
  return { ok: true, data: true };
}
// Ejecutar desde el editor si olvidaste la clave. La app te pedirá crear una nueva.
function borrarPin() {
  PropertiesService.getScriptProperties().deleteProperty('PIN_HASH');
  CacheService.getScriptCache().remove('pin_fallos');
  Logger.log('Clave borrada. Abre Cocina y crea una nueva.');
}
