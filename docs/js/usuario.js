// Forja · @usuario (Términos §6, Normas §3 y Privacidad §2 y §6 desde la versión 2026-12-09).
// Cada espacio (personal o de equipo) tiene un @usuario único que forma sus direcciones públicas:
// forja.digitalmonster.cl/<usuario> (perfil) y forja.digitalmonster.cl/<usuario>/<proyecto> (vitrina).
// La base decide todo (privado.usuario_problema, elegir_usuario, cambiar_usuario); aquí solo se ayuda a elegir.
// Nada de esto se muestra hasta que usuariosActivos() de forja.js diga que rige la versión 2026-12-09.
import { sb, $, esc, toast, u, debounce, fechaDia, espacios, refrescarEspacios, ico } from "./forja.js";

// Repetidas en privado.usuario_problema y privado.nombre_roto: cambiar ambos juntos.
// (Las groserías y ofensas van solo en la base, en privado.usuarios_ofensas.)
export const CARPETAS = ["admin", "biblia", "boletin", "cookies", "correo", "cotizaciones", "cotizador", "css", "cuenta", "data", "documentos", "entrar", "equipo", "eventos",
  "explorar", "guia", "img", "invitacion", "js", "legal", "normas", "oportunidades", "pagos", "planes", "privacidad", "proyecto", "proyectos", "prueba", "semillero", "terminos",
  "vitrina", "vitrinas", "perfil", "perfiles", "usuario", "usuarios", "ajustes", "configuracion", "ayuda", "api", "app", "buscar", "login", "logout", "registro", "registrarse",
  "salir", "inicio", "index", "editar", "nuevo", "crear", "assets", "static", "www", "mail", "blog", "tienda", "comunidad", "precios", "reportes", "avisos", "seguir", "mensajes",
  "contacto", "manifest", "icon", "sw", "sitemap", "robots", "favicon", "cname", "404", "moderacion"];
export const SUPLANTA = ["forja", "digitalmonster", "moderacion", "moderador", "moderadora", "moderadores", "mod", "mods", "soporte", "admin", "administrador",
  "administradora", "administracion", "staff", "sistema", "root", "oficial", "forjaoficial", "oficialforja", "equipoforja", "forjaequipo", "forjateam", "teamforja",
  "soporteforja", "forjasoporte", "ayudaforja", "forjaayuda", "forjastaff", "staffforja", "forjamod", "modforja"];
export const SUPLANTA_DENTRO = ["digitalmonster", "admin", "moderaci", "moderador", "soporte", "forjaofi", "oficialforja", "forjastaff", "equipoforja", "forjaequipo", "forjateam", "teamforja"];
// Palabras que rompen la dirección de una vitrina (la parte final): el único filtro de los nombres de proyecto.
export const ROTAS = ["editar", "perfil", "ajustes", "seguidores", "siguiendo", "vitrinas", "proyectos", "reportar", "index", "inicio", "404"];
export const SITIO = "forja.digitalmonster.cl";

export const MENSAJE = {
  formato: "Usa de 3 a 24 letras minúsculas, números o guiones, sin tildes ni espacios (sin empezar ni terminar con guion).",
  carpeta: "Forja usa esa palabra para sus propias páginas.",
  suplanta: "Ese nombre se podría confundir con Forja, Digital Monster o su equipo.",
  reservado: "Ese nombre está reservado.",
  ofensa: "Ese nombre no sigue las Normas de la comunidad.",
  ocupado: "Alguien ya lo tiene.",
  bloqueado: "Ese nombre no está disponible por ahora.",
  apagado: "El @usuario llega cuando rijan los documentos nuevos.",
  espera: "Solo se puede cambiar una vez cada seis meses.",
  fijo: "Solo la moderación puede cambiar este @usuario.",
  igual: "Ese ya es tu @usuario.",
};
const ERROR = (e) => { const m = /FORJA_USUARIO_([A-Z]+)/.exec((e && e.message) || ""); return m ? MENSAJE[m[1].toLowerCase()] || null : null; };
export const NOMBRE = { formato: MENSAJE.formato, roto: "Esa palabra rompe la dirección de la vitrina: elige otra.", ocupado: "Ya tienes otra vitrina con esa dirección." };

