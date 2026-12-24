/* VISTA PREVIA: servidor simulado en el navegador (misma lógica que backend/Pin.gs). Nada sale de aquí. */
const DEMO_Q = new URL(location.href).searchParams;
if (DEMO_Q.has('abrir')) { localStorage.setItem('cocina_lock_v1', '{"v":1,"salt":"ppWhnDwNfjwybUD3l0DHjQ==","iter":600000,"iv":"e0IcbuTDaGKlQ6Hi","ct":"2FaofxnNEVpuHcoWtei9KdFXPbrxwij2hSD31kggPAk48yQHufS2iiYMKhW5qs6D"}'); localStorage.setItem('demo_srv', '{"h":"demo-123456"}'); }
if (DEMO_Q.has('reset')) { localStorage.clear(); const u = new URL(location.href); u.searchParams.delete('reset'); history.replaceState(null, '', u); }
function demoServer(body) {
  const b = JSON.parse(body), a = b.args || [];
  const S = JSON.parse(localStorage.getItem('demo_srv') || '{}'), sv = () => localStorage.setItem('demo_srv', JSON.stringify(S));
  const no = e => ({ ok: false, error: e });
  if (DEMO_Q.has('viejo')) { if (/^pin/.test(b.fn)) return no('función no permitida'); }
  else {
    if (b.fn === 'pinEstado') return { ok: true, data: { hay: !!S.h } };
    if (b.fn === 'pinCrear') { if (S.h) return no('pin_ya'); if (!a[0] || a[0].length < 6) return no('La clave necesita al menos 6 caracteres.'); S.h = a[0]; sv(); return { ok: true, data: true }; }
    if (!S.h) return no('pin_falta');
    if (!b.pin) return no('pin');
    if ((S.f || 0) >= 5) return no('pin_bloqueado');
    if (b.pin !== S.h) { S.f = (S.f || 0) + 1; sv(); return no(S.f >= 5 ? 'pin_bloqueado' : 'pin'); }
    S.f = 0; sv();
    if (b.fn === 'pinProbar') return { ok: true, data: true };
    if (b.fn === 'pinCambiar') { if (!a[0] || a[0].length < 6) return no('La clave necesita al menos 6 caracteres.'); S.h = a[0]; sv(); return { ok: true, data: true }; }
  }
  window.DEMO_LOG = (window.DEMO_LOG || []).concat(b.fn);
  if (b.fn === 'getData') return { ok: true, data: demoData() };
  return { ok: true, data: 'ok' };
}
function demoData() {
  const t = new Date(), f = d => { const x = new Date(t); x.setDate(x.getDate() + d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const I = (id, n, cat, ubi, cant, d) => ({ id, n, cat, tipo: 'Perecedero', ubi, cant, nota: '', entrada: f(-3), v0: d == null ? '' : f(d), usar: '', vence: d == null ? '' : f(d), dias: d, urg: '', ext: 0, rev: '' });
  const inv = [I('I1', 'Tomate', 'Verduras', 'Nevera', 'Medio', 1), I('I2', 'Yogur', 'Lácteos y huevos', 'Nevera', 'Lleno', 0), I('I3', 'Pollo', 'Carnes y pescados', 'Congelador', 'Lleno', 40), I('I4', 'Arroz', 'Granos y pastas', 'Despensa', 'Poco', null), I('I5', 'Pan', 'Panes', 'Encimera', 'Medio', 2), I('I6', 'Huevos', 'Lácteos y huevos', 'Nevera', 'Lleno', 9)];
  const R = (id, n, ing) => ({ id, n, tipo: 'Almuerzo', pasos: '', estado: 'Activa', flex: '', min: 30, link: '', ing });
  return { hoy: f(0), inv, rec: [R('R1', 'Arroz con pollo', ['Arroz', 'Pollo', 'Tomate']), R('R2', 'Shakshuka', ['Huevos', 'Tomate', 'Pan']), R('R3', 'Tostadas', ['Pan', 'Huevos', 'Palta'])],
    compras: [{ id: 'C1', n: 'Leche', nota: '', origen: 'Manual', flash: true }, { id: 'C2', n: 'Palta', nota: '', origen: 'Se acabó', flash: false }, { id: 'C3', n: 'Cebolla', nota: '', origen: 'Manual', flash: false }],
    cat: [], hist: {}, bot: {}, menu: [], plan: [], aviso: false, avisoHora: '12:00', mes: null };
}
/* Cocina — puente con la API de Apps Script (sustituye a google.script.run).
   La sesión es la de Google de SHAAH (mismo sitio). Este archivo no contiene datos personales. */
const COCINA_API = (window.COCINA_CFG || {}).api;
const COCINA_SB_URL = 'https://llpyxktcfubhmthqujpa.supabase.co';
const COCINA_SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxscHl4a3RjZnViaG10aHF1anBhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk4MTQyMzEsImV4cCI6MjA5NTM5MDIzMX0.4dutcaJzjhuR9IQRlpBetGgLalaSZCiEDdl3oSI_f2A';
let cocinaSb = null;
try { if (window.supabase) cocinaSb = window.supabase.createClient(COCINA_SB_URL, COCINA_SB_ANON, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce', storage: window.localStorage } }); } catch (e) {}

function cocinaLogin(msg) {
  const el = document.getElementById('login'); if (!el) return;
  el.hidden = false;
  document.getElementById('loginErr').textContent = msg || '';
}
document.addEventListener('DOMContentLoaded', () => {
  const b = document.getElementById('loginBtn'); if (!b) return;
  b.addEventListener('click', async () => {
    if (!cocinaSb) { cocinaLogin('No se pudo cargar el inicio de sesión.'); return; }
    const { error } = await cocinaSb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
    if (error) cocinaLogin(error.message);
  });
});
async function cocinaToken() {
  return 'demo';
  try { const r = await cocinaSb.auth.getSession(); return (r && r.data && r.data.session && r.data.session.access_token) || null; } catch (e) { return null; }
}
// opt.pin: clave concreta para las llamadas de la pantalla de la clave (lock.js). Sin opt, la de la app abierta.
async function cocinaCall(fn, args, opt) {
  const L = typeof COCINA_LOCK !== 'undefined' ? COCINA_LOCK : null; // const global: no está en window
  if (!opt && L && L.locked()) { const x = new Error(''); x.net = true; throw x; } // bloqueada: espera a la clave, sin gastar intentos
  const jwt = await cocinaToken();
  if (!jwt) { cocinaLogin(); const x = new Error('Inicia sesión'); x.net = true; throw x; }
  const pin = opt ? opt.pin : (L ? L.pin() : null);
  const body = JSON.stringify(pin ? { jwt, pin, fn, args } : { jwt, fn, args });
  let j;
  try { await new Promise(r => setTimeout(r, 350)); if (window.DEMO_OFF) throw 0; j = demoServer(body); }
  catch (e) { const x = new Error('sin conexión'); x.net = true; throw x; } // red caída o respuesta no válida: se reintenta
  if (!j.ok) {
    if (j.error === 'auth') cocinaLogin('Esta cuenta no tiene acceso. Entra con la tuya.');
    const pinErr = /^pin(_falta|_bloqueado)?$/.test(j.error);
    if (pinErr && !opt && L) L.onServer(j.error);
    const x = new Error(j.error === 'auth' ? 'Sin acceso' : pinErr ? 'Falta la clave' : (j.error || 'error'));
    x.code = j.error; if (pinErr && !opt) x.net = true; // lo que no se guardó queda en la cola hasta poner la clave
    throw x;
  }
  document.getElementById('login').hidden = true;
  return j.data;
}
/* Imita google.script.run: GS().withSuccessHandler(f).withFailureHandler(g).funcion(...args) */
function GS() {
  let ok = () => {}, fail = () => {};
  const p = new Proxy({}, { get(_, k) {
    if (k === 'withSuccessHandler') return f => { ok = f; return p; };
    if (k === 'withFailureHandler') return f => { fail = f; return p; };
    return (...args) => { cocinaCall(k, args).then(v => ok(v), e => fail(e instanceof Error ? e : new Error(String(e)))); };
  } });
  return p;
}
