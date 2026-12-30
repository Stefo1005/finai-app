// FinAI en el celular: lee la copia cifrada, la abre aquí mismo y responde como lo haría la PC. No cambia nada en la PC.
window.DEMO = 1; window.COPIA = 1; window.APP = 1;
const FINAI = (() => {
// ---- cuentas: las mismas de finai/hoy.py
const MESES = "enero febrero marzo abril mayo junio julio agosto setiembre octubre noviembre diciembre".split(" ");
const dosd = n => String(n).padStart(2, "0"), iso = d => `${d.getFullYear()}-${dosd(d.getMonth() + 1)}-${dosd(d.getDate())}`;
const dia = f => `${+f.slice(8, 10)} de ${MESES[+f.slice(5, 7) - 1]}`;
const soles = c => "S/ " + String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+$)/g, ",") + (c % 100 ? "." + dosd(c % 100) : "");
const entre = (a, b) => Math.round((Date.UTC(+b.slice(0, 4), b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), a.slice(5, 7) - 1, +a.slice(8, 10))) / 864e5);
function centimos(t) {
  let s = String(t).trim().replace(/^S\/\.?\s*/, "").replace(/^(\d+),(\d{1,2})$/, "$1.$2");
  if (!/^(\d{1,3}(,\d{3})+|\d{1,9})(\.\d{1,2})?$/.test(s)) return 0;
  return Math.round(+s.replace(/,/g, "") * 100);
}
// Pone al día la copia: pasan los días y se restan los gastos que marcaste en el iPhone.
// `u`: fue urgente y no baja el tope. `k`: se cuenta aunque la copia sea más nueva, porque el banco no lo avisó.
function estado(h, gastos, hoy) {
  if (!h.plan) return { falta: h.falta };
  const p = h.plan, g = gastos.filter(x => x.k || x.t > h.creada), d = x => x.t.slice(0, 10), suma = f => g.filter(f).reduce((s, x) => s + x.c, 0);
  const dias = entre(hoy, p.proximo_ingreso), libre = p.libre - suma(() => true), deHoy = suma(x => d(x) === hoy && !x.u);
  if (dias <= 0) return { vencido: true };
  const alDia = (c, n) => Math.floor(Math.max(c, 0) / n / 100) * 100;
  let base = alDia(p.manana - suma(x => d(x) < h.fecha || (d(x) === h.fecha && x.u)), entre(h.fecha, p.proximo_ingreso)), atraso = p.atraso, gastado = p.gastado_hoy + suma(x => d(x) === h.fecha && !x.u);
  if (hoy > h.fecha) {
    atraso = Math.max(atraso + gastado - base, p.evitable_hoy, 0);
    for (let n = 1; n < entre(h.fecha, hoy); n++) {
      const f = new Date(Date.parse(h.fecha + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
      atraso = Math.max(atraso + suma(x => d(x) === f && !x.u) - alDia(p.libre - suma(x => d(x) < f || (d(x) === f && x.u)), entre(f, p.proximo_ingreso)), 0);
    }
    base = alDia(libre + deHoy, dias); gastado = deHoy;
  }
  return { dias, libre, por_dia: alDia(libre, dias), hoy_queda: Math.floor(Math.max(Math.min(tope(base, atraso) - gastado, libre), 0) / 100) * 100, cobro: p.proximo_ingreso, gastado: deHoy, base, atraso, llevas: gastado, tope: tope(base, atraso) };
}
// Lo pasado se descuenta, pero nunca más de la mitad.
function tope(base, atraso) { return Math.max(base - atraso, Math.floor(base / 200) * 100); }
function puedo(h, gastos, texto, hoy) {
  const c = centimos(texto), e = estado(h, gastos, hoy);
  if (!c) return { respuesta: "falta", titulo: "Revisa el monto", detalle: "Escríbelo así: 50 o 12.50" };
  if (e.falta) return { respuesta: "falta", titulo: "Falta un dato", detalle: e.falta === "cobro" ? "Pon tu día de cobro en Mi plan." : "Anota cuánto tienes en tu cuenta." };
  if (e.vencido) return { respuesta: "falta", titulo: "Actualiza en casa", detalle: "Ya llegó tu día de cobro y falta saber si te pagaron." };
  const libre = e.libre - c, siguen = e.dias - 1, despues = Math.floor(Math.max(libre, 0) / Math.max(siguen, 1) / 100) * 100, cobro = dia(e.cobro);
  let r;
  if (c <= e.hoy_queda) r = { respuesta: "si", titulo: "Sí puedes", detalle: e.hoy_queda > c ? `Hoy todavía te quedarían ${soles(e.hoy_queda - c)}.` : "Con esto usas todo lo de hoy." };
  else if (libre < 0) r = { respuesta: "no", titulo: "Mejor no", detalle: `Te faltarían ${soles(-libre)} para llegar al ${cobro} con tus pagos cubiertos.` };
  else if (siguen && despues < e.por_dia / 2) r = { respuesta: "no", titulo: "Mejor no", detalle: `Te quedarían solo ${soles(despues)} al día hasta el ${cobro}. Ahora son ${soles(e.por_dia)}.` };
  else r = { respuesta: "ajusta", titulo: "Sí, pero ajusta", detalle: `Es ${soles(c - e.hoy_queda)} más que lo de hoy. ` + (siguen ? `Mañana tu tope bajaría a ${soles(tope(despues, Math.max(e.atraso + e.llevas + c - e.base, 0)))}. En promedio serían ${soles(despues)} al día hasta el ${cobro}.` : `Después tendrías ${soles(libre)} hasta cobrar mañana.`) };
  if (h.saldo_fecha && entre(h.saldo_fecha, hoy) > 10) r.detalle += ` Ojo: tu saldo es del ${dia(h.saldo_fecha)}.`;
  return r;
}

// ---- abrir la copia cifrada
const K = [], H0 = [];
for (let n = 2, i = 0; i < 64; n++) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; } if (p) { const f = x => ((x - Math.floor(x)) * 4294967296) | 0; if (i < 8) H0.push(f(Math.sqrt(n))); K.push(f(Math.cbrt(n))); i++; } }
function sha(b) {
  const l = b.length, m = new Uint8Array(((l + 72) >> 6) << 6), v = new DataView(m.buffer), h = H0.slice(), w = new Int32Array(64);
  m.set(b); m[l] = 128; v.setUint32(m.length - 4, l * 8); v.setUint32(m.length - 8, Math.floor(l / 536870912));
  const R = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < m.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = v.getInt32(o + i * 4);
    for (let i = 16; i < 64; i++) { const a = w[i - 15], c = w[i - 2]; w[i] = (w[i - 16] + (R(a, 7) ^ R(a, 18) ^ (a >>> 3)) + w[i - 7] + (R(c, 17) ^ R(c, 19) ^ (c >>> 10))) | 0; }
    let [a, bb, c, d, e, f, g, z] = h;
    for (let i = 0; i < 64; i++) {
      const t = (z + (R(e, 6) ^ R(e, 11) ^ R(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, u = ((R(a, 2) ^ R(a, 13) ^ R(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
      z = g; g = f; f = e; e = (d + t) | 0; d = c; c = bb; bb = a; a = (t + u) | 0;
    }
    [a, bb, c, d, e, f, g, z].forEach((x, i) => h[i] = (h[i] + x) | 0);
  }
  const r = new Uint8Array(32), q = new DataView(r.buffer); h.forEach((x, i) => q.setInt32(i * 4, x)); return r;
}
const une = (...l) => { const r = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of l) { r.set(x, o); o += x.length; } return r; };
const ascii = t => Uint8Array.from(t, c => c.charCodeAt(0));
function hmac(k, d) { const a = new Uint8Array(64).fill(54), b = new Uint8Array(64).fill(92); k.forEach((x, i) => { a[i] ^= x; b[i] ^= x; }); return sha(une(b, sha(une(a, d)))); }
function descifra(hex, parte, b) {
  const k = Uint8Array.from(hex.match(/../g), x => parseInt(x, 16)), azar = b.slice(0, 16), cif = b.slice(16, -32), firma = b.slice(-32), bien = hmac(hmac(k, ascii("firma")), une(ascii(parte), azar, cif));
  let mal = b.length < 48 ? 1 : 0; for (let i = 0; i < 32; i++) mal |= bien[i] ^ firma[i];
  if (mal) throw new Error("La copia no es de tu PC");
  const c = hmac(k, ascii("cifra")), r = new Uint8Array(cif.length);
  for (let i = 0; i * 32 < cif.length; i++) { const f = hmac(c, une(azar, [i >>> 24, (i >>> 16) & 255, (i >>> 8) & 255, i & 255])); for (let j = i * 32; j < Math.min(cif.length, i * 32 + 32); j++) r[j] = cif[j] ^ f[j % 32]; }
  return r;
}


  const red = window.fetch.bind(window), $ = i => document.getElementById(i);
  const lee = (n, si) => { try { return JSON.parse(localStorage.getItem("finai." + n)) ?? si; } catch { return si; } };
  const pon = (n, v) => localStorage.setItem("finai." + n, JSON.stringify(v));
  const ahora = () => { const f = new Date(); return `${iso(f)}T${dosd(f.getHours())}:${dosd(f.getMinutes())}:${dosd(f.getSeconds())}`; };
  const bytes = t => Uint8Array.from(atob(t.trim()), c => c.charCodeAt(0));
  const abrir = (k, t) => JSON.parse(new TextDecoder().decode(descifra(k, "nube", bytes(t))));
  let C = null, listo, espera = new Promise(r => listo = r);

  function codigo(t) {
    try {
      const j = JSON.parse(atob(t.trim().replace(/^finai1\./, "").replace(/-/g, "+").replace(/_/g, "/")));
      if (/^[\w.-]+\/[\w.-]+$/.test(j.r) && /^[0-9a-f]{64}$/.test(j.k)) return j;
    } catch { /* se avisa abajo */ }
    throw Error("Ese no es el código de FinAI. Cópialo de nuevo desde Mi plan.");
  }
  async function baja(c) {
    let r;
    try { r = await red(`https://api.github.com/repos/${c.r}/contents/copia.txt`, { cache: "no-store", headers: { Accept: "application/vnd.github.raw+json", Authorization: "Bearer " + c.t } }); }
    catch { throw Object.assign(Error("Sin internet. Ves la última copia."), { sinRed: true }); }
    if (r.status === 401) throw Error("Tu permiso de GitHub venció o no es válido. Crea otro y vuelve a conectar.");
    if (r.status === 403 || r.status === 404) throw Error("El permiso no llega a tu copia. Revisa que hayas marcado el repositorio finai-datos.");
    if (!r.ok) throw Error("GitHub no respondió. Prueba en unos minutos.");
    const t = await r.text(); let d;
    try { d = abrir(c.k, t); } catch { throw Error("La copia no se pudo abrir. Copia de nuevo el código desde tu PC."); }
    return [t, d];
  }
  // Un gasto marcado aquí deja de contarse cuando el banco lo avisa, cuando anotas otro saldo o a los 4 días.
  function vigentes(d, gastos) {
    const h = d.hoy, usados = new Set(), ms = Object.values(d.datos).flatMap(x => x.movimientos).filter(m => m.tipo === "gasto" && m.moneda === "PEN"), T = t => Date.parse(t + "Z");
    return gastos.filter(g => {
      if (T(ahora()) - T(g.t) > 4 * 864e5 || (h.saldo_fecha && h.saldo_fecha >= g.t)) return false;
      const m = ms.find(m => !usados.has(m.id) && m.centimos === g.c && T(m.fecha) >= T(g.t) - 36e5 && T(m.fecha) <= T(g.t) + 1296e5);
      if (m) usados.add(m.id);
      return !m;
    }).map(g => ({ ...g, k: 1 }));
  }
  const h = () => ({ ...C.hoy, creada: C.creada, fecha: C.fecha }), gastos = () => vigentes(C, lee("gastos", []));
  const r = (x, s = 200) => new Response(JSON.stringify(x), { status: s });
  async function responde(u, o) {
    await espera;
    if (o && o.body) {
      const d = JSON.parse(o.body);
      if (u === "/api/gaste") { const c = centimos(d.monto); if (!c) return r({ error: "Revisa el monto" }, 400); pon("gastos", [...gastos().map(({ k, ...g }) => g), { t: ahora(), c, u: !!d.urgente }]); return r({ ok: true }); }
      if (u === "/api/deshacer") { pon("gastos", gastos().map(({ k, ...g }) => g).slice(0, -1)); return r({ ok: true }); }
      if (u !== "/api/sync") return r({ error: "Esto se cambia en casa, en FinAI de tu PC." }, 400);
      try { const [t, n] = await baja(lee("conexion")); if (n.creada >= C.creada) { C = n; pon("copia", t); } }
      catch (e) { if (!e.sinRed) return r({ error: e.message }, 400); }
      return r({ ok: true });
    }
    if (u === "/api/anual") return r(C.anual);
    if (u.startsWith("/api/puedo")) return r(puedo(h(), gastos(), decodeURIComponent(u.split("monto=")[1]), iso(new Date())));
    const m = u.split("mes=")[1], k = Object.keys(C.datos).sort(), d = structuredClone(C.datos[m] || (m === iso(new Date()).slice(0, 7) ? C.datos[k[k.length - 1]] : null));
    if (!d) return r({ error: "Ese mes se ve en casa. En Últimos 12 meses tienes el resumen." }, 400);
    const g = gastos(), e = estado(h(), g, iso(new Date()));
    if (d.plan.por_dia != null && e.dias) Object.assign(d.plan, { dias: e.dias, libre: e.libre, por_dia: e.por_dia, hoy_queda: e.hoy_queda, atraso: e.atraso, base_hoy: e.base, tope_hoy: e.tope, gastado_hoy: e.llevas });
    if (e.vencido) Object.assign(d.plan, { por_dia: null, vencido: true });
    return r(Object.assign(d, { copia: C.creada, sync: null, marcados: g.reduce((s, x) => s + x.c, 0) }));
  }
  function entra() { $("conecta").hidden = true; document.body.classList.remove("sin"); listo(); }
  function inicia() {
    const c = lee("conexion"), t = lee("copia");
    $("salir").onclick = () => { if (confirm("¿Desconectar este celular? Se borra la copia guardada aquí.")) { ["conexion", "copia", "gastos"].forEach(n => localStorage.removeItem("finai." + n)); location.reload(); } };
    if (c && t) try { C = abrir(c.k, t); return entra(); } catch { /* se vuelve a conectar */ }
    $("conecta").hidden = false;
    $("cf").onsubmit = async ev => {
      ev.preventDefault(); const f = ev.target, b = f.querySelector("button"), e = $("ce"); b.disabled = true; e.textContent = "";
      try { const j = codigo(f.c.value), n = { ...j, t: f.p.value.trim() }, [x, d] = await baja(n); pon("copia", x); pon("conexion", n); C = d; f.reset(); entra(); }
      catch (x) { e.textContent = x.sinRed ? "No hay internet. Conéctate e inténtalo otra vez." : x.message; }
      b.disabled = false;
    };
  }
  window.fetch = (u, o) => typeof u === "string" && u.startsWith("/api/") ? responde(u, o) : red(u, o);
  return { inicia };
})();
FINAI.inicia();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