// "Ana Pérez_2" → "ana-perez-2": lo que se escribe se acerca solo a una dirección válida.
export const normalizar = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[\s_.]+/g, "-").replace(/[^a-z0-9-]/g, "").replace(/-{2,}/g, "-").replace(/^-+/, "").slice(0, 24);
const clave = (s) => s.replace(/-/g, "");
// Lo que se puede saber sin preguntar a la base (la base revisa todo de nuevo).
export function problemaLocal(v, { sugerido = null } = {}) {
  if (!/^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$/.test(v) || v.includes("--")) return "formato";
  if (sugerido && clave(v) === clave(sugerido)) return null;
  const k = clave(v);
  if (CARPETAS.includes(k)) return "carpeta";
  if (SUPLANTA.includes(k) || SUPLANTA_DENTRO.some((d) => k.includes(d))) return "suplanta";
  return null;
}
export const nombreProblema = (v) => (!/^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/.test(v) ? "formato" : ROTAS.includes(v) ? "roto" : null);

// Días que faltan hasta una fecha (redondeado hacia arriba; 0 si ya pasó).
export const diasHasta = (iso) => Math.max(0, Math.ceil((new Date(iso) - Date.now()) / 864e5));
// Próximo cambio posible: seis meses después del último (null si nunca lo cambió).
export function proximoCambio(e) {
  if (!e || !e.usuario_cambio) return null;
  const d = new Date(e.usuario_cambio); d.setMonth(d.getMonth() + 6);
  return d > new Date() ? d : null;
}

// Franja «actualiza tus QR y enlaces» mientras el @usuario anterior sigue llevando al nuevo (30 días).
// Va en Mi cuenta, en Proyectos y en el editor de cada vitrina publicada.
export function franjaUsuario(e, { enCuenta = false } = {}) {
  const a = e && e.usuario_anterior;
  if (!a || !e.usuario) return "";
  const n = diasHasta(a.hasta);
  if (!n) return "";
  return '<div class="fx-franja-u" role="status"><span><b>Actualiza tus QR y enlaces.</b> Los enlaces con <b>@' + esc(a.usuario) + "</b> llevan a <b>@" + esc(e.usuario) + "</b> hasta el " + esc(fechaDia(String(a.hasta).slice(0, 10))) + "; después ese nombre queda libre y dejan de funcionar.</span>" +
    '<span class="fx-plazo" title="Quedan ' + n + (n === 1 ? " día" : " días") + '"><i style="--p:' + Math.min(100, Math.round((n / 30) * 100)) + '%"></i>' + n + (n === 1 ? " día" : " días") + "</span>" +
    (enCuenta ? "" : '<a href="' + u("cuenta/#usuario") + '">Mi cuenta</a>') + "</div>";
}

// Campo para elegir o cambiar el @usuario: «@» delante, la dirección en vivo debajo y si está libre (la base lo confirma).
// al(ok, valor) se llama cada vez que cambia el resultado.
export function campoUsuario(cont, { espacio, valor = "", sugerido = null, al = () => {} }) {
  const id = "fx-u-" + Math.random().toString(36).slice(2, 7);
  cont.innerHTML = '<label class="fx-u" for="' + id + '"><span class="fx-u-t">@usuario</span><span class="fx-u-campo"><span aria-hidden="true">@</span><input id="' + id + '" value="' + esc(valor) +
    '" maxlength="24" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-describedby="' + id + '-m"></span></label>' +
    '<p class="fx-u-dir" aria-hidden="true">' + SITIO + "/<b></b></p><p class=\"fx-u-msg\" id=\"" + id + '-m" role="status"></p>';
  const inp = cont.querySelector("input"), msg = cont.querySelector(".fx-u-msg"), dir = cont.querySelector(".fx-u-dir b");
  let ultimo = null;
  const pintar = (estado, texto) => { msg.className = "fx-u-msg" + (estado ? " " + estado : ""); msg.innerHTML = (estado === "ok" ? ico("listo", 16) : estado === "mal" ? ico("alerta", 16) : "") + "<span>" + esc(texto) + "</span>"; };
  const preguntar = debounce(async (v) => {
    const { data, error } = await sb.rpc("usuario_disponible", { nuevo: v, e: espacio });
    if (inp.value !== v) return;
    if (error || !data) { pintar("mal", "No pudimos revisarlo. Revisa tu conexión."); al(false, v); return; }
    if (data.ok) { pintar("ok", "Está libre."); al(true, v); } else { pintar("mal", MENSAJE[data.motivo] || "Ese nombre no está disponible."); al(false, v); }
  }, 350);
  const revisar = () => {
    const v = normalizar(inp.value);
    if (v !== inp.value) inp.value = v;
    dir.textContent = v || "tu-usuario";
    if (v === ultimo) return; ultimo = v;
    al(false, v);
    if (!v) { pintar("", "Letras, números y guiones. Puede ser un nombre artístico."); return; }
    const p = problemaLocal(v, { sugerido });
    if (p) { pintar("mal", MENSAJE[p]); return; }
    pintar("", "Revisando…"); preguntar(v);
  };
  inp.addEventListener("input", revisar);
  revisar();
  return inp;
}

