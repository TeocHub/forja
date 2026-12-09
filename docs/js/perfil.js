// Forja · perfil público en /<usuario> (Términos §10, Normas §3, §8 y §12, Privacidad §2 y §6 desde la versión 2026-12-09).
// Optativo y parte apagado: nombre visible (si está vacío, el @usuario), bio corta, imagen por enlace, enlaces y las vitrinas publicadas;
// desde la 2026-12-09-2, también «En lo que he colaborado», solo en perfiles personales. Ambas van en estantes tipo catálogo (estante()).
// Nunca correo, edad ni domicilio. El de un equipo lo editan sus dueños y nunca muestra la lista de personas.
// La base decide todo (privado.perfil_visible, guardar_perfil, ver_perfil); aquí solo se muestra y se ayuda a llenarlo.
//   paginaPerfil(raiz, usuario)  la página pública (la abre 404.html por medio de vitrina-pagina.js)
//   bloquePerfil(cont, e, fila)  Mi cuenta → Perfil: encenderlo, editarlo y borrarlo
//   enlazarPerfiles(cont)        en Explorar y en cada vitrina, el @usuario lleva al perfil si está encendido
import { sb, u, RAIZ, esc, toast, nav, ico, limite, etiqueta, fAvance, ayudaImagenes, probarImagen, usuariosActivos, modoPrueba, franjaPrueba, urlVitrina, timbrar } from "./forja.js";
import { TIPOS, ESTADOS } from "./guias.js";
// ACENTO_TIPO de vitrina.js se carga solo en la página pública (vitrina.js trae la pizarra: Mi cuenta no la necesita).
let ACENTO_TIPO = { otro: "#5b6275" };

export const SITIO = "forja.digitalmonster.cl";
export const MAX = { nombre: 50, bio: 300, enlaces: 8, etiqueta: 40 };
export const MENSAJE = {
  correo: "Quita el correo: cualquiera puede ver tu perfil. Para que te escriban, enlaza una red o tu sitio.",
  telefono: "Quita el teléfono (también los enlaces de WhatsApp): cualquiera puede ver tu perfil.",
  ofensa: "Hay una palabra que no sigue las Normas de la comunidad.",
  suplanta: "Ese nombre se podría confundir con Forja, Digital Monster o su equipo.",
  enlace: "Cada enlace tiene que ser una dirección completa que empiece con https://.",
  enlaces: "Puedes poner hasta 8 enlaces.",
  imagen: "La imagen tiene que ser un enlace directo que empiece con https://.",
  largo: "El nombre visible va hasta 50 letras y la bio hasta 300.",
  sin_usuario: "Primero elige tu @usuario: el perfil vive en su dirección.",
  apagado: "El perfil llega cuando rijan los documentos nuevos.",
};
const ERROR = (e) => { const m = /FORJA_PERFIL_([A-Z_]+)/.exec((e && e.message) || ""); return m ? MENSAJE[m[1].toLowerCase()] || null : null; };
// Lo mismo que revisa privado.perfil_problema, para avisar antes de guardar (la base revisa todo de nuevo).
export function problemaLocal(t, modo = "texto") {
  const s = String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  if (!s.trim()) return null;
  if (/[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}/.test(s)) return "correo";
  if (/(wa\.me\/|whatsapp\.com|^tel:|[^a-z]tel:)/.test(s) || (modo !== "url" && /\+?[0-9]([\s().-]?[0-9]){8,}/.test(s))) return "telefono";
  return null;
}
const okUrl = (x) => (/^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/i.test(x || "") ? x : "");
// "https://www.instagram.com/ana/" → "instagram.com/ana": lo que se lee en el perfil cuando el enlace no tiene etiqueta.
export const corto = (url) => String(url || "").replace(/^https:\/\/(www\.)?/i, "").replace(/\/$/, "").slice(0, 48);

// Reportar un perfil: los mismos motivos que una vitrina (Normas §8).
export const MOTIVOS = [["estafa", "Estafa o suplantación", "Se hace pasar por otra persona, creador, estudio o marca, o promete algo falso."], ["ofensivo", "Odio, acoso o violencia", "Ataca a personas o grupos, amenaza o glorifica violencia real."],
  ["menores", "Pone en riesgo a menores", "Contenido sexual o dañino que involucra a menores de edad."], ["derechos", "Usa obras ajenas como propias", "Imágenes, nombres o marcas de otros sin permiso."],
  ["datos", "Datos personales", "Muestra un correo, un teléfono, un domicilio u otros datos, propios o de otra persona."], ["spam", "Spam o enlaces dañinos", "Publicidad engañosa o enlaces maliciosos."], ["otro", "Otra cosa", "Algo que incumple las Normas y no está en la lista."]];

