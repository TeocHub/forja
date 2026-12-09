// Forja · página pública de una vitrina. La usan vitrina/?v=<slug> (la dirección de siempre) y 404.html,
// que sirve /<usuario>/<proyecto> en GitHub Pages (Términos §6, desde la versión 2026-12-09).
// vitrina/?v= lleva a la dirección nueva cuando el espacio ya eligió su @usuario (la base solo guarda @usuario desde que rige esa versión).
// Por dentro todo sigue usando el slug (seguir, recompensas, reportes): no cambia aunque cambie la dirección.
import { sb, u, RAIZ, limite, esc } from "./forja.js";
import { pintarVitrina, normal, CSS_VITRINA } from "./vitrina.js";
import { TIPOS } from "./guias.js";
const CSS_PAGINA = `/* Layout: vitrina pública — portada a todo lo ancho, índice pegajoso y secciones del proyecto (historia, galería, mundo, novedades, enlaces) */
html,body{margin:0;background:var(--bg)}
.vt-estado{min-height:100vh;display:grid;place-items:center;padding:24px;text-align:center;font-family:var(--f-body);color:var(--muted)}
.vt-estado h1{font-family:var(--f-display);color:var(--fg);font-size:26px;margin:0 0 8px}
.vt-estado a{color:var(--accent)}
.rep{border:0;border-radius:18px;padding:0;width:min(520px,94vw);background:var(--card);color:var(--fg);box-shadow:0 24px 60px rgba(10,14,30,.3);font-family:var(--f-body)}
.rep::backdrop{background:rgba(10,12,20,.55)}
.rep-c{padding:22px;display:flex;flex-direction:column;gap:12px;font-size:15px;line-height:1.5}
.rep-c h2{font-family:var(--f-display);font-size:23px;margin:0}
.rep-c p{margin:0;color:var(--muted)}
.rep fieldset{border:0;padding:0;margin:0;display:flex;flex-direction:column;gap:6px}
.rep legend{font-weight:700;margin-bottom:6px}
.rep-op{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line);border-radius:10px;padding:8px 10px;cursor:pointer}
.rep-op:has(input:checked){border-color:var(--accent);background:var(--accent-soft)}
.rep-op input{margin-top:4px;accent-color:var(--accent)}
.rep-op span{display:flex;flex-direction:column}
.rep-op small{color:var(--muted);font-size:13px}
.rep-det{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted)}
.rep-det textarea{font:inherit;font-size:14px;border:1px solid var(--line);background:var(--field);color:var(--fg);border-radius:8px;padding:8px}
.rep-nota{font-size:13px}
.rep-msg{color:var(--bad)!important;font-weight:700;font-size:14px}
.rep-msg:empty{display:none}
.rep-pie{display:flex;justify-content:flex-end;gap:8px}
.rep-no,.rep-si{font:inherit;font-size:14px;border-radius:10px;padding:8px 14px;cursor:pointer;text-decoration:none}
.rep-no{border:1px solid var(--line);background:var(--card);color:var(--fg)}
.rep-si{border:1px solid var(--fg);background:var(--fg);color:var(--bg);font-weight:700}
.rep-si:disabled{opacity:.5}
.vt-aviso{position:fixed;left:50%;bottom:24px;transform:translate(-50%,20px);opacity:0;pointer-events:none;background:#16171c;color:#fff;font:15px/1.4 system-ui,sans-serif;padding:10px 16px;border-radius:12px;transition:.2s;z-index:50;max-width:calc(100vw - 32px)}
.vt-aviso.ver{opacity:1;transform:translate(-50%,0)}
`;
document.head.insertAdjacentHTML("beforeend", "<style>" + CSS_PAGINA + CSS_VITRINA + "</style>");
let slug = "";
const raiz = document.getElementById("raiz");
const nada = (t, x) => { raiz.innerHTML = '<div class="vt-estado"><div><h1>' + t + "</h1><p>" + x + '</p><p><a href="' + RAIZ + '">Ir a Forja</a></p></div></div>'; };
// Para volver aquí después de entrar (con ?seguir=1 o ?anotar=…): la dirección actual, relativa a la raíz.
const aqui = (extra) => { const q = new URLSearchParams(location.search); if (extra) { const [k, v] = extra.split("="); q.set(k, v); } const s = q.toString(); return location.pathname.replace(/^\//, "") + (s ? "?" + s : ""); };
const COLS = "slug,datos,publicado_en,usuario,nombre";
const SLUG = /^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/, USUARIO = /^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$/;
// Lleva a otra dirección conservando ?seguir, ?anotar y el #.
function ir(ruta, sacar = []) { const q = new URLSearchParams(location.search); sacar.forEach((k) => q.delete(k)); const s = q.toString(); location.replace(u(ruta) + (s ? "?" + s : "") + location.hash); }

// vitrina/?v=<slug>
export async function porSlug() {
  slug = (new URLSearchParams(location.search).get("v") || "").toLowerCase();
  if (!SLUG.test(slug)) { nada("No encontramos esta vitrina", "Revisa que el enlace esté completo."); return; }
  const { data, error } = await sb.from("vitrinas_publicadas").select(COLS).eq("slug", slug).maybeSingle();
  if (error) { nada("No pudimos cargar la vitrina", "Puede ser la conexión. Intenta de nuevo en un momento."); return; }
  if (!data) { nada("Esta vitrina no está publicada", "Puede que su creador la haya retirado o cambiado de dirección."); return; }
  if (data.usuario && data.nombre) { ir(data.usuario + "/" + data.nombre, ["v"]); return; }
  mostrar(data);
}

// 404.html: /<usuario>/<proyecto>. Si el @usuario cambió hace menos de 30 días, lleva al nuevo.
// /<usuario> solo es el perfil público (perfil.js): apagado, oculto o de una cuenta suspendida se ve igual que un @usuario que no existe.
export async function porDireccion() {
  const partes = location.pathname.split("/").filter(Boolean).map((x) => { try { return decodeURIComponent(x).toLowerCase(); } catch (e) { return ""; } });
  if (partes.length === 1 && USUARIO.test(partes[0])) { (await import("./perfil.js")).paginaPerfil(raiz, partes[0]); return; }
  if (partes.length !== 2 || !USUARIO.test(partes[0]) || !SLUG.test(partes[1])) { nada("No encontramos esta página", "Revisa que el enlace esté completo."); return; }
  const [usuario, nombre] = partes;
  const { data, error } = await sb.from("vitrinas_publicadas").select(COLS).eq("usuario", usuario).eq("nombre", nombre).maybeSingle();
  if (error) { nada("No pudimos cargar la vitrina", "Puede ser la conexión. Intenta de nuevo en un momento."); return; }
  if (data) { if (location.pathname !== "/" + usuario + "/" + nombre) history.replaceState(null, "", u(usuario + "/" + nombre).slice(location.origin.length) + location.search + location.hash); mostrar(data); return; }
  const r = await sb.rpc("ver_direccion", { usuario, proyecto: nombre });
  if (r.data && r.data.estado === "vitrina" && (r.data.usuario !== usuario || r.data.nombre !== nombre)) { ir(r.data.usuario + "/" + r.data.nombre); return; }
  // Cuentas probadoras: la dirección nueva ya existe para ellas, pero la vitrina publicada aún no tiene el @usuario (llega el 24 de diciembre).
  if (r.data && r.data.estado === "vitrina" && r.data.slug) {
    const v = await sb.from("vitrinas_publicadas").select(COLS).eq("slug", r.data.slug).maybeSingle();
    if (v.data) { mostrar({ ...v.data, usuario: v.data.usuario || r.data.usuario }); return; }
  }
  nada("No encontramos esta vitrina", "Revisa que el enlace esté completo. También puede que su creador la haya retirado o cambiado de dirección.");
}

function mostrar(data) {
  slug = data.slug;

  const d = normal(data.datos);
  document.title = (d.titulo || "Vitrina") + " · Forja";
  const desc = d.lema || (TIPOS[d.tipo] ? TIPOS[d.tipo] + " en Forja" : "Un proyecto en Forja");
  document.querySelector('meta[name="description"]').content = desc;
  document.querySelector('meta[property="og:title"]').content = d.titulo || "Vitrina";
  document.querySelector('meta[property="og:description"]').content = desc;
  document.querySelector('meta[name="theme-color"]').content = d.acento;
  document.documentElement.style.background = "transparent";
  pintarVitrina(raiz, d, { fecha: (data.publicado_en || "").slice(0, 10), usuario: data.usuario });
  // «Vitrina de @usuario» lleva al perfil si su dueño lo encendió.
  if (data.usuario) import("./perfil.js").then((m) => m.enlazarPerfiles(raiz)).catch(() => {});
  document.body.style.background = getComputedStyle(raiz.querySelector(".vt")).backgroundColor;
  if (location.hash && location.hash !== "#reportar") { const s = document.querySelector("#vt-" + location.hash.slice(1)); if (s) s.scrollIntoView(); }
  const rb = raiz.querySelector(".vt-reportar"); if (rb) rb.onclick = reportar;
  if (location.hash === "#reportar") reportar();
  if (d.seguir.activo) seguir(d);
  if (raiz.querySelector("[data-anotar]")) anotar(d);
}

// "Me interesa" en una recompensa: con cuenta, sin pago ni compromiso. Quien creó la vitrina ve cuántas personas, nunca quiénes.
async function anotar(d) {
  const botones = [...raiz.querySelectorAll("[data-anotar]")];
  const pintar = (e) => {
    if (!e) return;
    const mias = new Set(e.mias || []);
    botones.forEach((b) => {
      const si = mias.has(b.dataset.anotar);
      b.setAttribute("aria-pressed", String(si)); b.querySelector("span").textContent = si ? "Anotado ✓" : "Me interesa";
      if (e.propia) { b.disabled = true; b.title = "Es tu vitrina: así la ve la gente"; }
      const c = b.nextElementSibling, n = e.conteo ? e.conteo[b.dataset.anotar] || 0 : null;
      if (c) { c.hidden = !n; c.textContent = n === 1 ? "1 persona interesada" : (n || 0).toLocaleString("es-CL") + " personas interesadas"; }
    });
  };
  const { data: ses } = await sb.auth.getSession();
  const est = await sb.rpc("estado_recompensas", { slug }); pintar(est.data);
  const q = new URLSearchParams(location.search), pedido = q.get("anotar");
  if (ses.session && pedido) {
    q.delete("anotar"); history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q.toString() : "") + "#recompensas");
    if (est.data && !est.data.propia && !(est.data.mias || []).includes(pedido)) {
      const r = await sb.rpc("anotar_recompensa", { slug, tier: pedido, si: true });
      if (!r.error) { pintar(r.data); aviso(r.data.sigue ? "Listo: quedaste anotado y te avisaremos por correo cuando abra." : "Listo: quedaste anotado."); }
    }
  }
  botones.forEach((b) => b.onclick = async () => {
    if (!ses.session) {
      let dl = document.getElementById("rep"); if (dl) dl.remove();
      const t = d.recompensas.tiers.find((x) => x.id === b.dataset.anotar) || {};
      dl = document.createElement("dialog"); dl.id = "rep"; dl.className = "rep";
      dl.innerHTML = '<div class="rep-c"><h2>Me interesa «' + esc(t.nombre || "esta recompensa") + '»</h2><p>Anotarte no es un pago ni un compromiso: le muestra a quien crea <b>' + esc(d.titulo || "el proyecto") + '</b> qué quiere la gente' + (d.seguir.activo ? ", y te llegará un correo cuando abra la campaña" : "") + '. Puedes quitarte cuando quieras.</p><p>Necesitas una cuenta gratis de Forja: solo pide tu correo. Nadie ve tu correo.</p><div class="rep-pie"><button type="button" class="rep-no">Ahora no</button><a class="rep-si" href="' + u("entrar/?siguiente=" + encodeURIComponent(aqui("anotar=" + b.dataset.anotar))) + '">Entrar y anotarme</a></div></div>';
      document.body.appendChild(dl); dl.showModal(); dl.querySelector(".rep-no").onclick = () => dl.close();
      return;
    }
    const si = b.getAttribute("aria-pressed") !== "true";
    b.disabled = true;
    const r = await sb.rpc("anotar_recompensa", { slug, tier: b.dataset.anotar, si });
    b.disabled = false;
    if (r.error) { aviso(limite(r.error) || "No se pudo guardar. Intenta de nuevo."); return; }
    pintar(r.data); aviso(!si ? "Ya no estás anotado en esa recompensa." : r.data.sigue ? "Listo: quedaste anotado y te avisaremos por correo cuando abra." : "Listo: quedaste anotado.");
  });
}

