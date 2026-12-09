// Forja · «En lo que he colaborado» (versión 2026-12-09-2: Términos §10, Privacidad §2, §3 y §6, Normas §3).
// En el perfil de una persona, las vitrinas publicadas de proyectos de otras personas o de un equipo en que participa, con una línea sobre su aporte.
// Doble llave: la persona lo pide (Mi cuenta → Perfil) y quien administra el proyecto lo acepta (proyecto → Personas, o el editor de la vitrina).
// Cualquiera de los dos lo quita. Desaparece sola si la vitrina deja de estar publicada o si la persona deja el proyecto. La base decide todo.
//   bloqueColabora(cont)              Mi cuenta → Perfil: tus proyectos posibles, con su estado (pedida, aceptada, quitada)
//   panelColabora(cont, p, {alCambiar}) quien administra: aceptar o quitar
//   pendientesColabora(p)            cuántas esperan respuesta (para el botón Personas y el editor de la vitrina)
//   rolloColabora(lista)             la parte «En lo que he colaborado» de la página del perfil
import { sb, u, esc, toast, ico, etiqueta, tira, timbrar, urlVitrina, colaboracionesActivas, hace } from "./forja.js";
import { TIPOS } from "./guias.js";

export const MAX_APORTE = 60;
const MENSAJE = {
  vacio: "Escribe en una línea qué hiciste en el proyecto.",
  largo: "La línea del aporte va hasta 60 letras.",
  correo: "Quita el correo: cualquiera puede ver tu perfil.",
  telefono: "Quita el teléfono: cualquiera puede ver tu perfil.",
  ofensa: "Hay una palabra que no sigue las Normas de la comunidad.",
  muchas: "Ya pediste muchas hoy. Intenta mañana.",
  moderacion: "Moderación la quitó: no se puede volver a aceptar desde aquí.",
  apagado: "Esto llega cuando rijan los documentos nuevos.",
};
const error = (e) => { const m = /FORJA_(?:COLABORA|PERFIL)_([A-Z_]+)/.exec((e && e.message) || ""); return (m && MENSAJE[m[1].toLowerCase()]) || "No se pudo. Intenta de nuevo."; };
// Lo mismo que revisa la base antes de guardar (privado.perfil_problema): avisar antes de enviar.
const problema = (t) => { const s = String(t || "").toLowerCase(); if (/[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}/.test(s)) return "correo"; if (/\+?[0-9]([\s().-]?[0-9]){8,}/.test(s)) return "telefono"; return null; };
const limpio = (t) => String(t || "").replace(/\s+/g, " ").trim();