/* ---------- estilos (solo variables de forja.css, la escala de letras y los tres radios) ---------- */
const CSS = `/* Layout: perfil público — ficha del creador (imagen, nombre, @usuario, bio, enlaces), su vitrina más nueva destacada y las demás en un estante que se desliza */
.pf{max-width:1120px;margin:0 auto;padding-block:24px 72px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));font-family:var(--f-body);font-size:15px;line-height:1.55;color:var(--fg)}
.pf-cab{display:grid;grid-template-columns:auto minmax(0,1fr);gap:20px 32px;align-items:start;padding:40px 0 48px}
.pf-ava{width:144px;height:144px;border-radius:50%;overflow:hidden;background:var(--mesa);display:grid;place-items:center;flex:none;box-shadow:0 0 0 1px var(--line)}
.pf-ava img{width:100%;height:100%;object-fit:cover;display:block}
.pf-ava.con span{display:none}
.pf-ava span{font-family:var(--f-display);font-weight:800;font-stretch:110%;font-size:56px;line-height:1;color:var(--cat)}
.pf-quien{display:flex;flex-direction:column;gap:10px;min-width:0}
.pf-quien h1{font-family:var(--f-display);font-weight:800;font-size:56px;line-height:1;letter-spacing:-.03em;margin:0;overflow-wrap:anywhere}
.pf-u{margin:0;display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;font-family:var(--f-num);font-size:15px;color:var(--muted)}
.pf-u b{color:var(--fg);font-weight:600}
.pf-bio{margin:4px 0 0;font-size:17px;max-width:60ch;white-space:pre-line;overflow-wrap:anywhere}
.pf-enl{margin:6px 0 0;display:flex;flex-wrap:wrap;gap:8px}
.pf-enl a{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border:1px solid var(--line);border-radius:var(--r-m);background:var(--card);color:var(--fg);text-decoration:none;font-size:15px;max-width:100%}
.pf-enl a span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pf-enl a:hover{border-color:var(--fg)}
.pf-enl .fx-ico{flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;color:var(--muted)}
.pf-vit{background:var(--mesa);box-shadow:0 0 0 100vmax var(--mesa);clip-path:inset(0 -100vmax);padding:40px 0 48px;display:flex;flex-direction:column;gap:48px}
.pf-port{position:relative;aspect-ratio:5/4;background:var(--ac);display:flex;align-items:flex-end;padding:14px;overflow:hidden}
.pf-port img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pf-port span{position:relative;font-family:var(--f-display);font-weight:800;font-size:56px;line-height:1;color:var(--blanco);opacity:.85}
.pf-port.con span{display:none}
/* Estante (tipo catálogo): boletos del mismo ancho que se deslizan de lado; mide lo mismo con 1 o con 60 */
.pf-h2{font-family:var(--f-display);font-size:26px;margin:6px 0 16px}
.pf-est-cab{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:16px}
.pf-est-cab h2{font-family:var(--f-display);font-size:26px;margin:6px 0 0}
.pf-est-cab p{margin:4px 0 0;color:var(--muted);font-size:15px}
.pf-flechas{display:flex;gap:6px;flex:none}
.pf-flechas[hidden]{display:none}
.pf-flechas button{width:44px;height:44px;display:grid;place-items:center;border:1px solid var(--line);border-radius:var(--r-m);background:var(--card);color:var(--fg);cursor:pointer}
.pf-flechas button:disabled{opacity:.4;cursor:default}
.pf-flechas .fx-ico{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.pf-estante{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:12px;scrollbar-width:thin;overscroll-behavior-x:contain}
.pf-lomo{position:relative;flex:0 0 300px;scroll-snap-align:start;display:flex;flex-direction:column;background:var(--card);color:var(--fg)}
.pf-lomo-t{flex:1;padding:14px 16px 16px;display:flex;flex-direction:column;gap:6px;align-items:flex-start;min-width:0}
.pf-lomo h3{font-family:var(--f-display);font-weight:800;font-size:20px;line-height:1.15;margin:0;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pf-lomo h3 a{color:var(--fg);text-decoration:none}
.pf-lomo h3 a::after{content:"";position:absolute;inset:0}
.pf-lomo:hover h3 a{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}
.pf-lema{margin:0;color:var(--muted);font-size:15px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pf-aporte{margin:0;font-size:15px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pf-de{position:relative;z-index:1;font-family:var(--f-num);font-size:13px;color:var(--muted)}
.pf-de a{color:var(--muted)}
.pf-meta{margin-top:auto;padding-top:6px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.pf-meta .fx-estado{margin:0}
.pf-pie{margin-top:40px;border-top:1px solid var(--line);padding-top:16px;color:var(--muted);font-size:13px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center}
.pf-pie a,.pf-pie .fx-link{color:var(--muted)}
.pf-pie .fx-link{min-height:44px}
.pf-estado{min-height:70vh;display:grid;place-items:center;text-align:center;color:var(--muted)}
.pf-estado h1{font-family:var(--f-display);color:var(--fg);font-size:26px;margin:0 0 8px}
.pf .fx-cierre{margin-top:56px}
@media (max-width:620px){.pf-cab{grid-template-columns:minmax(0,1fr);padding:24px 0 36px}.pf-ava{width:104px;height:104px}.pf-ava span{font-size:36px}.pf-quien h1{font-size:36px}.pf-flechas{display:none}.pf-lomo{flex-basis:80%}.pf-est-cab h2{font-size:20px}}
/* diálogo de reporte */
.pf-op{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line);border-radius:var(--r-m);padding:10px 12px;min-height:44px;cursor:pointer}
.pf-op:has(input:checked){border-color:var(--fg);background:var(--suave)}
.pf-op input{width:18px;height:18px;margin-top:3px;accent-color:var(--fg);flex:none}
.pf-op span{display:flex;flex-direction:column}
.pf-op small{color:var(--muted);font-size:13px}
.pf-ops{display:flex;flex-direction:column;gap:6px;border:0;margin:0;padding:0}
.pf-ops legend{font-weight:700;margin-bottom:6px;padding:0}
.pf-det{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted)}
.pf-det textarea{font:inherit;font-size:17px;color:var(--fg);background:var(--field);border:1px solid var(--line);border-radius:var(--r-s);padding:8px 10px;resize:vertical}
.pf-err{margin:0;color:var(--bad)!important;font-weight:700}
.pf-err:empty{display:none}
`;
const estilos = () => { if (!document.getElementById("pf-css")) document.head.insertAdjacentHTML("beforeend", '<style id="pf-css">' + CSS + "</style>"); };

