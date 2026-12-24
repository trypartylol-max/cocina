/* Cocina — clave (PIN), como en Doctor.
   - La clave la comprueba el Apps Script en cada petición (Pin.gs): sin ella no se lee ni se cambia nada.
   - Además cifra en este teléfono la copia del inventario y la cola de cambios (AES-GCM de 256 bits;
     esa llave va envuelta con otra derivada de la clave con PBKDF2-SHA-256). Cambiar la clave solo vuelve a envolverla.
   - La clave solo vive en memoria mientras la app está abierta; tras 10 minutos fuera se vuelve a pedir.
   - Mientras el Apps Script no tenga la clave nueva instalada, la app funciona como antes (sin clave). */
const COCINA_LOCK = (() => {
  const REC = 'cocina_lock_v1', ITER = 600000, AUTOLOCK = 10 * 60e3, MIN = 6;
  const te = new TextEncoder(), td = new TextDecoder(), S = () => crypto.subtle, AES = 'AES-GCM';
  const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const rnd = n => crypto.getRandomValues(new Uint8Array(n));
  async function derive(pin, salt, iter) {
    const base = await S().importKey('raw', te.encode(pin), 'PBKDF2', false, ['deriveKey']);
    return S().deriveKey({ name: 'PBKDF2', salt: unb64(salt), iterations: iter, hash: 'SHA-256' }, base, { name: AES, length: 256 }, false, ['wrapKey', 'unwrapKey']);
  }
  const newKey = () => S().generateKey({ name: AES, length: 256 }, true, ['encrypt', 'decrypt']);
  async function makeRec(pin, k) { const salt = b64(rnd(16)), iv = rnd(12); const ct = await S().wrapKey('raw', k, await derive(pin, salt, ITER), { name: AES, iv }); return { v: 1, salt, iter: ITER, iv: b64(iv), ct: b64(ct) }; }
  async function openRec(R, pin) { try { return await S().unwrapKey('raw', unb64(R.ct), await derive(pin, R.salt, R.iter), { name: AES, iv: unb64(R.iv) }, { name: AES }, true, ['encrypt', 'decrypt']); } catch (e) { return null; } }
  async function encStr(s, k) { const iv = rnd(12); return { enc: 1, iv: b64(iv), ct: b64(await S().encrypt({ name: AES, iv }, k, te.encode(s))) }; }
  async function decStr(o, k) { return td.decode(await S().decrypt({ name: AES, iv: unb64(o.iv) }, k, unb64(o.ct))); }
  const rec = () => { try { return JSON.parse(localStorage.getItem(REC)); } catch (e) { return null; } };

  let key = null, pin = null, free = false, booted = false, hooks = {}, mode = '';
  const unlocked = () => free || !!(key && pin);

  // ---------- copia local (cifrada si hay llave) ----------
  async function get(name) {
    let o; try { o = JSON.parse(localStorage.getItem(name)); } catch (e) { return null; }
    if (!o || !o.enc) return o;
    if (!key) return null;
    try { return JSON.parse(await decStr(o, key)); } catch (e) { return null; }
  }
  let chain = Promise.resolve();
  function put(name, val) {
    const s = JSON.stringify(val);
    if (key) chain = chain.then(async () => { const o = await encStr(s, key); if (key) localStorage.setItem(name, JSON.stringify(o)); }).catch(() => {});
    else if (free) try { localStorage.setItem(name, s); } catch (e) {}
  }
  const wipe = () => ['cocina_cache_v1', 'cocina_out_v1', REC].forEach(k => localStorage.removeItem(k));

  // ---------- pantalla ----------
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function show(m, err) {
    mode = m; const el = $('lock'); if (!el) return;
    const two = m === 'crear' || m === 'cambiar', ac = two ? 'new-password' : 'current-password';
    const T = { abrir: ['🔒 Cocina', 'Escribe tu clave.'], crear: ['🔒 Crea tu clave', 'Desde ahora Cocina pide una clave para ver o cambiar el inventario. Mínimo ' + MIN + ' caracteres; puedes usar una contraseña fuerte del llavero.'], cambiar: ['Cambiar la clave', 'Escribe la clave nueva dos veces.'], ajustes: ['🔒 Clave', 'Cocina pide la clave al abrir y después de 10 minutos fuera.'], espera: ['🔒 Cocina', 'Comprobando…'], red: ['🔒 Cocina', 'Sin conexión. Conéctate para poner tu clave la primera vez.'], fallo: ['🔒 Cocina', 'No pude comprobar la clave.'] }[m];
    let h = '<div class="box"><h2>' + T[0] + '</h2><p>' + T[1] + '</p>';
    if (m === 'abrir' || two) h += '<form id="lkF" autocomplete="on"><input type="text" name="username" autocomplete="username" value="Cocina" readonly hidden>' +
      '<input type="password" id="lkA" autocomplete="' + ac + '" placeholder="' + (two ? 'Clave nueva' : 'Clave') + '" aria-label="Clave" enterkeyhint="' + (two ? 'next' : 'go') + '" autocapitalize="off" spellcheck="false">' +
      (two ? '<input type="password" id="lkB" autocomplete="new-password" placeholder="Repite la clave" aria-label="Repite la clave" enterkeyhint="go" autocapitalize="off" spellcheck="false">' : '') +
      '<button class="go" type="submit">' + (m === 'abrir' ? 'Abrir' : 'Guardar') + '</button></form>';
    if (m === 'ajustes') h += '<div class="lkrow"><button type="button" data-lk="ahora">Bloquear ahora</button><button type="button" data-lk="cambiar">Cambiar la clave</button></div>';
    if (m === 'red' || m === 'fallo') h += '<div class="lkrow"><button type="button" data-lk="reintentar">Reintentar</button></div>';
    if (m === 'cambiar' || m === 'ajustes') h += '<button class="lkx" type="button" data-lk="cerrar">Cerrar</button>';
    h += '<div class="err" id="lkE" role="alert">' + esc(err || '') + '</div>';
    if (m === 'abrir') h += '<details class="lkf"><summary>Olvidé la clave</summary><p>Tus datos están en tu hoja de Google: no se pierden. En el editor del Apps Script de Cocina elige la función <b>borrarPin</b> y toca ▷ Ejecutar. Después toca aquí y crea una clave nueva. Lo que este teléfono no alcanzó a guardar se pierde.</p><button type="button" data-lk="olvide">Ya la borré: empezar de nuevo aquí</button></details>';
    el.innerHTML = h + '</div>'; el.hidden = false;
    const a = $('lkA'); if (a) setTimeout(() => a.focus(), 50);
  }
  const hide = () => { const el = $('lock'); if (el) { el.hidden = true; el.innerHTML = ''; } mode = ''; };
  const say = t => { const e = $('lkE'); if (e) e.textContent = t; };
  const wait = on => { const f = $('lkF'); if (f) f.querySelectorAll('input,button').forEach(x => { x.disabled = on; }); if (on) say('Comprobando…'); };
  const MSG = { pin: 'Clave incorrecta.', pin_bloqueado: 'Demasiados intentos. Espera 15 minutos.', pin_ya: 'Ya tienes una clave. Escríbela.', pin_falta: 'Todavía no hay clave. Créala.' };

  // Llamada al Apps Script con una clave concreta (antes de desbloquear). Devuelve [código de error o null, datos].
  async function ask(fn, args, p) {
    try { return [null, await cocinaCall(fn, args || [], { pin: p })]; }
    catch (e) { return [e.code || (e.net ? 'red' : e.message)]; }
  }

  async function ready(p, k) { // la clave ya es buena: deja la app abierta
    key = k; pin = p; free = false;
    localStorage.setItem(REC, JSON.stringify(await makeRec(p, k)));
    hide();
    if (!booted) { booted = true; hooks.boot(); } else hooks.again();
  }

  async function submit() {
    const a = ($('lkA') || {}).value || '', b = ($('lkB') || {}).value;
    if (mode === 'abrir') {
      if (!a) return;
      wait(true);
      const R = rec(), k = R ? await openRec(R, a) : null;
      if (k) return ready(a, k);
      // No abre la copia de este teléfono (o no hay): pregunta al Apps Script. Si la acepta, la copia local era de otra clave.
      const [e] = await ask('pinProbar', [], a);
      if (!e) { if (R && !key) wipe(); return ready(a, key || await newKey()); }
      wait(false);
      if (e === 'pin_falta') return show('crear', MSG.pin_falta);
      return say(e === 'red' ? 'Sin conexión.' : (MSG[e] || e));
    }
    if (mode === 'crear' || mode === 'cambiar') {
      if (a.length < MIN) return say('Mínimo ' + MIN + ' caracteres.');
      if (a !== b) return say('Las dos no coinciden.');
      wait(true);
      const was = mode, [e] = was === 'crear' ? await ask('pinCrear', [a], null) : await ask('pinCambiar', [a], pin);
      wait(false);
      if (e === 'pin_ya') return show('abrir', MSG.pin_ya);
      if (e) return say(e === 'red' ? 'Sin conexión.' : (MSG[e] || e));
      const k = key || await newKey();
      if (!key && rec()) wipe(); // había una copia cifrada con una clave borrada: no se puede abrir
      const wasBooted = booted; await ready(a, k);
      if (wasBooted && typeof toast === 'function') toast(was === 'cambiar' ? 'Clave cambiada' : 'Clave guardada');
    }
  }

  document.addEventListener('submit', e => { if (e.target.id !== 'lkF') return; e.preventDefault(); submit(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-lk]'); if (!b) return;
    const k = b.dataset.lk;
    if (k === 'ahora') location.reload();
    else if (k === 'cambiar') show('cambiar');
    else if (k === 'cerrar') hide();
    else if (k === 'reintentar') first();
    else if (k === 'olvide') { if (confirm('¿Borrar la copia de este teléfono y crear una clave nueva?')) { wipe(); location.reload(); } }
  });
  // Tras 10 minutos fuera, se cierra (la clave sale de la memoria).
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') hiddenAt = Date.now();
    else if (hiddenAt && key && Date.now() - hiddenAt > AUTOLOCK) location.reload();
  });

  // Primera vez en este teléfono: pregunta al Apps Script si ya hay clave.
  async function first() {
    show('espera');
    if (!(await cocinaToken())) { hide(); cocinaLogin(); return; }
    const [e, d] = await ask('pinEstado', [], null);
    if (e === 'red') return show('red');
    if (e === 'auth') return hide(); // se ve la pantalla de entrar con Google
    if (e === 'función no permitida') { free = true; hide(); booted = true; hooks.boot(); return; } // Apps Script aún sin la clave
    if (e) return show('fallo', e);
    show(d && d.hay ? 'abrir' : 'crear');
  }

  return {
    start(boot, again) { hooks = { boot, again }; if (rec()) show('abrir'); else first(); },
    locked: () => !unlocked(),
    pin: () => pin,
    get, put,
    settings: () => { if (key) show('ajustes'); },
    has: () => !!key,
    // El Apps Script respondió algo sobre la clave estando la app abierta.
    onServer(code) {
      if (code === 'pin_falta') { pin = null; if (mode !== 'crear') show('crear', free ? '' : MSG.pin_falta); }
      else if (code === 'pin' || code === 'pin_bloqueado') { pin = null; if (mode !== 'abrir') show('abrir', code === 'pin' ? 'La clave cambió. Escribe la actual.' : MSG.pin_bloqueado); }
    }
  };
})();