/* ---------- estilos: solo variables de forja.css, la escala de letras y los tres radios ---------- */
const CSS = `/* Layout: «En lo que he colaborado» — en Mi cuenta, un boleto por proyecto (timbre, línea del aporte y acciones); en el proyecto, una papeleta por persona; en el perfil, un rollo de boletos que se desliza */
.cb{display:flex;flex-direction:column;gap:12px}
.cb-nota{margin:0;font-size:13px;color:var(--muted)}
.cb-boleto{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px 14px;align-items:start;background:var(--bg);border:1px solid var(--line);border-radius:var(--r-s);padding:14px 16px 14px 22px}
.cb-boleto::before{content:"";position:absolute;left:8px;top:10px;bottom:10px;border-left:2px dashed var(--line)}
.cb-quien{display:flex;flex-direction:column;gap:2px;min-width:0}
.cb-quien b{font-family:var(--f-display);font-weight:800;font-size:17px;line-height:1.2;overflow-wrap:anywhere}
.cb-quien small{font-size:13px;color:var(--muted);overflow-wrap:anywhere}
.cb-boleto .fx-estado{justify-self:end;margin:0}
.cb-cuerpo{grid-column:1/-1;display:flex;flex-direction:column;gap:8px}
.cb-campo{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted)}
.cb-campo input{font:inherit;font-size:17px;color:var(--fg);background:var(--field);border:1px solid var(--line);border-radius:var(--r-s);padding:9px 11px;min-height:44px;min-width:0}
.cb-cuenta{display:flex;justify-content:space-between;gap:8px}
.cb-cuenta span:last-child{font-family:var(--f-num);font-size:12px;white-space:nowrap}
.cb-cuenta .mal{color:var(--bad)}
.cb-aporte{margin:0;font-size:17px;overflow-wrap:anywhere}
.cb-acc{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.cb-acc .cb-b{font:inherit;font-size:15px;min-height:44px;border:1px solid var(--line);border-radius:var(--r-m);background:var(--card);color:var(--fg);padding:0 14px;cursor:pointer}
.cb-acc .cb-b.no{color:var(--bad)}
.cb-acc .cb-b:disabled,.cb-acc .fx-primary:disabled{opacity:.5;cursor:default}
.cb-err{margin:0;font-size:13px;color:var(--bad);font-weight:700}
.cb-err:empty{display:none}
.cb-por{margin:0;font-size:13px;color:var(--muted);white-space:pre-line}
.cb-msg{font:inherit;font-size:17px;color:var(--fg);background:var(--field);border:1px solid var(--line);border-radius:var(--r-s);padding:9px 11px;min-height:44px;width:100%}
@media (max-width:520px){.cb-boleto{grid-template-columns:minmax(0,1fr)}.cb-boleto .fx-estado{justify-self:start;grid-row:2}}
/* la parte del perfil público */
.pf-colab{padding:48px 0 8px}
.pf-colab h2{font-family:var(--f-display);font-size:26px;margin:0 0 6px}
.pf-colab>p{margin:0 0 18px;color:var(--muted)}
.pf-colab .fx-tira-t{position:relative;padding:0 0 18px;gap:10px}
.pf-colab .fx-tira-t>*:not(.pf-port){margin-left:18px;margin-right:18px}
.pf-colab .pf-port{order:-1;aspect-ratio:16/8;padding:12px}
.pf-colab .pf-port span{font-size:36px}
.pf-colab .fx-tira-n{margin-top:2px}
.pf-colab h3{font-family:var(--f-display);font-weight:800;font-size:20px;line-height:1.15;margin:0;overflow-wrap:anywhere}
.pf-colab h3 a{color:var(--fg);text-decoration:none}
.pf-colab h3 a::after{content:"";position:absolute;inset:0}
.pf-colab .fx-tira-t:hover h3 a{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}
.pf-colab .pf-de{position:relative;z-index:1;align-self:flex-start;font-family:var(--f-num);font-size:13px;color:var(--muted)}
.pf-colab .pf-de a{color:var(--muted)}
.pf-colab .pf-aporte{margin:0 18px;font-size:17px;color:var(--fg);overflow-wrap:anywhere}
.pf-colab .fx-etq{align-self:flex-start;margin-top:auto}
`;
const estilos = () => { if (!document.getElementById("cb-css")) document.head.insertAdjacentHTML("beforeend", '<style id="cb-css">' + CSS + "</style>"); };

// Un timbre con su palabra (nunca solo el color).
const TIMBRE = { pedida: ["e-desarrollo", "Pedida"], aceptada: ["e-listo", "Aceptada"], quitada: ["e-archivado", "Quitada"] };
const timbre = (estado, txt) => { const t = TIMBRE[estado]; return t ? '<span class="fx-estado ' + t[0] + '" data-timbre>' + esc(txt || t[1]) + "</span>" : '<span class="fx-estado e-pausa" data-timbre>Sin pedir</span>'; };