/* ---------- la página pública ---------- */
const nada = (raiz, t, x) => { raiz.innerHTML = '<div class="pf"><header><nav data-forja-nav></nav></header><div class="pf-estado"><div><h1>' + esc(t) + "</h1><p>" + esc(x) + '</p><p><a href="' + RAIZ + '">Ir a Forja</a></p></div></div></div>'; nav(null); };
const acento = (x) => (/^#[0-9a-f]{6}$/i.test(x.acento || "") ? x.acento : ACENTO_TIPO[x.tipo] || ACENTO_TIPO.otro);
const portada = (x) => { const img = okUrl(x.portada);
  return '<div class="pf-port' + (img ? " con" : "") + '" style="--ac:' + acento(x) + '">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.remove(\'con\');this.remove()">' : "") + "<span>" + esc((x.titulo || "·").slice(0, 1).toUpperCase()) + "</span></div>"; };
const estado = (x) => (x.estado && ESTADOS[x.estado] ? '<span class="fx-estado e-' + esc(x.estado) + '" style="--tc:' + acento(x) + '">' + esc(ESTADOS[x.estado]) + "</span>" : "");
// Un estante: su título y boletos del mismo ancho (portada grande, título y lo de cada tipo). Las flechas salen solo si no cabe todo.
const estante = (k, titulo, sub, lista, cuerpo) => '<div class="pf-est" data-est="' + k + '"><div class="pf-est-cab"><div><span class="fx-marcas cat" aria-hidden="true"></span><h2 id="pf-' + k + '-t">' + esc(titulo) + "</h2>" + (sub ? "<p>" + esc(sub) + "</p>" : "") + "</div>" +
    '<span class="pf-flechas" hidden><button type="button" data-ir="-1" aria-label="Anteriores">' + ico("atras", 20) + '</button><button type="button" data-ir="1" aria-label="Siguientes">' + ico("flecha", 20) + "</button></span></div>" +
  '<div class="pf-estante" role="list" aria-labelledby="pf-' + k + '-t">' + lista.map((x) => '<article class="pf-lomo" role="listitem">' + portada(x) + '<div class="pf-lomo-t"><h3><a href="' + esc(urlVitrina(x)) + '">' + esc(x.titulo || "Sin título") + "</a></h3>" + cuerpo(x) + "</div></article>").join("") + "</div></div>";