// Al entrar: cada espacio que administras y aún no tiene @usuario te pide elegirlo (el personal primero).
// «Ahora no» lo deja para la próxima vez que abras Forja en este navegador.
export async function pedirUsuario() {
  let lista = [];
  try { lista = await espacios(); } catch (e) { return; }
  const faltan = lista.filter((e) => !e.usuario && e.rol === "dueno" && !sessionStorage.getItem("forja-usuario-luego-" + e.id));
  for (const e of faltan) { if (!(await dialogo(e))) break; }
}
function dialogo(e) {
  return new Promise((listo) => {
    const equipo = e.tipo === "equipo", fijo = !!e.usuario_fijo;
    const dl = document.createElement("dialog"); dl.className = "fx-acepta fx-usuario"; dl.setAttribute("aria-labelledby", "fx-usuario-t");
    dl.innerHTML = '<form method="dialog" class="fx-acepta-c"><h2 id="fx-usuario-t">' + (equipo ? "Elige el @usuario de «" + esc(e.nombre) + "»" : "Elige tu @usuario") + "</h2>" +
      "<p>" + (equipo ? "Los proyectos del equipo se publican con este nombre: " : "Es tu nombre en Forja y forma la dirección de tus vitrinas: ") + '<span class="fx-u-ej">' + SITIO + "/<b>" + (equipo ? "equipo" : "tu-usuario") + "</b>/proyecto</span>. Va por orden de llegada.</p>" +
      '<div id="fx-usuario-c"></div>' +
      '<p class="fx-u-nota">' + (fijo ? "Después solo la moderación lo puede cambiar: elígelo con calma." : "No hace falta tu nombre real: puede ser uno artístico. Si tienes menos de 18 años, te recomendamos no usar tu nombre real. Lo podrás cambiar una vez cada seis meses.") +
      ' <a href="' + u("normas/#nombres") + '" target="_blank" rel="noopener">Qué nombres no se pueden usar</a>.</p>' +
      '<div class="fx-acepta-pie"><button type="button" class="fx-link" id="fx-usuario-no">Ahora no</button><button type="button" class="fx-primary" id="fx-usuario-si" disabled>Elegir</button></div></form>';
    document.body.appendChild(dl);
    dl.addEventListener("cancel", (ev) => ev.preventDefault());
    dl.showModal();
    const si = $("fx-usuario-si"); let valor = "", seguro = false;
    const inp = campoUsuario($("fx-usuario-c"), { espacio: e.id, valor: e.usuario_sugerido || "", sugerido: e.usuario_sugerido, al: (ok, v) => { valor = v; seguro = false; si.disabled = !ok; si.textContent = ok ? "Elegir @" + v : "Elegir"; } });
    setTimeout(() => inp.focus(), 60);
    $("fx-usuario-no").onclick = () => { try { sessionStorage.setItem("forja-usuario-luego-" + e.id, "1"); } catch (er) {} dl.close(); dl.remove(); listo(true); };
    si.onclick = async () => {
      if (fijo && !seguro) { seguro = true; si.textContent = "Toca otra vez: @" + valor + " es para siempre"; return; }
      si.disabled = true;
      const { error } = await sb.rpc("elegir_usuario", { e: e.id, nuevo: valor });
      if (error) { toast(ERROR(error) || "No se pudo guardar. Intenta de nuevo."); si.disabled = false; inp.dispatchEvent(new Event("input")); return; }
      refrescarEspacios();
      dl.close(); dl.remove(); toast(equipo ? "Listo: el equipo es @" + valor + "." : "Listo: eres @" + valor + "."); listo(true);
    };
  });
}