/* ---------- Mi cuenta → Perfil ---------- */
export async function bloqueColabora(cont) {
  estilos();
  if (!(await colaboracionesActivas())) { cont.innerHTML = ""; return; }
  cont.innerHTML = '<p class="cb-nota">Cargando…</p>';
  const { data: D, error: er } = await sb.rpc("mis_colaboraciones");
  if (er || !D || D.estado !== "activo") { cont.innerHTML = er ? '<p class="cb-nota">No pudimos cargar tus colaboraciones.</p>' : ""; return; }
  const P = D.proyectos || [];
  cont.innerHTML = '<div class="cb">' +
    '<p class="cb-nota">Muestra en tu perfil proyectos de otras personas o de un equipo en que participas, con una línea sobre tu aporte. Se ve solo si quien administra cada proyecto lo acepta y su vitrina está publicada. Mostrarlo hace público que participas en ese proyecto y, si es de un equipo, que formas parte de él.</p>' +
    (D.perfil ? "" : '<p class="cb-nota"><b>Tu perfil está apagado:</b> nada de esto se ve hasta que lo enciendas.</p>') +
    (P.length ? P.map(boletoMio).join("") : '<div class="fx-empty">Todavía no participas en proyectos de otras personas ni de un equipo. Cuando alguien te invite a uno, aparece aquí.</div>') + "</div>";
  cont.querySelectorAll("[data-cb]").forEach((el) => activarMio(el, P.find((x) => x.id === el.dataset.cb)));
}
function boletoMio(x) {
  const c = x.colaboracion, v = x.vitrina, est = c ? c.estado : null;
  const ve = est === "aceptada" && v;
  const nota = !c ? (v ? "" : "Su vitrina no está publicada: si lo pides, se verá cuando la publiquen.")
    : est === "pedida" ? (x.administras ? "" : "Esperando que quien administra el proyecto lo acepte.") + (v ? "" : " Su vitrina no está publicada todavía.")
    : est === "aceptada" ? (v ? "Se ve en tu perfil." : "Aceptada. Se verá cuando su vitrina esté publicada.")
    : c.quitada_por === "moderacion" ? "Moderación la quitó de tu perfil." + (c.motivo ? "\nMotivo: " + c.motivo : "")
    : "Quien administra el proyecto no la muestra." + (c.motivo ? "\n«" + c.motivo + "»" : "") + " Si cambias la línea de tu aporte, puedes pedirlo de nuevo.";
  return '<div class="cb-boleto" data-cb="' + esc(x.id) + '"><div class="cb-quien"><b>' + esc(v ? v.titulo || x.nombre : x.nombre) + "</b><small>" + (x.equipo ? "Proyecto del equipo " : "Proyecto de ") + esc(x.de) +
      (v ? ' · <a href="' + esc(urlVitrina(v)) + '" target="_blank" rel="noopener">Ver la vitrina</a>' : "") + "</small></div>" +
    timbre(est, ve ? "En tu perfil" : null) +
    '<div class="cb-cuerpo"><label class="cb-campo"><span class="cb-cuenta"><span>Tu aporte, en una línea (como «Ilustré los personajes»)</span><span data-n></span></span>' +
      '<input data-aporte maxlength="' + MAX_APORTE + '" value="' + esc(c ? c.aporte : "") + '" autocomplete="off"' + (c && c.quitada_por === "moderacion" ? " disabled" : "") + "></label>" +
    (nota ? '<p class="cb-por" data-nota>' + esc(nota) + "</p>" : "") + '<p class="cb-err" role="alert" data-err></p>' +
    '<div class="cb-acc">' + (c && c.quitada_por === "moderacion" ? "" : '<button type="button" class="fx-primary" data-pedir>' + (!c ? "Mostrarlo en mi perfil" : est === "quitada" ? "Pedirlo de nuevo" : "Guardar") + "</button>") +
      (c ? '<button type="button" class="cb-b no" data-quitar>' + (est === "quitada" ? "Olvidarla" : "Quitar de mi perfil") + "</button>" : "") + "</div></div></div>";
}
function activarMio(el, x) {
  const c = x.colaboracion, inp = el.querySelector("[data-aporte]"), n = el.querySelector("[data-n]"), err = el.querySelector("[data-err]"), pb = el.querySelector("[data-pedir]");
  const cuenta = () => { const k = limpio(inp.value).length; n.textContent = k + " / " + MAX_APORTE; n.className = k > MAX_APORTE * 0.9 ? "mal" : ""; err.textContent = problema(inp.value) ? MENSAJE[problema(inp.value)] : "";
    if (pb && c && c.estado !== "quitada") pb.hidden = limpio(inp.value) === c.aporte; };
  inp.addEventListener("input", cuenta); cuenta();
  if (pb) pb.onclick = async () => {
    const a = limpio(inp.value);
    if (!a) { err.textContent = MENSAJE.vacio; inp.focus(); return; }
    if (problema(a)) { err.textContent = MENSAJE[problema(a)]; return; }
    if (c && c.estado === "aceptada" && !x.administras && pb.dataset.ok !== "1") { pb.dataset.ok = "1"; pb.textContent = "Se volverá a pedir: toca otra vez"; return; }
    pb.disabled = true;
    const { data, error: e } = await sb.rpc("pedir_colaboracion", { p: x.id, aporte: a });
    if (e) { pb.disabled = false; err.textContent = error(e); return; }
    x.colaboracion = { ...(c || {}), aporte: a, estado: data, quitada_por: null, motivo: null };
    const nuevo = document.createElement("div"); nuevo.innerHTML = boletoMio(x); const b = nuevo.firstChild; el.replaceWith(b); activarMio(b, x); timbrar(b.querySelector("[data-timbre]"));
    toast(data === "aceptada" ? "Listo: ya está en tu perfil." : "Listo: le avisamos a quien administra el proyecto.");
  };
  const qb = el.querySelector("[data-quitar]");
  if (qb) qb.onclick = async () => {
    if (qb.dataset.ok !== "1") { qb.dataset.ok = "1"; qb.textContent = "Toca otra vez para quitarla"; return; }
    qb.disabled = true;
    const { error: e } = await sb.rpc("quitar_mi_colaboracion", { p: x.id });
    if (e) { qb.disabled = false; toast("No se pudo quitar."); return; }
    x.colaboracion = null;
    const nuevo = document.createElement("div"); nuevo.innerHTML = boletoMio(x); const b = nuevo.firstChild; el.replaceWith(b); activarMio(b, x);
    toast("Quitada. Ya no está en tu perfil.");
  };
}