function activarEstantes(raiz) {
  raiz.querySelectorAll("[data-est]").forEach((el) => {
    const r = el.querySelector(".pf-estante"), f = el.querySelector(".pf-flechas"), [atras, adelante] = f.querySelectorAll("button");
    const ver = () => { const sobra = r.scrollWidth - r.clientWidth > 4; f.hidden = !sobra; atras.disabled = r.scrollLeft < 4; adelante.disabled = r.scrollLeft > r.scrollWidth - r.clientWidth - 4; };
    f.querySelectorAll("[data-ir]").forEach((b) => b.onclick = () => r.scrollBy({ left: +b.dataset.ir * Math.max(r.clientWidth * 0.8, 300), behavior: "smooth" }));
    r.addEventListener("scroll", ver, { passive: true }); addEventListener("resize", ver); ver();
  });
}
// La cabecera del perfil (también la usa la vista previa de Mi cuenta).
export function cabeceraHTML(p, { previa = false } = {}) {
  const nombre = p.nombre || "@" + p.usuario, img = okUrl(p.imagen);
  return '<section class="pf-cab"><div class="pf-ava' + (img ? " con" : "") + '">' + (img ? '<img src="' + esc(img) + '" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.remove(\'con\');this.remove()">' : "") + "<span>" + esc(nombre.replace(/^@/, "").slice(0, 1).toUpperCase()) + "</span></div>" +
    '<div class="pf-quien">' + (previa ? '<h2 class="pf-h">' : "<h1>") + esc(nombre) + (previa ? "</h2>" : "</h1>") +
    '<p class="pf-u">' + (p.nombre ? "<b>@" + esc(p.usuario) + "</b>" : "") + (p.equipo ? "<span>equipo</span>" : "") + "</p>" +
    (p.bio ? '<p class="pf-bio">' + esc(p.bio) + "</p>" : "") +
    ((p.enlaces || []).length ? '<p class="pf-enl">' + p.enlaces.filter((l) => okUrl(l.url)).map((l) => '<a href="' + esc(l.url) + '" rel="noopener nofollow ugc" target="_blank"' + (previa ? ' tabindex="-1"' : "") + ">" + ico("flecha", 16) + "<span>" + esc(l.t || corto(l.url)) + "</span></a>").join("") + "</p>" : "") + "</div></section>";
}
export async function paginaPerfil(raiz, usuario) {
  estilos();
  try { ACENTO_TIPO = (await import("./vitrina.js")).ACENTO_TIPO; } catch (e) {}
  if (!(await usuariosActivos())) { nada(raiz, "No hay nada que mostrar aquí", "Si buscabas una vitrina, revisa que el enlace esté completo."); return; }
  const { data, error } = await sb.rpc("ver_perfil", { usuario });
  if (error) { nada(raiz, "No pudimos cargar esta página", "Puede ser la conexión. Intenta de nuevo en un momento."); return; }
  if (data && data.estado === "mueve" && data.usuario) { location.replace(u(data.usuario) + location.hash); return; }
  // Un perfil apagado, oculto o de una cuenta suspendida se ve igual que un @usuario que no existe: no dice nada de nadie.
  if (!data || data.estado !== "perfil") { nada(raiz, "No hay nada que mostrar aquí", "Si buscabas una vitrina, revisa que el enlace esté completo."); return; }
  const p = data, V = (p.vitrinas || []).map((x) => ({ ...x, usuario: x.usuario || p.usuario })), nombre = p.nombre || "@" + p.usuario;
  if (location.pathname !== "/" + p.usuario) history.replaceState(null, "", "/" + p.usuario + location.search + location.hash);
  // El color de la página lo pone su vitrina más nueva (sin tocar el «último proyecto» de quien mira).
  document.documentElement.style.setProperty("--cat", "var(--t-" + (V[0] && /^[a-z]+$/.test(V[0].tipo || "") ? V[0].tipo : "otro") + ")");
  document.title = nombre + (p.nombre ? " (@" + p.usuario + ")" : "") + " · Forja";
  const desc = p.bio || (p.equipo ? "Equipo creativo en Forja." : "Creador en Forja.");
  const meta = (sel, v) => { const m = document.querySelector(sel); if (m) m.content = v; };
  meta('meta[name="description"]', desc); meta('meta[property="og:title"]', nombre + " · Forja"); meta('meta[property="og:description"]', desc);
  const { data: ses } = await sb.auth.getSession();
  const prueba = await modoPrueba();
  // «En lo que he colaborado» (desde la versión 2026-12-09-2): vitrinas de proyectos ajenos o de un equipo, con su aporte. Nunca en el perfil de un equipo.
  const C = p.equipo ? [] : (p.colaboraciones || []);
  raiz.innerHTML = '<div class="pf"><header><nav data-forja-nav></nav></header><main>' + (prueba ? franjaPrueba("Este perfil") : "") + cabeceraHTML(p) +
    '<section class="pf-vit">' +
      (V.length ? estante("vit", "Vitrinas", "", V, (x) => '<p class="pf-lema">' + esc(x.lema || "") + '</p><span class="pf-meta">' + etiqueta(x.tipo, TIPOS[x.tipo] || "Proyecto") + estado(x) + "</span>")
        : C.length ? "" : '<div><span class="fx-marcas cat" aria-hidden="true"></span><h2 class="pf-h2">Vitrinas</h2><div class="fx-empty">' + esc(nombre) + " todavía no publica vitrinas.</div></div>") +
      (C.length ? estante("colab", "En lo que he colaborado", "Proyectos de otras personas o de un equipo en que participa " + nombre + ".", C,
        (x) => (x.de ? '<span class="pf-de">de <span data-perfil="' + esc(x.de) + '">@' + esc(x.de) + "</span></span>" : "") + '<p class="pf-aporte">' + esc(x.aporte) + '</p><span class="pf-meta">' + etiqueta(x.tipo, TIPOS[x.tipo] || "Proyecto") + "</span>") : "") +
    "</section>" +
    (ses.session ? "" : '<section class="fx-cierre">' + fAvance(3, 160) + '<div><h2>¿Tú también estás creando algo?</h2><p>En Forja ordenas tu proyecto desde la primera chispa hasta su vitrina. Es gratis y solo pide tu correo.</p><a class="fx-btn" href="' + u("entrar/") + '">Crear mi cuenta</a></div></section>') +
    '<footer class="pf-pie"><span>Perfil de @' + esc(p.usuario) + ' en <a href="' + RAIZ + '">Forja</a> · <a href="' + u("normas/#nombres") + '">Normas</a></span><button type="button" class="fx-link" id="pf-reportar">Reportar este perfil</button></footer></main></div>';
  nav(null);
  activarEstantes(raiz);
  if (C.length) enlazarPerfiles(raiz);
  document.getElementById("pf-reportar").onclick = () => reportar(p.usuario);
  if (location.hash === "#reportar") reportar(p.usuario);
}