// Seguir el proyecto: con cuenta (así nadie anota correos ajenos ni hay bots). Quien creó la vitrina
// solo ve cuántas personas la siguen, nunca quiénes; los avisos llegan por correo y se cancelan con un toque.
async function seguir(d) {
  const b = raiz.querySelector("[data-seguir]"), n = raiz.querySelector(".vt-seguir-n"), txt = b.querySelector("span"), base = txt.textContent;
  const pintar = (e) => {
    if (!e) return;
    b.setAttribute("aria-pressed", String(!!e.sigo)); txt.textContent = e.sigo ? "Siguiendo" : base;
    if (e.propia) { b.disabled = true; b.title = "Es tu vitrina: así la ve la gente"; }
    if (e.total != null && e.total > 0) { n.hidden = false; n.textContent = e.total === 1 ? "1 persona lo sigue" : e.total.toLocaleString("es-CL") + " personas lo siguen"; } else n.hidden = true;
  };
  const { data: ses } = await sb.auth.getSession();
  const est = await sb.rpc("estado_seguir", { slug }); pintar(est.data);
  const q = new URLSearchParams(location.search);
  if (ses.session && q.get("seguir") === "1") {
    q.delete("seguir"); history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q.toString() : ""));
    if (est.data && !est.data.sigo && !est.data.propia) { const r = await sb.rpc("seguir_vitrina", { slug, seguir: true }); if (!r.error) { pintar(r.data); aviso("Listo: te avisaremos por correo cuando haya novedades."); } }
  }
  b.onclick = async () => {
    if (!ses.session) {
      let dl = document.getElementById("rep"); if (dl) dl.remove();
      dl = document.createElement("dialog"); dl.id = "rep"; dl.className = "rep";
      dl.innerHTML = '<div class="rep-c"><h2>' + esc(base) + '</h2><p>Sigue <b>' + esc(d.titulo || "este proyecto") + '</b> y te llegará un correo cuando su creador publique novedades. Puedes dejar de seguirlo cuando quieras, con un toque.</p><p>Necesitas una cuenta gratis de Forja: solo pide tu correo. Quien creó la vitrina ve cuántas personas la siguen, nunca tu correo.</p><div class="rep-pie"><button type="button" class="rep-no">Ahora no</button><a class="rep-si" href="' + u("entrar/?siguiente=" + encodeURIComponent(aqui("seguir=1"))) + '">Entrar y seguir</a></div></div>';
      document.body.appendChild(dl); dl.showModal(); dl.querySelector(".rep-no").onclick = () => dl.close();
      return;
    }
    const sigo = b.getAttribute("aria-pressed") === "true";
    b.disabled = true;
    const r = await sb.rpc("seguir_vitrina", { slug, seguir: !sigo });
    b.disabled = false;
    if (r.error) { aviso(limite(r.error) || "No se pudo guardar. Intenta de nuevo."); return; }
    pintar(r.data); aviso(sigo ? "Dejaste de seguir este proyecto." : "Listo: te avisaremos por correo cuando haya novedades.");
  };
}
function aviso(t) {
  let a = document.getElementById("vt-aviso"); if (!a) { a = document.createElement("div"); a.id = "vt-aviso"; a.className = "vt-aviso"; a.setAttribute("role", "status"); document.body.appendChild(a); }
  a.textContent = t; a.classList.add("ver"); clearTimeout(a._t); a._t = setTimeout(() => a.classList.remove("ver"), 3800);
}