/* ---------- quien administra el proyecto ---------- */
export async function pendientesColabora(p) {
  if (!(await colaboracionesActivas())) return 0;
  const { data } = await sb.rpc("colaboraciones_proyecto", { p });
  return (data || []).filter((x) => x.estado === "pedida").length;
}
export async function panelColabora(cont, p, { alCambiar = () => {} } = {}) {
  estilos();
  if (!(await colaboracionesActivas())) { cont.innerHTML = ""; return 0; }
  const { data, error: er } = await sb.rpc("colaboraciones_proyecto", { p });
  if (er) { cont.innerHTML = ""; return 0; }
  const L = data || [];
  const pintar = () => {
    cont.innerHTML = '<div class="cb"><b>En perfiles</b><p class="cb-nota">Personas del proyecto que piden mostrarlo en su perfil, en «En lo que he colaborado», con una línea sobre su aporte. Se ve solo si lo aceptas y la vitrina está publicada; lo puedes quitar cuando quieras. El perfil del equipo nunca muestra quiénes lo forman.</p>' +
      (L.length ? L.map(papeleta).join("") : '<div class="fx-empty">Nadie lo ha pedido todavía.</div>') + "</div>";
    cont.querySelectorAll("[data-u]").forEach((el) => activarPapeleta(el, L.find((x) => x.user_id === el.dataset.u)));
  };
  const papeleta = (x) => '<div class="cb-boleto" data-u="' + esc(x.user_id) + '"><div class="cb-quien"><b>' + esc(x.quien) + (x.yo ? " (tú)" : "") + "</b><small>" + esc(x.correo) + " · pedido " + hace(x.pedida_en) + "</small></div>" +
    timbre(x.estado, x.estado === "aceptada" && x.vitrina && x.perfil ? "En su perfil" : null) +
    '<div class="cb-cuerpo"><p class="cb-aporte">«' + esc(x.aporte) + "»</p>" +
    '<p class="cb-por">' + esc(x.estado === "pedida" ? "Espera tu respuesta." : x.estado === "aceptada" ? (x.vitrina ? (x.perfil ? "Se ve en su perfil." : "Su perfil está apagado: aún no se ve.") : "Se verá cuando publiques la vitrina.")
      : x.quitada_por === "moderacion" ? "Moderación la quitó." : "No la muestras.") + "</p>" +
    '<div class="cb-acc" data-acc>' + (x.estado !== "aceptada" && x.quitada_por !== "moderacion" ? '<button type="button" class="fx-primary" data-si>Aceptar</button>' : "") +
      (x.estado !== "quitada" ? '<button type="button" class="cb-b no" data-no>' + (x.estado === "aceptada" ? "Quitar de su perfil" : "No aceptar") + "</button>" : "") + "</div></div></div>";
  const activarPapeleta = (el, x) => {
    const si = el.querySelector("[data-si]"), no = el.querySelector("[data-no]");
    const responder = async (acepta, mensaje) => {
      const { error: e } = await sb.rpc("responder_colaboracion", { p, u: x.user_id, acepta, mensaje: mensaje || null });
      if (e) { toast(error(e)); return; }
      x.estado = acepta ? "aceptada" : "quitada"; x.quitada_por = acepta ? null : "proyecto";
      const n = document.createElement("div"); n.innerHTML = papeleta(x); const b = n.firstChild; el.replaceWith(b); activarPapeleta(b, x); timbrar(b.querySelector("[data-timbre]"));
      toast(acepta ? "Aceptada. Le avisamos." : x.yo ? "Listo." : "Listo. Le avisamos."); alCambiar(L.filter((y) => y.estado === "pedida").length);
    };
    if (si) si.onclick = () => { si.disabled = true; responder(true); };
    if (no) no.onclick = () => {
      if (no.dataset.ok === "1") { no.disabled = true; responder(false, (el.querySelector(".cb-msg") || {}).value); return; }
      no.dataset.ok = "1"; no.textContent = x.estado === "aceptada" ? "Sí, quitarla" : "Sí, no aceptarla";
      if (!x.yo) el.querySelector("[data-acc]").insertAdjacentHTML("beforebegin", '<label class="cb-campo">Por qué (opcional: lo recibe como aviso)<input class="cb-msg" maxlength="300" autocomplete="off"></label>');
    };
  };
  pintar();
  return L.filter((x) => x.estado === "pedida").length;
}