// Reportar: con cuenta, mismas reglas que vitrinas y precios (privado.puede_reportar). Lo revisa siempre una persona.
async function reportar(usuario) {
  const { data } = await sb.auth.getSession();
  let dl = document.getElementById("pf-rep"); if (dl) dl.remove();
  dl = document.createElement("dialog"); dl.id = "pf-rep"; dl.className = "fx-acepta"; dl.setAttribute("aria-labelledby", "pf-rep-t");
  const cab = '<h2 id="pf-rep-t">Reportar este perfil</h2>';
  dl.innerHTML = !data.session
    ? '<div class="fx-acepta-c">' + cab + "<p>Para reportar necesitas una cuenta de Forja con al menos un día de antigüedad. Así evitamos que programas automáticos envíen reportes falsos.</p><p>Crear una cuenta es gratis y solo pide tu correo.</p>" +
      '<div class="fx-acepta-pie"><button type="button" class="fx-link" data-no>Cancelar</button><a class="fx-primary" style="text-decoration:none;display:inline-flex;align-items:center" href="' + u("entrar/?siguiente=" + encodeURIComponent(usuario + "#reportar")) + '">Entrar o crear cuenta</a></div></div>'
    : '<form class="fx-acepta-c" id="pf-rep-f">' + cab + "<p>Una persona del equipo lo va a revisar. Nada se oculta solo, y quien tiene el perfil no sabrá quién lo reportó. Guardamos una copia del perfil tal como está ahora.</p>" +
      '<fieldset class="pf-ops"><legend>¿Qué pasa?</legend>' + MOTIVOS.map(([k, n, x]) => '<label class="pf-op"><input type="radio" name="m" value="' + k + '" required><span><b>' + n + "</b><small>" + x + "</small></span></label>").join("") + "</fieldset>" +
      '<label class="pf-det"><span>Cuéntanos qué viste (opcional, ayuda mucho)</span><textarea id="pf-rep-d" maxlength="1000" rows="3"></textarea></label>' +
      '<p>Reportar de mala fe tiene consecuencias. Lee las <a href="' + u("normas/#reportar") + '" target="_blank" rel="noopener">Normas</a>.</p><p class="pf-err" id="pf-rep-msg" role="alert"></p>' +
      '<div class="fx-acepta-pie"><button type="button" class="fx-link" data-no>Cancelar</button><button type="submit" class="fx-primary">Enviar reporte</button></div></form>';
  document.body.appendChild(dl); dl.showModal();
  dl.querySelectorAll("[data-no]").forEach((b) => b.onclick = () => dl.close());
  if (location.hash === "#reportar") history.replaceState(null, "", location.pathname + location.search);
  const f = document.getElementById("pf-rep-f"); if (!f) return;
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    const m = f.querySelector("input[name=m]:checked"); if (!m) return;
    const b = f.querySelector('[type="submit"]'); b.disabled = true;
    const { error } = await sb.rpc("reportar_perfil", { usuario, motivo: m.value, detalle: document.getElementById("pf-rep-d").value });
    if (error) {
      const k = /FORJA_REPORTE_(PROPIO|REPETIDO)/.exec(error.message || "");
      document.getElementById("pf-rep-msg").textContent = k ? (k[1] === "PROPIO" ? "Es tu perfil (o el de tu equipo): no lo puedes reportar." : "Ya reportaste este perfil. Una persona lo va a revisar.") : limite(error) || "No se pudo enviar el reporte. Intenta de nuevo.";
      b.disabled = false; return;
    }
    dl.innerHTML = '<div class="fx-acepta-c"><h2>Gracias por avisar</h2><p>Recibimos tu reporte. Una persona lo va a revisar y te contaremos el resultado en <a href="' + u("cuenta/") + '">Mi cuenta</a>.</p><div class="fx-acepta-pie"><span></span><button type="button" class="fx-primary" data-no>Listo</button></div></div>';
    dl.querySelector("[data-no]").onclick = () => dl.close();
  };
}

// Explorar y la vitrina: cada `[data-perfil="usuario"]` pasa a ser un enlace al perfil si está a la vista.
export async function enlazarPerfiles(cont) {
  const els = [...cont.querySelectorAll("[data-perfil]")].filter((x) => !x.dataset.listo);
  if (!els.length || !(await usuariosActivos())) return;
  const us = [...new Set(els.map((x) => x.dataset.perfil))];
  const { data } = await sb.rpc("perfiles_encendidos", { usuarios: us });
  const si = new Set(data || []);
  els.forEach((x) => {
    x.dataset.listo = "1";
    if (!si.has(x.dataset.perfil)) return;
    const a = document.createElement("a"); a.href = u(x.dataset.perfil); a.className = x.className; a.innerHTML = x.innerHTML; a.title = "Ver el perfil de @" + x.dataset.perfil;
    x.replaceWith(a);
  });
}