// Mi cuenta → «Tu @usuario»: el actual, su dirección, cuándo se puede cambiar y el cambio (con confirmación).
export function bloqueUsuario(cont, e, { alCambiar = () => {} } = {}) {
  const equipo = e.tipo === "equipo", admin = e.rol === "dueno";
  const prox = proximoCambio(e);
  if (!e.usuario) {
    cont.innerHTML = admin ? '<div class="fx-u-sin"><div class="fx-u-c"></div><button type="button" class="fx-primary" disabled>Elegir</button></div>' : '<p class="fx-u-nota">El equipo aún no elige su @usuario.</p>';
    if (!admin) return;
    const b = cont.querySelector("button"); let v = "";
    campoUsuario(cont.querySelector(".fx-u-c"), { espacio: e.id, valor: e.usuario_sugerido || "", sugerido: e.usuario_sugerido, al: (ok, x) => { v = x; b.disabled = !ok; b.textContent = ok ? "Elegir @" + x : "Elegir"; } });
    b.onclick = async () => {
      if (e.usuario_fijo && b.dataset.ok !== "1") { b.dataset.ok = "1"; b.textContent = "Toca otra vez: @" + v + " es para siempre"; return; }
      b.disabled = true;
      const { error } = await sb.rpc("elegir_usuario", { e: e.id, nuevo: v });
      if (error) { toast(ERROR(error) || "No se pudo guardar."); b.disabled = false; return; }
      refrescarEspacios(); toast("Listo: @" + v); alCambiar();
    };
    return;
  }
  const nota = e.usuario_fijo
    ? (equipo ? "El @usuario de un equipo no se cambia desde aquí: solo la moderación puede hacerlo." : "Las cuentas del equipo Digital Monster no cambian su @usuario por sí mismas: solo la moderación puede hacerlo.") + ' Si hay un error de tipeo, <a href="#escribenos">escríbenos</a>.'
    : prox ? "Podrás cambiarlo desde el " + esc(fechaDia(prox.toISOString().slice(0, 10))) + ' (una vez cada seis meses). Si hay un error de tipeo, <a href="#escribenos">escríbenos</a>: si lo aprobamos, no cuenta para ese plazo.'
    : "Lo puedes cambiar una vez cada seis meses. El nombre anterior queda bloqueado 30 días: sus enlaces llevan al nuevo y nadie más puede tomarlo.";
  cont.innerHTML = '<div class="fx-u-actual"><span class="fx-u-nombre">@' + esc(e.usuario) + '</span><a class="fx-u-dir" href="' + esc(u(e.usuario)) + '" target="_blank" rel="noopener">' + SITIO + "/<b>" + esc(e.usuario) + "</b></a></div>" +
    franjaUsuario(e, { enCuenta: true }) + '<p class="fx-u-nota">' + nota + "</p>" +
    (admin && !e.usuario_fijo && !prox ? '<details class="fx-u-cambiar"><summary>Cambiar mi @usuario</summary><div class="fx-u-c"></div>' +
      '<p class="fx-u-nota">Al cambiarlo, tus vitrinas pasan a la dirección nueva. Por 30 días, los enlaces y QR con @' + esc(e.usuario) + " siguen funcionando; después dejan de hacerlo y otra persona puede tomar ese nombre. Hasta dentro de seis meses no lo podrás volver a cambiar.</p>" +
      '<div class="fx-acepta-pie"><span></span><button type="button" class="fx-primary" disabled>Cambiar</button></div></details>' : "");
  const det = cont.querySelector(".fx-u-cambiar"); if (!det) return;
  const b = det.querySelector("button"); let v = "";
  campoUsuario(det.querySelector(".fx-u-c"), { espacio: e.id, al: (ok, x) => { v = x; b.disabled = !ok; b.dataset.ok = ""; b.textContent = ok ? "Cambiar a @" + x : "Cambiar"; } });
  b.onclick = async () => {
    if (b.dataset.ok !== "1") { b.dataset.ok = "1"; b.textContent = "Toca otra vez para cambiar a @" + v; return; }
    b.disabled = true;
    const { error } = await sb.rpc("cambiar_usuario", { e: e.id, nuevo: v });
    if (error) { toast(ERROR(error) || "No se pudo cambiar."); b.disabled = false; b.dataset.ok = ""; return; }
    refrescarEspacios(); avisoCambio(e.usuario, v); alCambiar();
  };
}
// Aviso al cambiarlo: qué pasa con los enlaces y los QR que ya están impresos.
function avisoCambio(antes, ahora) {
  const dl = document.createElement("dialog"); dl.className = "fx-acepta"; dl.setAttribute("aria-labelledby", "fx-uc-t");
  dl.innerHTML = '<form method="dialog" class="fx-acepta-c"><h2 id="fx-uc-t">Ahora eres @' + esc(ahora) + "</h2>" +
    "<p>Tus vitrinas ya están en " + SITIO + "/<b>" + esc(ahora) + "</b>/proyecto. Por 30 días, los enlaces y QR con @" + esc(antes) + " llevan a los nuevos; después dejan de funcionar.</p>" +
    "<p><b>Actualiza tus QR y enlaces</b>: los de tus redes, tus tarjetas y lo que imprimiste para ferias. En el editor de cada vitrina está el enlace y el QR nuevos. Unos días antes de que termine el plazo te lo recordamos.</p>" +
    '<div class="fx-acepta-pie"><span></span><button class="fx-primary">Entendido</button></div></form>';
  document.body.appendChild(dl); dl.showModal();
  dl.addEventListener("close", () => dl.remove());
}
