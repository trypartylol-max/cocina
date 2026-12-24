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
  if (!cocinaSb) return null;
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
  try { const r = await fetch(COCINA_API, { method: 'POST', body, keepalive: body.length < 60000 }); j = await r.json(); }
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