/* ---------- Mi cuenta → Perfil ---------- */
const CSS_EDITOR = `/* Layout: Mi cuenta → Perfil — interruptor con su timbre, campos a la izquierda y la vista previa en vivo a la derecha (debajo en el celular) */
.pfe{display:flex;flex-direction:column;gap:14px}
.pfe-int{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:var(--mesa);padding:12px 14px}
.pfe-int label{display:flex;align-items:center;gap:12px;cursor:pointer;min-height:44px;font-weight:700}
.pfe-int input{appearance:none;-webkit-appearance:none;width:52px;height:30px;border-radius:var(--r-m);background:var(--line);position:relative;cursor:pointer;margin:0;flex:none;transition:background .15s}
.pfe-int input::after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:var(--card);box-shadow:0 1px 3px var(--sombra);transition:transform .15s}
.pfe-int input:checked{background:var(--btn)}
.pfe-int input:checked::after{transform:translateX(22px)}
.pfe-int input:disabled{opacity:.5;cursor:default}
.pfe-int small{display:block;font-weight:400;color:var(--muted);font-size:13px}
.pfe-cuerpo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;align-items:start}
.pfe-campos{display:flex;flex-direction:column;gap:12px}
.pfe-campos label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted)}
.pfe-campos input,.pfe-campos textarea{font:inherit;font-size:17px;color:var(--fg);background:var(--field);border:1px solid var(--line);border-radius:var(--r-s);padding:9px 11px;min-height:44px;min-width:0}
.pfe-campos textarea{min-height:110px;resize:vertical;line-height:1.5}
.pfe-cuenta{display:flex;justify-content:space-between;gap:8px}
.pfe-cuenta span:last-child{font-family:var(--f-num);font-size:12px}
.pfe-cuenta .mal{color:var(--bad)}
.pfe-enl{display:flex;flex-direction:column;gap:8px}
.pfe-enl-f{display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:6px;padding-bottom:8px;border-bottom:1px solid var(--line)}
.pfe-enl-f input:first-child{grid-column:1/-1}
.pfe-enl-f button{width:44px;height:44px;display:grid;place-items:center;border:1px solid var(--line);border-radius:var(--r-m);background:var(--card);color:var(--muted);cursor:pointer}
.pfe-enl-f button .fx-i{width:18px;height:18px}
.pfe-add{align-self:flex-start;font:inherit;font-size:15px;min-height:44px;border:1px solid var(--line);border-radius:var(--r-m);background:var(--card);color:var(--fg);padding:0 14px;cursor:pointer}
.pfe-nota{margin:0;font-size:13px;color:var(--muted)}
.pfe-err{margin:0;font-size:13px;color:var(--bad);font-weight:700}
.pfe-err:empty{display:none}
.pfe-prev{position:sticky;top:12px;background:var(--bg);padding:6px 16px 10px;box-shadow:0 0 0 1px var(--line)}
.pfe-prev>small{display:block;font-size:12px;color:var(--muted);padding-top:8px}
.pfe-prev .pf-cab{grid-template-columns:minmax(0,1fr);padding:12px 0 8px;gap:12px}
.pfe-prev .pf-ava{width:72px;height:72px}
.pfe-prev .pf-ava span{font-size:26px}
.pfe-prev .pf-h{font-family:var(--f-display);font-weight:800;font-size:26px;line-height:1.05;margin:0;overflow-wrap:anywhere}
.pfe-prev .pf-bio{font-size:15px}
.pfe-prev .pf-enl a{min-height:36px;font-size:13px}
.pfe-acc{display:flex;gap:10px;flex-wrap:wrap;align-items:center;border-top:1px solid var(--line);padding-top:12px}
.pfe-acc a{font-size:15px}
.pfe-borrar{margin-left:auto;font:inherit;font-size:15px;min-height:44px;border:1px solid var(--line);border-radius:var(--r-m);background:transparent;color:var(--bad);padding:0 14px;cursor:pointer}
@media (max-width:760px){.pfe-cuerpo{grid-template-columns:minmax(0,1fr)}.pfe-prev{position:static}}
`;
// e = fila de mis_espacios; fila = su fila de public.perfiles (o null). alCambiar() se llama al guardar o borrar.
export function bloquePerfil(cont, e, fila, { alCambiar = () => {} } = {}) {
  estilos();
  if (!document.getElementById("pfe-css")) document.head.insertAdjacentHTML("beforeend", '<style id="pfe-css">' + CSS_EDITOR + "</style>");
  const equipo = e.tipo === "equipo";
  if (e.rol !== "dueno") { cont.innerHTML = '<p class="pfe-nota">El perfil del equipo lo editan quienes lo administran.' + (e.usuario ? ' Está en <a href="' + esc(u(e.usuario)) + '" target="_blank" rel="noopener">' + SITIO + "/" + esc(e.usuario) + "</a>, si lo encendieron." : "") + "</p>"; return; }
  if (!e.usuario) { cont.innerHTML = '<p class="pfe-nota">' + (equipo ? "Cuando el equipo elija su @usuario, podrá tener su perfil público." : "Cuando elijas tu @usuario, podrás tener un perfil público en " + SITIO + "/tu-usuario.") + "</p>"; return; }
  const F = { encendido: !!(fila && fila.encendido), nombre: fila ? fila.nombre || "" : equipo ? e.nombre || "" : "", bio: (fila && fila.bio) || "", imagen: (fila && fila.imagen) || "", enlaces: ((fila && fila.enlaces) || []).map((l) => ({ t: l.t || "", url: l.url || "" })) };
  const oculto = !!(fila && fila.oculto), pedido = fila && fila.pedido;
  const id = "pfe-" + e.id.slice(0, 6);
  cont.innerHTML = '<div class="pfe" id="' + id + '">' +
    (oculto ? '<div class="fx-aviso fx-aviso-suspendida" role="status"><div><b>Moderación ocultó este perfil</b><span>' + esc(((fila.ocultado || {}).mensaje) || "") + '</span><small>Tus vitrinas siguen igual. Puedes cambiar el perfil y apelar desde <a href="#escribenos">Escríbenos</a>.</small></div></div>' : "") +
    (pedido && !oculto ? '<div class="fx-aviso fx-aviso-suspendida" role="status"><div><b>Te pedimos un cambio</b><span>' + esc(pedido.mensaje || "") + "</span><small>Cámbialo y guarda.</small></div></div>" : "") +
    '<div class="pfe-int"><label><input type="checkbox" role="switch" data-k="encendido"' + (F.encendido ? " checked" : "") + '><span>Mostrar ' + (equipo ? "el perfil del equipo" : "mi perfil") + "<small>" + SITIO + "/" + esc(e.usuario) + "</small></span></label>" +
      '<span class="fx-estado ' + (F.encendido && !oculto ? "e-listo" : "e-pausa") + '" data-timbre>' + (oculto ? "Oculto" : F.encendido ? "Encendido" : "Apagado") + "</span></div>" +
    '<div class="pfe-cuerpo"><div class="pfe-campos">' +
      '<label>Nombre visible <span class="pfe-cuenta"><span>' + (equipo ? "El nombre del equipo, si quieres otro." : "Opcional. Puede ser uno artístico.") + '</span><span data-n="nombre"></span></span><input data-k="nombre" maxlength="' + MAX.nombre + '" value="' + esc(F.nombre) + '" placeholder="@' + esc(e.usuario) + '" autocomplete="off"></label>' +
      (equipo ? "" : '<p class="pfe-nota">Si lo dejas vacío, se muestra tu @usuario. Forja nunca pide tu nombre real; si tienes menos de 18 años, te recomendamos no usarlo.</p>') +
      '<label>Bio corta <span class="pfe-cuenta"><span>Qué haces y qué te gusta crear.</span><span data-n="bio"></span></span><textarea data-k="bio" maxlength="' + MAX.bio + '">' + esc(F.bio) + "</textarea></label>" +
      '<label>Imagen por enlace <span>Opcional: un enlace directo, como tu logo o un dibujo tuyo.</span><input data-k="imagen" inputmode="url" value="' + esc(F.imagen) + '" placeholder="https://i.ibb.co/…" autocomplete="off"></label><span class="fx-imgprueba" data-img></span>' + ayudaImagenes() +
      '<div class="pfe-enl"><span class="pfe-nota">Enlaces: tus redes, tu sitio o tu tienda (hasta ' + MAX.enlaces + ').</span><div data-enlaces></div><button type="button" class="pfe-add" data-add>Agregar un enlace</button></div>' +
      '<p class="pfe-nota">Cualquiera puede ver tu perfil, tenga o no cuenta. No pongas tu correo, tu edad, tu domicilio ni tu teléfono. Lo que muestres sigue las <a href="' + u("normas/#nombres") + '" target="_blank" rel="noopener">Normas</a>, igual que una vitrina.</p>' +
      '<p class="pfe-err" role="alert" data-err></p></div>' +
      '<div class="pfe-prev" aria-label="Vista previa"><small>Así se ve</small><div data-prev></div></div></div>' +
    '<div class="pfe-acc"><button type="button" class="fx-primary" data-guardar>Guardar</button>' + (fila && fila.encendido && !oculto ? '<a href="' + esc(u(e.usuario)) + '" target="_blank" rel="noopener">Ver ' + (equipo ? "el perfil" : "mi perfil") + "</a>" : "") +
      (fila ? '<button type="button" class="pfe-borrar" data-borrar>Borrar el perfil</button>' : "") + "</div></div>";
  const R = cont.querySelector("#" + id), q = (s) => R.querySelector(s), err = q("[data-err]");
  const filas = () => {
    q("[data-enlaces]").innerHTML = F.enlaces.map((l, i) => '<div class="pfe-enl-f"><input data-et="' + i + '" maxlength="' + MAX.etiqueta + '" value="' + esc(l.t) + '" placeholder="Cómo se lee (opcional): Mi tienda" aria-label="Nombre del enlace ' + (i + 1) + '">' +
      '<input data-url="' + i + '" inputmode="url" value="' + esc(l.url) + '" placeholder="https://…" aria-label="Dirección del enlace ' + (i + 1) + '"><button type="button" data-quitar="' + i + '" aria-label="Quitar este enlace"><span class="fx-i" style="--i:var(--i-cerrar)" aria-hidden="true"></span></button></div>').join("");
    q("[data-add]").hidden = F.enlaces.length >= MAX.enlaces;
    R.querySelectorAll("[data-et]").forEach((x) => x.oninput = () => { F.enlaces[+x.dataset.et].t = x.value; prev(); });
    R.querySelectorAll("[data-url]").forEach((x) => x.oninput = () => { F.enlaces[+x.dataset.url].url = x.value.trim(); prev(); });
    R.querySelectorAll("[data-quitar]").forEach((x) => x.onclick = () => { F.enlaces.splice(+x.dataset.quitar, 1); filas(); prev(); });
  };
  // Lo que se ve, y lo que hay que corregir antes de guardar (la base revisa lo mismo).
  const revisar = () => {
    const p = problemaLocal(F.nombre, "nombre") || problemaLocal(F.bio) || problemaLocal(F.imagen, "url") || F.enlaces.map((l) => problemaLocal(l.url, "url") || problemaLocal(l.t)).find(Boolean);
    if (p) return MENSAJE[p];
    if (F.imagen.trim() && !okUrl(F.imagen.trim())) return MENSAJE.imagen;
    if (F.enlaces.some((l) => l.url && !okUrl(l.url))) return MENSAJE.enlace;
    return "";
  };
  const prev = () => {
    ["nombre", "bio"].forEach((k) => { const n = F[k].length, el = q('[data-n="' + k + '"]'); el.textContent = n + " / " + MAX[k]; el.className = n > MAX[k] * 0.9 ? "mal" : ""; });
    q("[data-prev]").innerHTML = cabeceraHTML({ usuario: e.usuario, equipo, nombre: F.nombre.trim(), bio: F.bio.trim(), imagen: F.imagen.trim(), enlaces: F.enlaces.filter((l) => okUrl(l.url)) }, { previa: true });
    err.textContent = revisar();
  };
  R.querySelectorAll("[data-k]").forEach((x) => x.addEventListener(x.type === "checkbox" ? "change" : "input", () => {
    const k = x.dataset.k; F[k] = x.type === "checkbox" ? x.checked : x.value;
    if (k === "imagen") probarImagen(x.value, q("[data-img]"));
    if (k === "encendido") { const t = q("[data-timbre]"); t.className = "fx-estado " + (F.encendido && !oculto ? "e-listo" : "e-pausa"); t.textContent = oculto ? "Oculto" : F.encendido ? "Encendido" : "Apagado"; timbrar(t); }
    prev();
  }));
  q("[data-add]").onclick = () => { if (F.enlaces.length >= MAX.enlaces) return; F.enlaces.push({ t: "", url: "" }); filas(); R.querySelector('[data-url="' + (F.enlaces.length - 1) + '"]').focus(); };
  q("[data-guardar]").onclick = async () => {
    const m = revisar(); if (m) { err.textContent = m; return; }
    const b = q("[data-guardar]"); b.disabled = true;
    const { error } = await sb.rpc("guardar_perfil", { e: e.id, datos: { encendido: F.encendido, nombre: F.nombre.trim(), bio: F.bio.trim(), imagen: F.imagen.trim(), enlaces: F.enlaces.filter((l) => l.url) } });
    b.disabled = false;
    if (error) { err.textContent = ERROR(error) || limite(error) || "No se pudo guardar. Intenta de nuevo."; return; }
    toast(F.encendido ? (oculto ? "Guardado. El perfil sigue oculto por moderación." : "Listo: tu perfil está en " + SITIO + "/" + e.usuario) : "Guardado. El perfil está apagado: nadie lo ve.");
    alCambiar();
  };
  const bb = q("[data-borrar]");
  if (bb) bb.onclick = async () => {
    if (bb.dataset.ok !== "1") { bb.dataset.ok = "1"; bb.textContent = "Toca otra vez para borrarlo"; return; }
    bb.disabled = true;
    const { error } = await sb.rpc("borrar_perfil", { e: e.id });
    if (error) { toast(ERROR(error) || "No se pudo borrar."); bb.disabled = false; return; }
    toast("Borramos el perfil. Tu @usuario y tus vitrinas siguen igual."); alCambiar();
  };
  filas(); prev();
  if (F.imagen) probarImagen(F.imagen, q("[data-img]"));
}
