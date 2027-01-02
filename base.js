// FinAI en el celular: lee la copia cifrada, la abre aquí mismo y responde como lo haría la PC. Los cambios se guardan aquí, se envían
// cifrados y se conservan hasta que la PC confirma que los aplicó.
window.DEMO = 1; window.APP = 1;
// Las cuentas de finai/inicio.py y finai/anio.py, para armar el plan sin esperar a la PC. Una prueba exige que den lo mismo.
const CUENTAS = (() => {
  const piso = (a, b) => Math.floor(a / b), techo = (a, b) => Math.ceil(a / b), sol = c => Math.floor(Math.max(c, 0) / 100) * 100, falla = t => { throw Error(t); };
  const VACIO = { esencial: 0, emergencia: 0, emergencia_aqui: false, deuda: 0, minimo: 0, varia: false, julio: 0, diciembre: 0, aumento: 0, aumento_desde: "", objetivo: "meta", ahorro: 0, ahorrado: 0, desde: "", esencial_auto: false };
  const plata = v => { const s = String(v ?? "").trim().replace(/^(S\/\.?\s*)?(\d+),(\d{1,2})$/, "$2.$3"); if (!s) return 0; if (!/^(S\/\.?\s*)?(\d{1,3}(,\d{3})+|\d{1,9})(\.\d{1,2})?$/.test(s)) falla("Escribe el monto así: 1234.50"); return Math.round(+s.replace(/^S\/\.?\s*/, "").replace(/,/g, "") * 100); };
  const ult = (a, m) => new Date(Date.UTC(a, m, 0)).getUTCDate(), txt = d => d.toISOString().slice(0, 10), F = t => new Date(t + "T00:00:00Z"), DIA = 864e5;
  const existe = t => /^\d{4}-\d{2}-\d{2}$/.test(t) && !isNaN(F(t)) && txt(F(t)) === t;
  function finDeAnio(hoy) { const a = +hoy.slice(0, 4), f = a + "-12-31"; return (F(f) - F(hoy)) / DIA >= 60 ? f : a + 1 + "-12-31"; }
  function partes(cobros, hoy, fin) {
    let n = 1;
    for (let t = +F(hoy) + DIA; t < +F(fin); t += DIA) { const d = new Date(t), u = ult(d.getUTCFullYear(), d.getUTCMonth() + 1); if (cobros.some(c => Math.min(c, u) === d.getUTCDate())) n++; }
    return n;
  }
  function repartir(ingreso, fijos, p, falta, cobros, porMes, extra) {
    const necesario = fijos + p.esencial, minimo = p.deuda ? Math.min(p.minimo, p.deuda) : 0, capacidad = ingreso - necesario - minimo, completo = necesario * (p.varia ? 6 : 3);
    const r = { ingreso, fijos, esencial: p.esencial, minimo, capacidad, colchon: necesario, fondo: completo, emergencia: 0, deuda_extra: 0, meta: 0, alternativas: null }, bolsa = p.ahorro ? Math.min(p.ahorro, Math.max(capacidad, 0)) : capacidad;
    if (p.deuda) extra = 0;
    const necesita = x => cobros ? techo(Math.max(falta - x, 0) * porMes, cobros) : 0, cierra = estado => ({ ...r, estado, margen: capacidad - r.meta - r.emergencia - r.deuda_extra });
    r.necesita = necesita(extra); r.sin_extra = necesita(0);
    if (capacidad <= 0) return cierra("deficit");
    if (p.deuda) {
      r.emergencia = sol(Math.min(bolsa / 4, Math.max(necesario - p.emergencia, 0)));
      r.deuda_extra = sol(Math.min(bolsa - r.emergencia, Math.max(p.deuda - minimo, 0)));
      if (falta) { const meses = techo(p.deuda, minimo + r.deuda_extra || 1), luego = sol((bolsa + minimo) * .75); r.alternativas = { meses_deuda: meses, luego, meses: luego ? meses + techo(falta, luego) : null }; }
      return cierra("deuda");
    }
    const fondo = Math.max(completo - p.emergencia, 0); let alcanza = r.necesita <= bolsa;
    r.meta = alcanza ? r.necesita : sol(bolsa * .75);
    if (p.ahorro) {
      if (p.objetivo === "fondo") { r.emergencia = sol(Math.min(bolsa, fondo)); r.meta = Math.min(r.meta, bolsa - r.emergencia); } else r.emergencia = sol(Math.min(bolsa - r.meta, fondo));
      r.meta = Math.min(bolsa - r.emergencia, falta || bolsa); alcanza = r.meta >= r.necesita;
    } else r.emergencia = sol(Math.min(falta ? r.meta : capacidad / 2, (capacidad - r.meta) / 2, fondo));
    if (!alcanza) r.alternativas = { meses: r.meta ? techo(Math.max(falta - extra, 0), r.meta) : null, monto: piso(r.meta * cobros, porMes) + extra, gasto: r.necesita - r.meta };
    return cierra(!alcanza ? "no_alcanza" : capacidad - r.meta - r.emergencia < ingreso * .1 ? "justo" : "holgado");
  }
  function proyecta(r, p, n, cobros, extra, ahorrado) {
    let deuda = p.deuda, fondo = p.emergencia, total = ahorrado + p.emergencia + extra; const a = k => piso(r[k], n), pago = a("minimo") + a("deuda_extra");
    for (let i = 0; i < (r.estado === "deficit" ? 0 : cobros); i++) {
      const x = Math.min(deuda, pago); deuda -= x;
      const e = p.ahorro ? a("emergencia") : Math.min(a("emergencia"), Math.max(r.fondo - fondo, 0)); fondo += e; total += pago - x + a("meta") + e;
    }
    return total;
  }
  const extras = (p, hoy, fin) => { let x = 0; for (let a = +hoy.slice(0, 4); a <= +fin.slice(0, 4); a++) for (const [k, f] of [["julio", a + "-07-15"], ["diciembre", a + "-12-15"]]) if (hoy < f && f <= fin) x += piso(p[k], 2); return x; };
  // Lo mismo que anio.cuentas: el plan completo, para usarlo sin la PC.
  function cuentas(p, m, sueldo, dias, fijos, hoy, separado) {
    const fin = m ? m.fecha : finDeAnio(hoy), n = dias.length, cobros = Math.max(partes(dias, hoy, fin) - (separado ? 1 : 0), 1);
    let extra = extras(p, hoy, fin); const r = repartir(sueldo * n, fijos, p, m && fin > hoy ? Math.max(m.monto - m.ahorrado - (m.resto || 0), 0) : 0, cobros, n, extra); if (p.deuda || r.estado === "deficit") extra = 0;
    return { ...r, extra, cobros, por_mes: n, fin, total: proyecta(r, p, n, cobros, extra, m ? m.ahorrado : p.ahorrado) + ((m && m.suma) || 0) };
  }
  function opciones(d, antes, meta, fijos, hoy) {
    const dias = [...new Set((d.dias || []).filter(x => String(x).trim()).map(x => { const n = +x; if (!Number.isInteger(n) || n < 1 || n > 31) falla("El día debe estar entre 1 y 31"); return n; }))].sort((a, b) => a - b);
    if (dias.length < 1 || dias.length > 2) falla("Escribe uno o dos días de cobro");
    if (dias.length < (d.dias || []).filter(x => String(x).trim()).length) falla("Los dos días de cobro son iguales. Si es un solo pago, elige una vez al mes.");
    const sueldo = plata(d.sueldo); if (!sueldo) falla("Escribe cuánto te llega");
    const q = antes || VACIO, p = { ...q }; ["esencial", "emergencia", "deuda", "minimo", "julio", "diciembre", "aumento"].forEach(k => p[k] = plata(d[k]));
    if (!p.esencial) falla("Escribe cuánto gastas al mes en comida, transporte y lo necesario");
    if (p.deuda && !p.minimo) falla("Escribe el pago mínimo de tu tarjeta");
    p.objetivo = d.objetivo || q.objetivo; if (!["meta", "deuda", "fondo", "orden"].includes(p.objetivo)) falla("Elige qué buscas");
    if (p.objetivo === "deuda" && !p.deuda) falla("Escribe cuánto debes en tu tarjeta");
    p.varia = d.varia === true; p.ahorro = plata(d.ahorro);
    let m = meta;
    if (p.objetivo === "meta") {
      const monto = plata(d.monto), f = String(d.fecha || ""); if (!String(d.nombre || "").trim() || !monto) falla("Escribe el nombre y el monto de tu objetivo");
      if (!existe(f) || f <= hoy || (F(f) - F(hoy)) / DIA > 3660) falla("La fecha debe ser futura");
      m = { monto, ahorrado: plata(d.ahorrado), fecha: f };
    }
    const fin = m ? m.fecha : finDeAnio(hoy), vencida = fin <= hoy, falta = m ? Math.max(m.monto - m.ahorrado - (m.resto || 0), 0) : 0, n = dias.length, cobros = partes(dias, hoy, fin);
    const extra = extras(p, hoy, fin);
    const con = c => { const z = { ...p, ahorro: c }, r = repartir(sueldo * n, fijos, z, vencida ? 0 : falta, cobros, n, extra); return { ...r, total: proyecta(r, z, n, cobros, p.deuda || r.estado === "deficit" ? 0 : extra, m ? m.ahorrado : p.ahorrado) + ((m && m.suma) || 0) }; };
    const r = con(0), cap = r.capacidad, fila = c => { const x = con(c); return { monto: c, total: x.total, llega: !falta || (!p.deuda && x.meta >= x.necesita) }; };
    const s = { ingreso: r.ingreso, fijos, esencial: p.esencial, minimo: r.minimo, capacidad: cap, necesita: r.necesita, comun: piso(r.ingreso, 500) * 100, fin, deuda: !!p.deuda, lista: [], propio: null };
    if (cap > 0) {
      s.lista = [["tranquilo", "Tranquilo", 25], ["equilibrado", "Equilibrado", 50], ["exigente", "Exigente", 75]].map(([clave, nombre, x]) => ({ clave, nombre, ...fila(Math.max(piso(piso(cap * x, 100), 1000) * 1000, piso(Math.min(cap, 1000), 100) * 100)) }));
      s.recomendado = !s.lista[1].llega && s.lista[2].llega ? "exigente" : "equilibrado";
      if (p.ahorro) { if (p.ahorro > cap) falla(`Después de lo necesario te quedan S/ ${piso(cap, 100).toLocaleString("en-US")}. Elige hasta ese monto.`); s.propio = fila(p.ahorro); }
    }
    return s;
  }
  return { opciones, cuentas, plata, VACIO };
})();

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
function aparta(ap, dinero, dias) { return Math.min(ap.total, Math.max(Math.floor(Math.max(dinero - Math.floor(ap.esencial * dias / 30), 0) / 100) * 100, ap.minimo)); }
// Lo libre si hubiera `x` más (o menos) y faltaran `n` días; `n0` son los que faltaban en la copia.
function libreCon(p, x, n, n0) { const ap = p.aparta; return p.libre + x + (ap ? aparta(ap, ap.dinero, n0) - aparta(ap, ap.dinero + x, n) : 0); }
function estado(h, gastos, hoy) {
  if (!h.plan) return { falta: h.falta };
  const p = h.plan, ap = p.aparta, g = gastos.filter(x => x.k || x.t > h.creada), d = x => x.t.slice(0, 10), suma = f => g.filter(f).reduce((s, x) => s + x.c, 0), entro = f => (h.entradas || []).reduce((s, x) => s + (d(x) === f ? x.c : 0), 0), luego = f => (h.entradas || []).reduce((s, x) => s + (d(x) > f ? x.c : 0), 0);
  const n0 = entre(h.fecha, p.proximo_ingreso), todo = suma(() => true), con = (x, n) => libreCon(p, x - todo, n, n0), dias = entre(hoy, p.proximo_ingreso), deHoy = suma(x => d(x) === hoy && !x.u);
  if (dias <= 0) return { vencido: true };
  const alDia = (c, n) => Math.floor(Math.max(c, 0) / n / 100) * 100, libre = con(0, dias), antes = suma(x => d(x) < h.fecha || (d(x) === h.fecha && x.u));
  // Lo que te dieron ese día compensa lo gastado; lo que sobra se reparte.
  // Un saldo nuevo empieza la cuenta desde ese día, igual que en la PC: lo que te pasaste antes ya está en ese saldo.
  const D = (h.saldo_fecha || "").slice(0, 10);
  let atraso = D >= h.fecha ? 0 : p.atraso, gastado = p.gastado_hoy + suma(x => d(x) === h.fecha && !x.u), cubre = Math.min((p.sobra_hoy || 0) + entro(h.fecha), gastado), normal = (p.normal_hoy ?? p.gastado_hoy) + suma(x => d(x) === h.fecha && !x.u && !x.r), base = alDia(ap ? libreCon(p, ap.hoy - antes - cubre - luego(h.fecha), n0, n0) : p.manana - antes - cubre - luego(h.fecha), n0);
  gastado -= cubre;
  if (hoy > h.fecha) {
    if (D <= h.fecha) atraso = Math.max(atraso + deMas(gastado, base, normal), p.evitable_hoy, 0);
    for (let n = 1; n < entre(h.fecha, hoy); n++) {
      const f = new Date(Date.parse(h.fecha + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10), q = entre(f, p.proximo_ingreso), gf = suma(x => d(x) === f && !x.u), k = Math.min(entro(f), gf);
      if (f >= D) atraso = Math.max(atraso + deMas(gf - k, alDia(libreCon(p, -suma(x => d(x) < f || (d(x) === f && x.u)) - k - luego(f), q, n0), q), suma(x => d(x) === f && !x.u && !x.r)), 0);
    }
    cubre = Math.min(entro(hoy), deHoy); base = alDia(con(deHoy - cubre, dias), dias); gastado = deHoy - cubre; normal = suma(x => d(x) === hoy && !x.u && !x.r);
  }
  if (p.estricto === false) atraso = 0;
  const mismo = hoy === h.fecha, corta = ap ? ap.total - aparta(ap, ap.dinero - todo + Math.max(deHoy - cubre + (mismo ? ap.hoy : 0) - Math.max(gastado - normal, 0), 0) + atraso, dias) : 0;
  return { dias, libre, con, por_dia: alDia(libre, dias), hoy_queda: Math.floor(Math.max(Math.min(tope(base, atraso) - gastado, libre), 0) / 100) * 100, cobro: p.proximo_ingreso, gastado: deHoy, base, atraso, llevas: gastado, normal, cubre, sobra: (mismo ? p.sobra_hoy || 0 : 0) + entro(hoy) - cubre, tope: tope(base, atraso),
    corta, evitable: mismo ? p.evitable_hoy : 0, pendiente: p.estricto ? Math.max(atraso, atraso + deMas(gastado, base, normal), mismo ? p.evitable_hoy : 0) : 0 };
}
// Lo pasado se descuenta, pero nunca más de la mitad.
function tope(base, atraso) { return Math.max(base - atraso, Math.floor(base / 200) * 100); }
// Lo que se pasó de lo de un día. `normal`: sin lo que se decidió repartir entre los días que faltan.
function deMas(gastado, base, normal) { return Math.max(Math.min(gastado, normal) - base, Math.min(gastado - base, 0)); }
// Lo mismo que anio.efecto: cuánto cambia el plan con una compra.
function efecto(i, corta, antes, despues, hoy) {
  const quita = despues - antes, plan = Math.max(i.total - corta - antes, 0), semanas = Math.max(Math.floor(entre(hoy, i.fecha) / 7), 1), m = i.meta;
  const r = { fecha: i.fecha, plan, una: Math.max(i.total - corta - despues, 0), mes: Math.max(plan - quita * i.meses, 0), semana: Math.max(plan - quita * semanas, 0), meta: null };
  if (m) { const [a, b] = [antes, despues].map(y => { const x = m.monto - m.junta + Math.min(corta, m.cuota) + y; return x >= 500 ? x : 0; }); r.meta = { nombre: m.nombre, antes: a, falta: b, meses: Math.ceil(b / m.al_mes) }; }
  return r;
}
function puedo(h, gastos, texto, hoy) {
  const c = centimos(texto), e = estado(h, gastos, hoy);
  if (c < 100) return { respuesta: "falta", titulo: "Escribe un monto", detalle: "Solo el número, desde 1 sol. Por ejemplo: 50" };
  if (e.falta) return { respuesta: "falta", titulo: "Falta un dato", detalle: e.falta === "cobro" ? "Pon tu día de cobro en Mi plan." : "Anota cuánto tienes en tu cuenta." };
  if (e.vencido) return { respuesta: "falta", titulo: "Anota cuánto tienes", detalle: "Ya llegó tu día de cobro y falta saber si te pagaron." };
  const siguen = e.dias - 1, libre = e.con(-c, e.dias), n = Math.max(siguen, 1), i = h.plan.impacto, cobro = dia(e.cobro), nec = i ? i.dia : 0;
  const alDia = x => Math.floor(Math.max(e.con(-x, n), 0) / n / 100) * 100, toca = x => x - e.libre + e.con(-x, e.dias), piso = Math.max(Math.floor(nec * 9 / 10) || Math.floor(e.por_dia / 2), 100);
  const manana = reparte => tope(alDia(c), h.plan.estricto === false ? 0 : Math.max(e.atraso + deMas(e.llevas + c, e.base, e.normal + (reparte ? 0 : c)), e.evitable, 0));
  let a = 0, b = Math.floor(Math.max(e.libre, 0) / 100);
  while (a < b) { const m = Math.floor((a + b + 1) / 2); if (alDia(m * 100) >= piso && toca(m * 100) < 100) a = m; else b = m - 1; }
  const maximo = Math.floor(a / 10) * 1000, hay = siguen > 0 && maximo > e.hoy_queda, lim = hay ? ` Lo más que podrías gastar hoy es ${soles(maximo)}.` : "", despues = alDia(c);
  const frena = hay ? "" : e.hoy_queda ? `No pases de ${soles(e.hoy_queda)} hoy. ` : e.llevas ? "Hoy ya llegaste a tu tope. " : "Lo que tienes ya está comprometido. ";
  const ef = i ? efecto(i, e.corta, e.pendiente, Math.max(e.pendiente, e.atraso + deMas(e.llevas + c, e.base, e.normal + c)), hoy) : null;
  let r, reparte = false;
  if (c <= e.hoy_queda) r = { respuesta: "si", titulo: "Sí puedes", detalle: e.hoy_queda > c ? `Hoy todavía te quedarían ${soles(e.hoy_queda - c)}.` : "Con esto usas todo lo de hoy." };
  else if (libre < 0) r = { respuesta: "no", titulo: "No te alcanza", detalle: `${frena}Te faltarían ${soles(-libre)} para llegar al ${cobro} con tus pagos cubiertos.${lim}` };
  else if (!siguen) { reparte = true; r = { respuesta: "ajusta", titulo: "Sí puedes", detalle: `Mañana cobras. Hasta entonces te quedarían ${soles(libre)}.` }; }
  else if (despues < piso) r = { respuesta: "no", titulo: "Mejor no", detalle: `${frena}Te quedarían ${soles(despues)} al día hasta el ${cobro}, ` + (nec ? `y lo necesario te cuesta unos ${soles(nec)}.` : `y ahora son ${soles(e.por_dia)}.`) + lim };
  else if (toca(c) >= 100) r = { respuesta: "ajusta", titulo: "Solo si sacas de tu ahorro", detalle: `${frena}De lo que ibas a guardar saldrían ${soles(Math.floor(toca(c) / 100) * 100)}. Si sigues, mañana tu tope sería ${soles(manana(false))}.` + (hay ? ` Sin tocar tu ahorro, hoy podrías gastar hasta ${soles(maximo)}.` : "") };
  else {
    const m = manana(true), para = !i ? "que te alcance" : !i.meta ? "no tocar tu ahorro" : ef.meta.antes ? "que tu meta no se aleje más" : `llegar a tu meta (${i.meta.nombre})`; reparte = true;
    r = { respuesta: "ajusta", titulo: "Sí puedes",
      detalle: `Para ${para}, ` + (m < despues ? `mañana gasta hasta ${soles(m)} y después hasta ${soles(despues)} al día` : `desde mañana gasta hasta ${soles(despues)} al día`) + `, hasta el ${cobro}.` + (despues < e.por_dia ? ` Ahora son ${soles(e.por_dia)}.` : "")
        + (despues * 20 < nec * 19 ? ` Va a estar justo: lo necesario te cuesta unos ${soles(nec)} al día.` : "") };
  }
  if (c > e.hoy_queda) Object.assign(r, { reparte, efecto: ef });
  if (c > e.hoy_queda && !reparte && !hay && e.sobra >= 100) r.detalle += ` Hoy te entraron ${soles(e.sobra)} más: si son para pagar esto, no bajan tu tope.`;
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
function cifra(hex, parte, dato, azar) {
  const k = Uint8Array.from(hex.match(/../g), x => parseInt(x, 16)), c = hmac(k, ascii("cifra")), r = new Uint8Array(dato.length);
  for (let i = 0; i * 32 < dato.length; i++) { const f = hmac(c, une(azar, [i >>> 24, (i >>> 16) & 255, (i >>> 8) & 255, i & 255])); for (let j = i * 32; j < Math.min(dato.length, i * 32 + 32); j++) r[j] = dato[j] ^ f[j % 32]; }
  return une(azar, r, hmac(hmac(k, ascii("firma")), une(ascii(parte), azar, r)));
}
function descifra(hex, parte, b) {
  const k = Uint8Array.from(hex.match(/../g), x => parseInt(x, 16)), azar = b.slice(0, 16), cif = b.slice(16, -32), firma = b.slice(-32), bien = hmac(hmac(k, ascii("firma")), une(ascii(parte), azar, cif));
  let mal = b.length < 48 ? 1 : 0; for (let i = 0; i < 32; i++) mal |= bien[i] ^ firma[i];
  if (mal) throw new Error("La copia no es de tu PC");
  const c = hmac(k, ascii("cifra")), r = new Uint8Array(cif.length);
  for (let i = 0; i * 32 < cif.length; i++) { const f = hmac(c, une(azar, [i >>> 24, (i >>> 16) & 255, (i >>> 8) & 255, i & 255])); for (let j = i * 32; j < Math.min(cif.length, i * 32 + 32); j++) r[j] = cif[j] ^ f[j % 32]; }
  return r;
}


  const pide = window.fetch.bind(window), red = (u, o) => pide(u, { signal: AbortSignal.timeout(25000), ...o }), $ = i => document.getElementById(i);
  const lee = (n, si) => { try { return JSON.parse(leeTexto(n)) ?? si; } catch { return si; } };
  const pon = (n, v) => ponTexto(n, JSON.stringify(v));
  // Siempre la hora de Lima (sin horario de verano), también de viaje: así coincide con la PC y con los avisos del banco.
  const ahora = () => new Date(Date.now() - 18e6).toISOString().slice(0, 19), hoyL = () => ahora().slice(0, 10);
  const bytes = t => Uint8Array.from(atob(t.trim()), c => c.charCodeAt(0));
  const abrir = (k, t) => JSON.parse(new TextDecoder().decode(descifra(k, "nube", bytes(t))));
  let C = null, listo, espera = new Promise(r => listo = r);
  // ---- candado: con PIN, la llave de la copia, el permiso y lo que anotas quedan cifrados en el celular. Sin el PIN (o la cara o la huella)
  // no hay cómo abrirlos: no es solo una pantalla encima. La llave maestra M vive en la memoria y se pierde al cerrar la app.
  const SECRETOS = ["conexion", "gastos", "cola"], VUELTAS = 600000, AUSENTE = 3e5, LLAVE = "finai.candado";
  let M = null, abierto = {};
  const hexa = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""), azar = n => crypto.getRandomValues(new Uint8Array(n)), une64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
  const candado = () => { try { return JSON.parse(localStorage.getItem(LLAVE)); } catch { return null; } }, ponCandado = k => localStorage.setItem(LLAVE, JSON.stringify(k));
  const guardaCifrado = (n, t) => localStorage.setItem("finai." + n, "c1:" + b64(cifra(M, "local:" + n, new TextEncoder().encode(t), azar(16))));
  function leeTexto(n) {
    const t = localStorage.getItem("finai." + n); if (!M || !t || !t.startsWith("c1:")) return t;
    if (!abierto[n] || abierto[n][0] !== t) abierto[n] = [t, new TextDecoder().decode(descifra(M, "local:" + n, bytes(t.slice(3))))];
    return abierto[n][1];
  }
  const ponTexto = (n, t) => { if (M && SECRETOS.includes(n)) guardaCifrado(n, t); else if (SECRETOS.includes(n) && candado()) throw Error("FinAI está con candado"); else localStorage.setItem("finai." + n, t); };
  // Un PIN tiene pocas combinaciones: muchas vueltas hacen lento probarlas todas.
  const dePin = async (pin, sal) => hexa(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: bytes(sal), iterations: VUELTAS }, await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]), 256));
  const cierraM = (kek, m, para) => b64(cifra(kek, "candado:" + para, new TextEncoder().encode(m), azar(16))), abreM = (kek, t, para) => new TextDecoder().decode(descifra(kek, "candado:" + para, bytes(t)));
  const facil = p => /^(\d)\1{5}$/.test(p) || "01234567890 09876543210".includes(p) || /^(\d\d)\1\1$|^(\d{3})\2$/.test(p);

  async function pruebaPin(pin) {
    const k = candado(), falta = Math.ceil(((k.hasta || 0) - Date.now()) / 1000);
    if (falta > 0) throw Error(`Muchos intentos. Espera ${falta > 90 ? Math.ceil(falta / 60) + " minutos" : falta + " segundos"}.`);
    let m; try { m = abreM(await dePin(pin, k.sal), k.pin, "pin"); } catch {
      k.mal = (k.mal || 0) + 1; if (k.mal >= 5) k.hasta = Date.now() + Math.min(6e4 * 2 ** (k.mal - 5), 36e5); ponCandado(k);
      throw Error(k.mal >= 5 ? "Ese no es tu PIN. Espera un momento para probar otra vez." : `Ese no es tu PIN. Te quedan ${5 - k.mal} intentos.`);
    }
    if (k.mal) ponCandado({ ...k, mal: 0, hasta: 0 });
    return m;
  }
  const hayCara = async () => { try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; } };
  const secretoCara = async (id, sal) => {
    const c = await navigator.credentials.get({ publicKey: { challenge: azar(32), allowCredentials: [{ type: "public-key", id: bytes(id), transports: ["internal"] }], userVerification: "required", timeout: 60000, extensions: { prf: { eval: { first: bytes(sal) } } } } });
    const r = (c.getClientExtensionResults().prf || {}).results; if (!r || !r.first) throw Error("sin prf"); return hexa(r.first);
  };
  async function conCara() {
    const sal = une64(azar(32)), c = await navigator.credentials.create({ publicKey: { challenge: azar(32), rp: { name: "FinAI" }, user: { id: azar(16), name: "FinAI", displayName: "FinAI" }, pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "preferred", userVerification: "required" }, timeout: 60000, extensions: { prf: { eval: { first: bytes(sal) } } } } });
    const x = c.getClientExtensionResults().prf || {}, id = une64(c.rawId), kek = x.results && x.results.first ? hexa(x.results.first) : x.enabled ? await secretoCara(id, sal) : null;
    if (!kek) throw Error("sin prf");
    ponCandado({ ...candado(), cara: { id, sal, m: cierraM(kek, M, "cara") } });
  }
  async function estrenaPin(pin) {
    const sal = une64(azar(16)), kek = await dePin(pin, sal), antes = SECRETOS.map(n => [n, leeTexto(n)]), k = candado() || {};
    const nueva = M || hexa(azar(32)); ponCandado({ ...k, v: 1, sal, pin: cierraM(kek, nueva, "pin"), mal: 0, hasta: 0 }); M = nueva;
    for (const [n, t] of antes) if (t != null) guardaCifrado(n, t);
  }
  function quitaCandado() {
    const antes = SECRETOS.map(n => [n, leeTexto(n)]); M = null; abierto = {};
    for (const [n, t] of antes) if (t != null) localStorage.setItem("finai." + n, t);
    localStorage.removeItem(LLAVE);
  }

  const nodo = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }, boton = (t, c, f) => { const b = nodo("button", t, c); b.type = "button"; b.onclick = f; return b; };
  function pidePin(titulo, texto, sigue, mas = []) {
    const f = nodo("form"), l = nodo("label", "PIN de 6 números"), i = nodo("input"), e = nodo("p", null, "err"), b = nodo("button", "Seguir", "b p");
    Object.assign(i, { type: "text", inputMode: "numeric", maxLength: 6, autocomplete: "off", required: true, className: "gr pin" }); e.setAttribute("role", "alert"); l.append(i); f.append(nodo("p", texto), l, e, b);
    i.oninput = () => { i.value = i.value.replace(/\D/g, ""); };
    f.onsubmit = async ev => { ev.preventDefault(); if (i.value.length !== 6) { e.textContent = "Escribe los 6 números."; return; } b.disabled = true; e.textContent = ""; try { await sigue(i.value); } catch (x) { e.textContent = x.message; i.value = ""; i.focus(); } b.disabled = false; };
    window.abre(titulo, f, ...mas); i.focus();
  }
  function ponPin() {
    pidePin("Crea tu PIN", "Será solo para abrir FinAI. No uses la clave de tu banco ni la de tu tarjeta.", async p => {
      if (facil(p)) throw Error("Ese PIN es muy fácil de adivinar. Prueba otro.");
      pidePin("Repite tu PIN", "Escríbelo otra vez para estar seguros.", async q => {
        if (q !== p) throw Error("No es igual al primero. Inténtalo otra vez.");
        await estrenaPin(p); pintaCandado();
        if (candado().cara || !await hayCara()) { $("dlg").close(); return msg("Listo. FinAI ya tiene candado."); }
        ofreceCara();
      });
    });
  }
  function ofreceCara() {
    const e = nodo("p", null, "err"); e.setAttribute("role", "alert");
    const b = boton("Usar mi cara o mi huella", "b p", async () => {
      b.disabled = true; e.textContent = "";
      try { await conCara(); $("dlg").close(); msg("Listo. Ya puedes abrir FinAI sin escribir el PIN."); }
      catch (x) { e.textContent = x.name === "NotAllowedError" ? "No se completó. Puedes intentarlo otra vez o seguir solo con el PIN." : "Este celular no lo permite. Seguirás usando tu PIN."; }
      b.disabled = false; pintaCandado();
    });
    b.style.marginTop = "14px"; window.abre("¿Abrir más rápido?", nodo("p", "Abre FinAI con tu cara o tu huella, como la app de tu banco. Tu cara y tu huella no salen de tu celular. Si falla, sirve tu PIN."), e, b, document.createElement("br"), boton("Solo con el PIN", "l", () => $("dlg").close()));
  }
  function pintaCandado() {
    const s = $("seg"), k = candado(); if (!s) return; s.hidden = !C;
    $("seg-n").textContent = k ? `Con candado. Se abre con tu PIN${k.cara ? ", tu cara o tu huella" : ""}. Se cierra solo cuando sales de la app por 5 minutos.` : "Sin candado: quien tenga tu celular desbloqueado puede ver tus movimientos.";
    const bs = k ? [boton("Cambiar mi PIN", "b", () => pidePin("Tu PIN de ahora", "Primero confirma que eres tú.", async p => { await pruebaPin(p); ponPin(); }))] : [boton("Ponerle candado", "b p", ponPin)];
    if (k && !k.cara) bs.push(boton("Usar mi cara o mi huella", "b", ofreceCara));
    if (k) bs.push(boton("Quitar el candado", "l", () => pidePin("Quitar el candado", "Escribe tu PIN para quitarlo.", async p => { await pruebaPin(p); quitaCandado(); $("dlg").close(); pintaCandado(); msg("FinAI quedó sin candado"); })));
    $("seg-b").replaceChildren(...bs); const inv = $("seg-i"); if (inv) inv.hidden = !C || !!k || Date.now() - lee("sincandado", 0) < 30 * 864e5;
  }
  const BORRA = ["conexion", "copia", "gastos", "cola", "enviado", "permiso", "pedido", "candado", "sincandado", "gmail"];
  // Espera a que la persona abra el candado. Mientras tanto no hay nada que mostrar: lo guardado sigue cifrado.
  const abreCandado = () => new Promise(listo => {
    const k = candado(), e = $("ke"), i = $("kp"), b = $("kb"), f = $("kf"); $("candado").hidden = false;
    const entraM = m => { M = m; try { lee("conexion"); leeTexto("conexion"); } catch { M = null; throw Error("Lo guardado se dañó. Toca «Olvidé mi PIN» para conectar de nuevo."); } $("candado").hidden = true; i.value = ""; listo(); };
    i.oninput = () => { i.value = i.value.replace(/\D/g, ""); };
    f.onsubmit = async ev => { ev.preventDefault(); if (i.value.length !== 6) { e.textContent = "Escribe los 6 números."; return; } const x = f.querySelector("button"); x.disabled = true; e.textContent = ""; try { entraM(await pruebaPin(i.value)); } catch (y) { e.textContent = y.message; i.value = ""; } x.disabled = false; };
    $("ko").onclick = () => { if (confirm("Se borrará la copia de este celular y tendrás que conectarlo otra vez. Lo que ya se envió no se pierde. ¿Seguir?")) { BORRA.forEach(n => localStorage.removeItem("finai." + n)); location.reload(); } };
    if (!k.cara) return;
    b.hidden = false; let va = false;
    const cara = async solo => { if (va) return; va = true; e.textContent = ""; try { entraM(abreM(await secretoCara(k.cara.id, k.cara.sal), k.cara.m, "cara")); } catch (y) { if (!solo) e.textContent = "No se pudo. Inténtalo otra vez o usa tu PIN."; } va = false; };
    b.onclick = () => cara(false); cara(true);
  });
  // Al salir se tapa la pantalla, para que no se vean montos entre las apps abiertas. Tras 5 minutos fuera se cierra de nuevo.
  let salio = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { salio = Date.now(); document.body.classList.add("tapa"); return; }
    if (M && Date.now() - salio > AUSENTE) return location.reload();
    document.body.classList.remove("tapa");
  });


  function codigo(t) {
    try {
      const j = JSON.parse(atob(t.trim().replace(/^finai1\./, "").replace(/-/g, "+").replace(/_/g, "/")));
      if (/^[\w.-]+\/[\w.-]+$/.test(j.r) && /^[0-9a-f]{64}$/.test(j.k)) return j;
    } catch { /* se avisa abajo */ }
    throw Error("Ese no es el código de FinAI. Cópialo de nuevo desde Mi plan.");
  }
  const API = c => `https://api.github.com/repos/${c.r}/contents/`, cab = (c, x) => ({ Authorization: "Bearer " + c.t, ...x });
  const SIN_RED = () => Object.assign(Error("Sin internet. Ves la última copia."), { sinRed: true });
  let etag = "", ultima = 0, enviando = false, negado = 0;
  // Devuelve null si no hay una copia nueva.
  async function baja(c, siempre) {
    let r;
    try { r = await red(API(c) + "copia.txt", { cache: "no-store", headers: cab(c, { Accept: "application/vnd.github.raw+json", ...(etag && !siempre ? { "If-None-Match": etag } : {}) }) }); } catch { throw SIN_RED(); }
    ultima = Date.now();
    if (r.status === 304) return null;
    if (r.status === 401) throw Error("Tu permiso de GitHub venció o no es válido. Toca «Cambiar permiso», abajo.");
    if (r.status === 403 || r.status === 404) throw Error("El permiso no llega a tu copia. Revisa que hayas marcado el repositorio " + c.r.split("/")[1] + ".");
    if (!r.ok) throw Error("GitHub no respondió. Prueba en unos minutos.");
    const t = await r.text(); let d;
    try { d = abrir(c.k, t); } catch { throw Error("La copia no se pudo abrir. Copia de nuevo el código desde tu PC."); }
    etag = r.headers.get("ETag") || "";
    return [t, d];
  }
  // El permiso solo debe abrir finai-datos. Si también abre el espacio del trabajo automático, quien lo robe podría llegar a tu correo.
  async function soloDatos(c) {
    let r; try { r = await red(`https://api.github.com/repos/${c.r.split("/")[0]}/finai-nube`, { cache: "no-store", headers: cab(c, { Accept: "application/vnd.github+json" }) }); } catch { throw SIN_RED(); }
    if (r.ok) throw Error("Ese permiso abre más de lo necesario. Crea otro: en «Only select repositories» marca solo " + c.r.split("/")[1] + ".");
  }
  const cola = () => lee("cola", []), b64 = b => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
  // Envía todos los pendientes juntos. Si la PC no los confirma en 3 minutos, los vuelve a enviar: ella nunca aplica dos veces el mismo.
  async function envia() {
    const c = lee("conexion"), l = cola(), ids = l.map(x => x.id).join(), ya = lee("enviado", {});
    if (!l.length || enviando || Date.now() - negado < 12e4 || (ya.ids === ids && Date.now() - ya.t < 18e4)) return;
    enviando = true;
    try {
      const u = API(c) + "cambios.txt", texto = b64(cifra(c.k, "cambios", new TextEncoder().encode(JSON.stringify(l)), crypto.getRandomValues(new Uint8Array(16))));
      for (let i = 0; i < 2; i++) {
        let v, r;
        try {
          v = await red(u + "?ref=cambios", { cache: "no-store", headers: cab(c, { Accept: "application/vnd.github+json" }) });
          const sha = v.ok ? (await v.json()).sha : undefined;
          r = await red(u, { method: "PUT", headers: cab(c, { Accept: "application/vnd.github+json" }), body: JSON.stringify({ message: "Cambios", content: btoa(texto), branch: "cambios", sha }) });
        } catch { throw SIN_RED(); }
        if (r.ok) { pon("enviado", { ids, t: Date.now() }); pon("permiso", 1); return; }
        if (r.status === 409 || r.status === 422) continue; // otro envío llegó primero
        if (r.status === 401 || r.status === 403 || r.status === 404) { pon("permiso", 0); negado = Date.now(); }
        return;
      }
    } finally { enviando = false; }
  }
  // Lo que la PC ya aplicó sale de la cola; si algo falló, se dice.
  function confirma() {
    const h = C.hechos || {}, l = cola(), mal = l.filter(x => h[x.id]);
    if (l.some(x => x.id in h)) pon("cola", l.filter(x => !(x.id in h)));
    if (mal.length) setTimeout(() => msg("No se pudo aplicar un cambio: " + h[mal[0].id]), 600);
  }
  async function alDia(siempre) {
    const n = await baja(lee("conexion"), siempre);
    if (!n || n[1].creada < C.creada) return false;
    pon("copia", n[0]); C = n[1]; confirma(); pintaGmail(); return true;
  }
  // Antes de reenviar algo, o de pedir otra lectura, se mira si ya está hecho: cada envío despierta un trabajo en GitHub.
  async function late(min) {
    if (!C || document.hidden || !lee("conexion")) return;
    try {
      let n = false; if (min > 0 || cola().map(x => x.id).join() === lee("enviado", {}).ids) n = await alDia();
      if (min > 0) pideAvisos(min);
      await envia(); if ((cola().length || Date.now() - ultima > 6e4) && await alDia()) n = true;
      if (n && window.carga && !$("dlg").open) await window.carga();
    } catch { /* sin internet: se intenta después */ }
  }
  // Un gasto marcado aquí deja de contarse cuando el banco lo avisa, cuando anotas otro saldo o a los 4 días.
  function vigentes(d, gastos) {
    const h = d.hoy, usados = new Set(), ms = Object.values(d.datos).flatMap(x => x.movimientos).filter(m => m.tipo === "gasto" && m.moneda === "PEN"), T = t => Date.parse(t + "Z");
    return gastos.filter(g => {
      if ((g.i && g.i in (C.hechos || {})) || T(ahora()) - T(g.t) > 4 * 864e5 || (h.saldo_fecha && h.saldo_fecha >= g.t)) return false;
      const m = ms.find(m => !usados.has(m.id) && m.centimos === g.c && T(m.fecha) >= T(g.t) - 36e5 && T(m.fecha) <= T(g.t) + 1296e5);
      if (m) usados.add(m.id);
      return !m;
    }).map(g => ({ ...g, k: 1 }));
  }
  // Mientras la PC no confirma, un saldo o ingreso nuevo ya se usa para decir cuánto puedes gastar.
  function h() {
    const x = structuredClone(C.hoy), s = saldo(); x.creada = C.creada; x.fecha = C.fecha;
    if (s && x.plan) { const m = s.estimado - s.antes; const n = entre(x.fecha, x.plan.proximo_ingreso); x.plan.libre = libreCon(x.plan, m, n, n); x.plan.manana += m; if (x.plan.aparta) x.plan.aparta.dinero += m; x.saldo_fecha = s.fecha; }
    const su = plan0().sueldo; x.entradas = cola().filter(q => q.u === "/api/ingreso" && (!q.d.cuando || q.d.ya) && !q.d.cobro).map(q => ({ t: q.d.cuando || q.t, c: centimos(q.d.monto) })).concat(cola().filter(q => q.u === "/api/cuadra").flatMap(q => (q.d.items || []).filter(i => i.que === "dieron").map(i => ({ t: q.d.cuando || q.t, c: centimos(i.monto) })))).filter(q => !su || q.c * 2 < su);
    return x;
  }
  function saldo() {
    const s = Object.values(C.datos)[0].saldo; if (!s) return null;
    const r = { ...s, antes: s.estimado }; let hubo = false;
    for (const x of cola()) { const c = centimos(x.d.monto || 0) + centimos(x.d.interbank || 0); if (x.d.cuando) continue; if (x.u === "/api/saldo") { r.anotado = r.estimado = c; r.fecha = x.t; r.bancos = ["BCP", "Interbank"].filter((_, i) => String([x.d.monto, x.d.interbank][i] || "").trim()); hubo = true; } else if (x.u === "/api/ingreso") { r.estimado += c; hubo = true; } }
    return hubo ? r : null;
  }
  // No hay que esperar a la PC para saber si cuadra: lo que decía la copia, más lo que anotaste aquí, contra el saldo que acabas de poner.
  function cuadre(plan) {
    const l = cola(), n = l.findLastIndex(x => x.u === "/api/saldo" && !x.d.cuando), q = l[n], s = Object.values(C.datos)[0].saldo; if (!q || !s || C.creada > q.t) return null;
    const van = d => ({ c: centimos(d.monto || 0) + centimos(d.interbank || 0), b: ["BCP", "Interbank"].filter((_, i) => String([d.monto, d.interbank][i] || "").trim()).join() });
    let a = { f: s.fecha, c: s.estimado, b: (s.bancos || ["BCP"]).join() };
    for (const x of l.slice(0, n)) {
      const f = x.d.cuando || x.t, c = centimos(x.d.monto || 0);
      if (x.u === "/api/saldo" && !x.d.cuando) a = { f: x.t, ...van(x.d) };
      else if (f <= a.f) continue;
      else if (x.u === "/api/ingreso") a.c += c;
      else if (x.u === "/api/gasto" && !x.d.credito && (!x.d.banco || a.b.split(",").includes(x.d.banco))) a.c -= c;
      else if (x.u === "/api/pague") a.c -= (plan.pagos.find(p => p.id === x.d.id) || { centimos: 0 }).centimos;
    }
    const y = van(q.d), dif = y.c - a.c, dias = (Date.parse(q.t + "Z") - Date.parse(a.f + "Z")) / 864e5, h0 = q.t.slice(0, 10), ayer = new Date(Date.parse(h0 + "T00:00:00Z") - 6e4).toISOString().slice(0, 19);
    if (y.b !== a.b || Math.abs(dif) < 300 || dias > 4 || dias <= 0 || h0 !== hoyL() || l.some(x => x.u === "/api/cuadra" && x.d.hasta === q.t)) return null;
    const pagos = dif > 0 ? [] : plan.pagos.filter(p => !p.pagado && Math.abs(p.centimos + dif) * 20 <= p.centimos && Math.abs(entre(h0, p.vence)) <= 10).slice(0, 2).map(p => ({ id: p.id, nombre: p.nombre, vence: p.vence, centimos: p.centimos }));
    return { id: `cuadra:${q.t}:${dif}`, tipo: "cuadra", titulo: `${dif > 0 ? "Hay" : "Faltan"} ${soles(Math.abs(dif))}${dif > 0 ? " de más" : ""}. ¿Qué fue?`, detalle: "", hasta: q.t, desde: a.f, dif, espera: a.c, hay: y.c, cuando: +q.t.slice(11, 13) < 12 && a.f < ayer ? ayer : q.t, sueldo: !!plan.sueldo && dif * 2 >= plan.sueldo, pagos, leido: C.creada, ya: Object.values(C.datos).flatMap(x => x.movimientos).filter(m => m.fecha > a.f && m.fecha <= q.t && m.moneda === "PEN" && !["credito", "propia"].includes(m.medio)) };
  }
  const gastos = () => { const x = h(); return vigentes({ ...C, hoy: x }, lee("gastos", [])); };
  // El número de fila puede cambiar entre la PC y la nube; esta marca no.
  function conRef(u, d) {
    const D = Object.values(C.datos), v = f => [...D.flatMap(f)].find(x => x.id === d.id), ms = () => v(x => x.movimientos) || (C.anual.transferencias || []).find(x => x.id === d.id);
    const x = u === "/api/marca" || u === "/api/transferencia" || (u === "/api/borrar" && d.que !== "saldo") ? ms() : u === "/api/borrar" ? v(x => x.saldos) : u === "/api/borrar-pago" || u === "/api/pago" || u === "/api/pague" ? v(x => x.plan.pagos) : null;
    return x && x.ref;
  }
  const plan0 = () => Object.values(C.datos)[0].plan;
  function prepara(u, d) {
    const cero = t => /^0+(\.0{1,2})?$/.test(String(t).trim());
    if (u === "/api/saldo" || u === "/api/efectivo") { const l = [d.monto, d.interbank].filter(x => String(x || "").trim()); if (!l.length || l.some(x => !cero(x) && !centimos(x))) throw Error("Escribe el monto así: 1234.50"); }
    if (["/api/ingreso", "/api/pago", "/api/limite", "/api/meta", "/api/meta-total"].includes(u) && !centimos(d.monto)) throw Error("Escribe el monto así: 1234.50");
    if (u === "/api/opciones" || u === "/api/empezar") {
      const p = plan0(), o = CUENTAS.opciones(d, (p.anio || {}).perfil, p.meta, p.pagos.reduce((s, x) => s + (x.al_mes ?? x.centimos), 0), hoyL());
      if (u === "/api/empezar" && o.capacidad > 0 && !o.propio) throw Error("Elige cuánto quieres separar");
      return o;
    }
  }
  function encola(u, d) {
    const id = Date.now().toString(36) + "-" + [...crypto.getRandomValues(new Uint8Array(6))].map(x => x.toString(16).padStart(2, "0")).join("");
    pon("cola", [...cola(), { id, u, d, t: ahora() }]); setTimeout(() => late(), 1200); // junta los cambios seguidos
    return id;
  }
  // Al abrir la app, o al tocar «Actualizar», se pide leer los avisos nuevos del banco. No más seguido: cada lectura gasta un minuto de GitHub.
  function pideAvisos(min) {
    const t = Date.now(); if (cola().length || !lee("permiso", 1) || t - Date.parse(C.creada + "-05:00") < min * 6e4 || t - lee("pedido", 0) < min * 6e4) return;
    pon("pedido", t); encola("/api/sync", {});
  }
  const limpios = () => gastos().map(({ k, ...g }) => g);
  // Se resta aquí al instante y también se manda: así los avisos y la PC lo saben.
  function anotaGasto(d) {
    const c = centimos(d.monto), t = d.cuando || ahora(), T = x => Date.parse(x + "Z"), s = saldo() || Object.values(C.datos)[0].saldo;
    if (!c) throw Error("Escribe el monto así: 25.50");
    d.n = Object.values(C.datos).flatMap(x => x.movimientos).filter(m => m.origen !== "Manual" && m.moneda === "PEN" && (m.tipo === "gasto" || m.tipo === "transferencia") && m.centimos === c && Math.abs(T(m.fecha) - T(t)) <= 1296e5).length;
    const antes = limpios(), i = encola("/api/gasto", d);
    if (!d.banco || !s || (s.bancos || ["BCP"]).includes(d.banco)) pon("gastos", [...antes, { t, c, u: !!d.urgente, ...(d.reparte ? { r: true } : {}), i }]);
  }
  function deshace() {
    const l = limpios(), g = l.pop(); pon("gastos", l); if (!g || !g.i) return;
    if (cola().some(x => x.id === g.i) && !String(lee("enviado", {}).ids || "").includes(g.i)) return pon("cola", cola().filter(x => x.id !== g.i));
    encola("/api/borrar", { que: "gasto", ref: [...sha(ascii("manual:" + g.i))].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 16) });
  }
  const r = (x, s = 200) => new Response(JSON.stringify(x), { status: s });
  async function responde(u, o) {
    await espera;
    if (o && o.body) {
      const d = JSON.parse(o.body);
      if (u === "/api/gasto") { try { anotaGasto(d); } catch (e) { return r({ error: e.message }, 400); } return r({ ok: true }); }
      if (u === "/api/deshacer") { deshace(); return r({ ok: true }); }
      if (u === "/api/sync") { try { await alDia(true); pideAvisos(d.ya ? 2 : 10); await envia(); } catch (e) { if (!e.sinRed) return r({ error: e.message }, 400); } return r({ ok: true }); }
      try { const o = prepara(u, d); if (u === "/api/opciones") return r({ ok: true, ...o }); } catch (e) { return r({ error: e.message }, 400); }
      const f = conRef(u, d); if (f) d.ref = f;
      if (u === "/api/cuadra") for (const i of d.items || []) if (i.id) i.ref = (Object.values(C.datos).flatMap(x => x.plan.pagos).find(p => p.id === i.id) || {}).ref;
      encola(u, d); if (u !== "/api/duda") FINAI.enviado = true;
      return r({ ok: true });
    }
    if (u === "/api/anual") return r(C.anual);
    if (u.startsWith("/api/puedo")) return r(puedo(h(), gastos(), decodeURIComponent(u.split("monto=")[1]), hoyL()));
    const m = u.split("mes=")[1], k = Object.keys(C.datos).sort(), nuevo = !C.datos[m] && m === hoyL().slice(0, 7), d = structuredClone(C.datos[m] || (nuevo ? C.datos[k[k.length - 1]] : null));
    if (!d) return r({ error: "En el celular solo están este mes y el anterior. En «Últimos 12 meses» tienes el resumen." }, 400);
    // Empezó un mes y la copia es del anterior: lo de ese mes no es de este.
    if (nuevo) Object.assign(d, { mes: m, movimientos: [], categorias: [], otros: null, dolares: 0, suma: { gasto: 0, devolucion: 0, ingreso: 0, transferencia: 0, retiro: 0 }, limites: d.limites.map(x => ({ ...x, gastado: 0, pct: 0, estado: "bien" })) });
    const g = gastos(), e = estado(h(), g, hoyL());
    if (d.plan.por_dia != null && e.dias) Object.assign(d.plan, { dias: e.dias, libre: e.libre, por_dia: e.por_dia, hoy_queda: e.hoy_queda, atraso: e.atraso, base_hoy: e.base, tope_hoy: e.tope, gastado_hoy: e.llevas, normal_hoy: e.normal, cubre_hoy: (d.plan.cubre_hoy || 0) * (hoyL() === C.fecha) + e.cubre, sobra_hoy: e.sobra });
    const y = (d.plan.anio || {}).proyeccion; if (y && e.dias && C.hoy.plan.estricto) { const total = Math.max(d.plan.anio.total - e.corta, 0); Object.assign(y, { total, con_ideas: y.con_ideas - y.total + total, pendiente: e.pendiente, hoy: Math.max(total - e.pendiente, 0), repite: Math.max(total - e.pendiente * d.plan.anio.cobros, 0) }); }
    if (e.vencido) Object.assign(d.plan, { por_dia: null, vencido: true });
    const l = cola(), sd = saldo(); const cu = cuadre(d.plan); if (l.some(x => x.u === "/api/saldo" || x.u === "/api/cuadra")) d.acciones = d.acciones.filter(a => a.tipo !== "cuadra"); if (cu) d.acciones = [cu, ...d.acciones];
    const ult = (sd || d.saldo || { fecha: "" }).fecha.slice(0, 10), ay = new Date(Date.parse(hoyL() + "T00:00:00Z") - 864e5).toISOString().slice(0, 10); d.acciones = d.acciones.filter(a => a.tipo !== "paso" || (a.fecha === ay && ult < hoyL())); if (sd) { d.saldo = sd; if (l.some(x => x.u === "/api/saldo")) d.acciones = d.acciones.filter(a => a.tipo !== "cobre" || sd.estimado - sd.antes < a.monto * 70); } for (const x of l) if (x.u === "/api/bancos") d.bancos = x.d.bancos; else if (x.u === "/api/efectivo" && !x.d.cuando) d.efectivo = { sacado: 0, desde: x.t, tenia: centimos(x.d.monto), ultimo: { fecha: x.t, queda: centimos(x.d.monto), tenia: (d.efectivo || {}).tenia ?? centimos(x.d.monto), desde: (d.efectivo || {}).desde || x.t } };
    for (const x of l) for (const m of d.movimientos) { if (x.u === "/api/marca" && (x.d.ref ? m.ref === x.d.ref : m.id === x.d.id)) m.marca = x.d.marca; if (x.u === "/api/categoria" && m.comercio === x.d.comercio) m.categoria = x.d.categoria; }
    return r(Object.assign(d, { pendientes: l.filter(x => !["/api/saldo", "/api/duda", "/api/sync"].includes(x.u) || !lee("permiso", 1)).length, permiso: lee("permiso", 1), copia: C.creada, sola: !!C.sola, busca: l.length > 0 && Date.now() - (lee("enviado", {}).t || 0) < 18e4, sync: null, marcados: g.reduce((s, x) => s + x.c, 0) }));
  }
  const IPHONE = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), suelta = navigator.standalone || matchMedia("(display-mode: standalone)").matches, AQUI = location.href.split(/[?#]/)[0];
  const deB64 = t => bytes(t.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(-t.length & 3));
  const miAviso = async () => { const g = "serviceWorker" in navigator && await navigator.serviceWorker.getRegistration(); return g && g.pushManager ? [g, await g.pushManager.getSubscription()] : [g, null]; };
  async function pintaAvisos() {
    const x = $("avi"), n = $("avi-n"), b = $("bavi"); x.hidden = !(C && C.push); if (x.hidden) return;
    b.hidden = false; b.disabled = false;
    if (!("PushManager" in window) || (IPHONE && !suelta)) { b.hidden = true; n.textContent = IPHONE ? "Para recibir avisos, abre FinAI desde su ícono en tu pantalla de inicio, no desde Safari." : "Este navegador no permite avisos."; return; }
    if (Notification.permission === "denied") { b.hidden = true; n.textContent = "Los avisos están bloqueados. Actívalos en los ajustes de tu celular, en Notificaciones, FinAI."; return; }
    const [g, s] = await miAviso();
    n.textContent = s ? "Activados. Te diremos cuánto puedes gastar cada mañana, si pasas tu tope y cómo cerraste el día." : "A las 10 de la mañana te decimos cuánto puedes gastar. Durante el día, solo si algo cambió o pasaste tu tope. A las 10 de la noche, tu resumen. Se ven con el celular bloqueado." + (C.sola ? "" : " Por ahora solo llegan si tu PC está prendida.");
    b.textContent = s ? "Desactivar avisos" : "Activar avisos";
    b.onclick = async () => {
      b.disabled = true;
      try {
        if (s) { await guardaAviso({ endpoint: s.endpoint, quitar: true }); await s.unsubscribe(); msg("Avisos desactivados"); }
        else {
          if (await Notification.requestPermission() !== "granted") throw Error("Sin tu permiso no podemos avisarte.");
          const r = await navigator.serviceWorker.ready, n = (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: deB64(C.push) })).toJSON();
          await guardaAviso({ endpoint: n.endpoint, p256dh: n.keys.p256dh, auth: n.keys.auth });
          r.showNotification("Listo, así te avisaremos", { body: "Toca un aviso para preguntar si puedes gastar.", icon: "icono-192.png", data: "./#puedo" });
        }
      } catch (e) { msg(e.name === "AbortError" || e.name === "NotAllowedError" ? "No se pudo activar. Revisa tu internet y el permiso de notificaciones." : e.message); }
      pintaAvisos();
    };
  }
  const guardaAviso = async d => { const q = await (await responde("/api/avisos", { body: JSON.stringify(d) })).json(); FINAI.enviado = false; if (q.error) throw Error(q.error); };
  function pregunta() {
    if (location.hash) history.replaceState(null, "", AQUI);
    if (window.tocaSaldo && tocaSaldo()) return;
    if (!C || $("fq").hidden) return;
    if ($("dlg").open) $("dlg").close();
    window.ir("inicio"); $("q").focus(); $("puedo").scrollIntoView();
  }
  addEventListener("hashchange", () => { if (location.hash.includes("puedo")) pregunta(); });
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", e => { if (e.data === "puedo") pregunta(); });
  function permiso() {
    const c = lee("conexion"), f = document.createElement("form"), a = document.createElement("a"), q = new URLSearchParams({ name: "FinAI celular", description: "Leer y cambiar mi copia cifrada", target_name: c.r.split("/")[0], expires_in: 365, contents: "write" });
    a.href = "https://github.com/settings/personal-access-tokens/new?" + q; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "Crear el permiso en GitHub";
    f.innerHTML = '<p class="n">En «Repository access» elige «Only select repositories» y marca solo ' + c.r.split("/")[1] + '. Luego toca «Generate token» y cópialo.</p><label>Permiso nuevo<input type="password" autocomplete="off" required placeholder="github_pat_…"></label><p class="err" role="alert"></p><button class="b p">Guardar</button>';
    f.prepend(a); const b = f.querySelector("button"), e = f.querySelector(".err");
    f.onsubmit = async ev => { ev.preventDefault(); b.disabled = true; e.textContent = ""; try { const n = { ...c, t: f.querySelector("input").value.trim() }; await baja(n, true); await soloDatos(n); pon("conexion", n); pon("permiso", 1); pon("enviado", {}); negado = 0; $("dlg").close(); await late(); await window.carga(); msg("Permiso guardado"); } catch (x) { e.textContent = x.message; } b.disabled = false; };
    window.abre("Cambiar permiso", f);
  }
  // La persona da su permiso en la página de Google, con su propia cuenta. Aquí solo se recibe un código y se manda cifrado a quien la ayuda.
  const VUELTA = AQUI.replace(/index\.html$/, "");
  function pintaGmail() {
    const s = $("gma"); if (!s) return; s.hidden = !(C && C.gmail); if (s.hidden) return;
    const va = cola().some(x => x.u === "/api/gmail"); $("gma-b").hidden = va;
    $("gma-n").textContent = va ? "Listo, ya diste tu permiso. En unos minutos verás tus gastos." : "Así tus gastos se anotan solos. FinAI solo lee los avisos de tu banco: no envía ni borra correos, y nunca te pide tu clave.";
    $("gma-a").hidden = va;
    $("gma-b").onclick = () => { const e = hexa(azar(16)); pon("gmail", e); location.assign("https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({ client_id: C.gmail, redirect_uri: VUELTA, response_type: "code", scope: "https://www.googleapis.com/auth/gmail.readonly", access_type: "offline", prompt: "consent", state: e })); };
  }
  function llegaGmail(v) {
    const e = lee("gmail"); localStorage.removeItem("finai.gmail"); if (!e || e !== v.s || !C.gmail) return; // no lo pidió este celular
    if (v.c) { encola("/api/gmail", { codigo: v.c }); pintaGmail(); } setTimeout(() => msg(v.c ? "Listo, diste tu permiso" : "No se conectó tu Gmail. Puedes intentarlo otra vez."), 900);
  }
  function entra() { $("conecta").hidden = true; document.body.classList.remove("sin"); listo(); $("seg-s").onclick = ponPin; $("seg-l").onclick = () => { pon("sincandado", Date.now()); pintaCandado(); }; pintaCandado(); pintaGmail(); }
  async function inicia() {
    // Un código escaneado trae todo en la dirección. Se borra de ahí enseguida y se pregunta antes de conectar.
    const m = /^#c=([\w-]{100,900})$/.exec(location.hash); let traido = null;
    if (m) { history.replaceState(null, "", AQUI); try { traido = { ...codigo(m[1]), t: String(JSON.parse(atob(m[1].replace(/-/g, "+").replace(/_/g, "/"))).t || "") }; } catch { /* no era un código */ } }
    // Google devuelve aquí un código que sirve una vez. También se borra enseguida de la dirección.
    const g = new URLSearchParams(location.search), vuelve = g.get("state") && { s: g.get("state"), c: g.get("code") };
    if (vuelve) history.replaceState(null, "", AQUI);
    if (candado()) await abreCandado();
    const c = lee("conexion"), t = lee("copia");
    $("salir").onclick = async () => { if (confirm("¿Desconectar este celular? Se borra la copia guardada aquí.")) {
      try { const [, s] = await miAviso(); if (s) { await guardaAviso({ endpoint: s.endpoint, quitar: true }); await s.unsubscribe(); await envia(); } } catch { /* sin internet: el servicio de avisos lo dará de baja */ }
      BORRA.forEach(n => localStorage.removeItem("finai." + n)); location.reload(); } };
    $("cambia").onclick = permiso; setInterval(() => late(), 2e4); document.addEventListener("visibilitychange", () => late(10)); addEventListener("online", () => late());
    if (c && t) try { C = abrir(c.k, t); if (traido) setTimeout(() => msg("Este celular ya está conectado. Para cambiarlo, primero desconéctalo en Mi plan."), 1500); entra(); if (vuelve) llegaGmail(vuelve); return; } catch { /* se vuelve a conectar */ }
    $("conecta").hidden = false;
    if (traido) {
      const s = document.createElement("section"), b = document.createElement("button"), e = document.createElement("p"); s.className = "t";
      s.innerHTML = "<h2>¿Conectamos este celular?</h2><p>Aquí verás tus gastos y cuánto puedes gastar. Sigue solo si un familiar te mostró este código en persona.</p>";
      b.className = "b p"; b.textContent = "Conectar"; e.className = "err"; e.setAttribute("role", "alert"); s.append(e, b);
      b.onclick = async () => {
        b.disabled = true; e.textContent = "";
        try { const [x, d] = await baja(traido, true); await soloDatos(traido); pon("copia", x); pon("conexion", traido); C = d; s.remove(); entra(); if (!suelta) setTimeout(() => window.abre("Ponla en tu pantalla", Object.assign(document.createElement("p"), { textContent: "En Chrome toca los tres puntos ⋮ de arriba y elige «Agregar a pantalla principal». Así la abres como cualquier app." }), Object.assign(document.createElement("button"), { textContent: "Entendido", className: "b p", onclick: () => $("dlg").close() })), 800); }
        catch (x) { e.textContent = x.sinRed ? "No hay internet. Conéctate e inténtalo otra vez." : x.message; }
        b.disabled = false;
      };
      $("conecta").prepend(s); $("conecta").querySelectorAll("section:not(:first-child)").forEach(x => x.hidden = true);
    }
    $("cf").onsubmit = async ev => {
      ev.preventDefault(); const f = ev.target, b = f.querySelector("button"), e = $("ce"); b.disabled = true; e.textContent = "";
      try { const j = codigo(f.c.value), n = { ...j, t: f.p.value.trim() }, [x, d] = await baja(n, true); await soloDatos(n); pon("copia", x); pon("conexion", n); C = d; f.reset(); entra(); }
      catch (x) { e.textContent = x.sinRed ? "No hay internet. Conéctate e inténtalo otra vez." : x.message; }
      b.disabled = false;
    };
  }
  window.fetch = (u, o) => typeof u === "string" && u.startsWith("/api/") ? responde(u, o) : pide(u, o);
  return { inicia, permiso, pintaAvisos, pregunta, enviado: false };
})();
FINAI.inicia();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