// Reportar: solo con cuenta (así se frenan los reportes automáticos). Lo revisa siempre una persona.
const MOTIVOS = [["estafa", "Estafa o engaño", "Promete algo que no existe, pide pagos falsos o suplanta a alguien."], ["ofensivo", "Odio, acoso o violencia", "Ataca a personas o grupos, amenaza o glorifica violencia real."],
  ["menores", "Pone en riesgo a menores", "Contenido sexual o dañino que involucra a menores de edad."], ["derechos", "Usa obras ajenas como propias", "Imágenes, música, personajes o marcas de otros sin permiso."],
  ["datos", "Datos personales de otra persona", "Teléfonos, direcciones, fotos privadas u otros datos sin consentimiento."], ["spam", "Spam o enlaces dañinos", "Publicidad engañosa, vitrina vacía o enlaces maliciosos."], ["otro", "Otra cosa", "Algo que incumple las normas y no está en la lista."]];
async function reportar() {
  const { data } = await sb.auth.getSession();
  let dl = document.getElementById("rep"); if (dl) dl.remove();
  dl = document.createElement("dialog"); dl.id = "rep"; dl.className = "rep";
  dl.innerHTML = !data.session
    ? '<div class="rep-c"><h2>Reportar esta vitrina</h2><p>Para reportar necesitas una cuenta de Forja con al menos un día de antigüedad. Así evitamos que programas automáticos envíen reportes falsos.</p><p>Crear una cuenta es gratis y solo pide tu correo.</p><div class="rep-pie"><button type="button" class="rep-no">Cancelar</button><a class="rep-si" href="' + u("entrar/?siguiente=" + encodeURIComponent(aqui())) + '">Entrar o crear cuenta</a></div></div>'
    : '<form class="rep-c" id="rep-f"><h2>Reportar esta vitrina</h2><p>Una persona del equipo revisará tu reporte. Nada se oculta automáticamente, y quien publicó la vitrina no sabrá quién la reportó.</p><fieldset><legend>¿Qué pasa?</legend>' +
      MOTIVOS.map(([k, n, d]) => '<label class="rep-op"><input type="radio" name="m" value="' + k + '" required><span><b>' + n + "</b><small>" + d + "</small></span></label>").join("") +
      '</fieldset><label class="rep-det"><span>Cuéntanos qué viste (opcional, ayuda mucho)</span><textarea id="rep-d" maxlength="1000" rows="3"></textarea></label>' +
      '<p class="rep-nota">Reportar de mala fe (para atacar a alguien o a la competencia) tiene consecuencias. Lee las <a href="' + u("normas/#reportar") + '" target="_blank" rel="noopener">normas</a>.</p><p class="rep-msg" id="rep-msg" role="alert"></p>' +
      '<div class="rep-pie"><button type="button" class="rep-no">Cancelar</button><button type="submit" class="rep-si">Enviar reporte</button></div></form>';
  document.body.appendChild(dl); dl.showModal();
  dl.querySelectorAll(".rep-no").forEach((b) => b.onclick = () => dl.close());
  const f = document.getElementById("rep-f"); if (!f) return;
  f.onsubmit = async (e) => {
    e.preventDefault();
    const m = f.querySelector("input[name=m]:checked"); if (!m) return;
    f.querySelector(".rep-si").disabled = true;
    const { error } = await sb.rpc("reportar_vitrina", { slug, motivo: m.value, detalle: document.getElementById("rep-d").value });
    if (error) { document.getElementById("rep-msg").textContent = limite(error) || "No se pudo enviar el reporte. Intenta de nuevo."; f.querySelector(".rep-si").disabled = false; return; }
    dl.innerHTML = '<div class="rep-c"><h2>Gracias por avisar</h2><p>Recibimos tu reporte. Una persona lo va a revisar y te contaremos el resultado en <a href="' + u("cuenta/") + '">Mi cuenta</a>.</p><div class="rep-pie"><button type="button" class="rep-si" id="rep-ok">Listo</button></div></div>';
    document.getElementById("rep-ok").onclick = () => dl.close();
  };
}