/* ---------- la parte del perfil público ---------- */
export function rolloColabora(lista, { portada, quien } = {}) {
  estilos();
  if (!lista || !lista.length) return "";
  return '<section class="pf-colab" aria-labelledby="pf-colab-t"><span class="fx-marcas" aria-hidden="true"></span><div class="pf-mas-cab"><h2 id="pf-colab-t">En lo que he colaborado</h2>' +
    (lista.length > 3 ? '<span class="pf-flechas"><button type="button" data-ir-c="-1" aria-label="Anteriores">' + ico("atras", 20) + '</button><button type="button" data-ir-c="1" aria-label="Siguientes">' + ico("flecha", 20) + "</button></span>" : "") + "</div>" +
    "<p>Proyectos de otras personas o de un equipo en que participa " + esc(quien || "") + ".</p>" +
    tira(lista.map((x) => ({ cuerpo: (portada ? portada(x) : "") + '<h3><a href="' + esc(urlVitrina(x)) + '">' + esc(x.titulo || "Sin título") + "</a></h3>" +
      (x.de ? '<span class="pf-de">de <span data-perfil="' + esc(x.de) + '">@' + esc(x.de) + "</span></span>" : "") +
      '<p class="pf-aporte">' + esc(x.aporte) + "</p>" + etiqueta(x.tipo, TIPOS[x.tipo] || "Proyecto") })), { rollo: true }) + "</section>";
}
export function activarRollo(raiz) {
  const r = raiz.querySelector(".pf-colab .fx-tira"); if (!r) return;
  raiz.querySelectorAll("[data-ir-c]").forEach((b) => b.onclick = () => r.scrollBy({ left: +b.dataset.irC * (r.querySelector(".fx-tira-t").offsetWidth) * 2, behavior: "smooth" }));
}
