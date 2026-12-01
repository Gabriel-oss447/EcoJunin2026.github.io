// datos.js → "cerebro compartido". Cada colección de localStorage replica una tabla SQL (ver sql/base_datos.sql):
//   amb_reportes  ↔ reporte_ambiental + evidencia_reporte      amb_preguntas ↔ pregunta + opcion_respuesta
// Demo: en una web real el acceso y los datos viven en el servidor/MySQL, nunca en el navegador.
// Personal municipal (demo). Cada cuenta solo ve los reportes de su jurisdicción (SQL: usuario.id_municipalidad).
const USUARIOS = [
  { usuario: "admin", clave: "junin2026", distrito: "Chilca", entidad: "Municipalidad Distrital de Chilca" },
  { usuario: "huancayo", clave: "junin2026", distrito: "Huancayo", entidad: "Municipalidad Provincial de Huancayo" },
  { usuario: "eltambo", clave: "junin2026", distrito: "El Tambo", entidad: "Municipalidad Distrital de El Tambo" }
];
const DISTRITOS = ["Chilca", "Huancayo", "El Tambo"];
const CATEGORIAS = ["Botadero informal", "Quema de residuos", "Residuos en río o cauce", "Acumulación de residuos"];
// Flujo del reporte: Registrado → En evaluación → (Observado) → En atención → Finalizado. Salida alterna: Rechazado.
const ESTADOS = ["Registrado", "En evaluación", "Observado", "En atención", "Finalizado", "Rechazado"];

const PREGUNTAS_INICIALES = [
  { id: 1, enunciado: "¿Qué porcentaje de los residuos municipales de la región Junín se dispuso de forma adecuada en 2020?", imagen: "",
    opciones: ["12,5 %", "45 %", "70 %", "95 %"], correcta: 0,
    retro: "Según el MINAM, Junín generó cerca de 271 mil toneladas de residuos municipales al año y solo el 12,5 % tuvo una disposición adecuada." },
  { id: 2, enunciado: "Los botaderos «El Edén» y «Agua de las Vírgenes» están a orillas de un río de Junín. ¿Cuál?", imagen: "",
    opciones: ["Río Mantaro", "Río Chanchamayo", "Río Perené", "Río Tulumayo"], correcta: 0,
    retro: "El OEFA denunció la inadecuada disposición de residuos en esos botaderos, ubicados a orillas del río Mantaro." },
  { id: 3, enunciado: "¿Qué ODS está relacionado con la acción contra el cambio climático?", imagen: "",
    opciones: ["ODS 1", "ODS 7", "ODS 13", "ODS 16"], correcta: 2,
    retro: "El ODS 13, «Acción por el Clima», promueve medidas urgentes contra el cambio climático y la educación ambiental." },
  { id: 4, enunciado: "¿Qué entidad es responsable de la gestión de los residuos sólidos dentro de su jurisdicción?", imagen: "",
    opciones: ["Las municipalidades", "Los colegios", "Las empresas de transporte", "Los mercados"], correcta: 0,
    retro: "Las municipalidades gestionan los residuos sólidos de su distrito o provincia; por eso los reportes llegan a ellas." },
  { id: 5, enunciado: "¿Qué significan las 3R del reciclaje?", imagen: "",
    opciones: ["Reducir, reutilizar, reciclar", "Recoger, reunir, repartir", "Reparar, renovar, regalar", "Rechazar, reemplazar, resumir"], correcta: 0,
    retro: "Reducir el consumo, reutilizar lo que se pueda y reciclar el resto disminuye la cantidad de residuos que llega a los botaderos." },
  { id: 6, enunciado: "¿Qué ocurre cuando se queman residuos a cielo abierto?", imagen: "",
    opciones: ["Se liberan gases y humo contaminantes", "Se purifica el aire", "Se genera abono", "No pasa nada"], correcta: 0,
    retro: "La quema libera humo y gases tóxicos que dañan la salud y contaminan el aire; es una de las categorías de reporte." },
  { id: 7, enunciado: "¿Para qué sirve el compostaje?", imagen: "",
    opciones: ["Convertir restos orgánicos en abono", "Derretir plásticos", "Fabricar vidrio", "Limpiar ríos"], correcta: 0,
    retro: "El compostaje transforma restos de frutas, verduras y hojas en abono natural, y reduce los residuos orgánicos." },
  { id: 8, enunciado: "¿Cuál es el principal gas de efecto invernadero emitido por las actividades humanas?", imagen: "",
    opciones: ["Dióxido de carbono (CO₂)", "Oxígeno", "Nitrógeno", "Helio"], correcta: 0,
    retro: "El CO₂, producido sobre todo al quemar combustibles, es el principal responsable del calentamiento global." },
  { id: 9, enunciado: "¿Cómo afecta un botadero informal cercano a un río?", imagen: "",
    opciones: ["Contamina el agua y daña a la fauna", "Mejora la calidad del agua", "No tiene efectos", "Aumenta los peces"], correcta: 0,
    retro: "Los residuos y sus líquidos llegan al cauce y empeoran la calidad del agua; la ANA identificó botaderos como fuente de contaminación en la cuenca del Mantaro." },
  { id: 10, enunciado: "Si ves un foco de basura en tu barrio, ¿qué es lo más útil para ayudar a resolverlo?", imagen: "",
    opciones: ["Reportarlo con foto y ubicación", "Quemarlo", "Taparlo con tierra", "Ignorarlo"], correcta: 0,
    retro: "Un reporte con foto, ubicación y descripción permite que la municipalidad lo identifique y le dé seguimiento." },
  { id: 11, enunciado: "El botadero El Porvenir (El Tambo) tendría una capacidad remanente de aproximadamente…", imagen: "",
    opciones: ["Dos meses", "Diez años", "Cincuenta años", "Un día"], correcta: 0,
    retro: "El OEFA alertó que su capacidad remanente era de unos dos meses, lo que muestra la urgencia de una mejor gestión de residuos." },
  { id: 12, enunciado: "¿Qué recomendó el OEFA desde 2011 para Huancayo?", imagen: "",
    opciones: ["Construir una planta de tratamiento de residuos", "Cerrar todos los mercados", "Prohibir el reciclaje", "Importar basura"], correcta: 0,
    retro: "El OEFA recomendó construir una planta de tratamiento de residuos, porque los botaderos no son una solución definitiva." }
];

const leer = (k, def) => { const t = localStorage.getItem(k); return t ? JSON.parse(t) : def; };
const guardar = (k, v) => localStorage.setItem(k, JSON.stringify(v));
function getPreguntas() { let p = leer("amb_preguntas", null); if (!p) { p = PREGUNTAS_INICIALES; guardar("amb_preguntas", p); } return p; }
const setPreguntas = (p) => guardar("amb_preguntas", p);
const getReportes = () => leer("amb_reportes", []).map(normalizar);
const setReportes = (r) => guardar("amb_reportes", r);
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const urlMapa = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;

// ---------- Imágenes aleatorias del aside ----------
// Pon tus fotos en assets/img/ con estos nombres. Si falta alguna, se dibuja una ilustración de reemplazo.
const IMAGENES = [
  { f: "rio-mantaro.jpg", t: "El río Mantaro necesita cuidado", e: "🏞️", c: "#cfe8e0" },
  { f: "reciclaje.jpg", t: "Reciclar reduce la basura", e: "♻️", c: "#dcefc9" },
  { f: "compostaje.jpg", t: "Los restos orgánicos son abono", e: "🌱", c: "#e8e0c4" },
  { f: "bosque.jpg", t: "Los árboles limpian el aire", e: "🌳", c: "#cde5c0" },
  { f: "agua.jpg", t: "El agua limpia es vida", e: "💧", c: "#cfe6f0" },
  { f: "limpieza.jpg", t: "Una limpieza comunitaria cambia un barrio", e: "🧤", c: "#f0e2c8" }
];
function pintarGaleria(id, n = 3) {
  const el = document.getElementById(id); if (!el) return;
  el.innerHTML = IMAGENES.slice().sort(() => Math.random() - 0.5).slice(0, n).map((i) => {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='200'><rect width='100%' height='100%' fill='${i.c}'/><text x='50%' y='62%' font-size='80' text-anchor='middle'>${i.e}</text></svg>`;
    return `<figure class="foto"><img src="assets/img/${i.f}" alt="${esc(i.t)}" data-r="data:image/svg+xml;utf8,${encodeURIComponent(svg)}"
      onerror="this.onerror=null;this.src=this.dataset.r"><figcaption>${esc(i.t)}</figcaption></figure>`;
  }).join("");
}

// ---------- Reportes: estados, códigos, historial ----------
const slug = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-");   // "En evaluación" → "en-evaluacion"
const chip = (e) => `<span class="estado ${slug(e)}">${esc(e)}</span>`;
const fmtFecha = (iso) => new Date(iso).toLocaleDateString("es-PE");
const fechaClave = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const codigoReporte = (id, iso) => { const f = new Date(iso); return `RA-${String(f.getFullYear()).slice(2)}${String(f.getMonth() + 1).padStart(2, "0")}-${String(id).padStart(4, "0")}`; };

// Completa los reportes guardados con la versión anterior (estado Pendiente/Solucionado, una sola foto)
function normalizar(r) {
  if (!r.fotos) r.fotos = r.foto ? [r.foto] : [];
  if (r.estado === "Pendiente") r.estado = "Registrado";
  if (r.estado === "Solucionado") r.estado = "Finalizado";
  if (!r.creado) { const [d, m, a] = String(r.fecha || "").split("/"); r.creado = a ? new Date(+a, m - 1, +d).toISOString() : new Date().toISOString(); }
  if (!r.codigo) r.codigo = codigoReporte(r.id, r.creado);
  r.categoria = r.categoria || "Acumulación de residuos";
  r.distrito = r.distrito || "Chilca";
  if (r.autoriza === undefined) r.autoriza = true;
  if (!r.historial) r.historial = [{ estado: "Registrado", fecha: r.creado, nota: "Reporte recibido" }].concat(r.estado !== "Registrado" ? [{ estado: r.estado, fecha: r.creado, nota: "" }] : []);
  return r;
}
// SQL: CALL sp_cambiar_estado(id, estado, nota) → actualiza reporte_ambiental.estado_atencion e inserta en historial_estado
function cambiarEstado(r, estado, nota) { r.estado = estado; r.historial.push({ estado, fecha: new Date().toISOString(), nota: nota || "" }); }
function diasReporte(r) {            // días desde el registro hasta hoy (o hasta el cierre si ya terminó)
  const cierre = ["Finalizado", "Rechazado"].includes(r.estado) ? new Date(r.historial[r.historial.length - 1].fecha) : Date.now();
  return Math.max(0, Math.floor((cierre - new Date(r.creado)) / 864e5));
}
function distM(a, b) {               // distancia en metros entre dos puntos (fórmula de Haversine)
  const rad = (g) => g * Math.PI / 180, dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
// ---------- Cuentas de usuario (ciudadano / estudiante) ----------
// Demo: en una web real las cuentas y las contraseñas (con hash Argon2id) viven en el servidor. SQL: tabla usuario (rol CIUDADANO)
const getCuentas = () => leer("amb_cuentas", []);
const setCuentas = (c) => guardar("amb_cuentas", c);
const getUsuario = () => { const c = sessionStorage.getItem("amb_user"); return c ? getCuentas().find((x) => x.correo === c) || null : null; };
function exigirUsuario(destino) {                 // páginas privadas: sin cuenta → ventana de registro/acceso y vuelve aquí al terminar
  const u = getUsuario();
  if (!u) { window.location.replace("cuenta.html?volver=" + encodeURIComponent(destino)); throw new Error("Sin sesión"); }
  return u;
}
function pintarNav() {                            // Quiz y Seguimiento (data-privado) solo se ven con cuenta; saludo o "Ingresar" a la derecha
  const u = getUsuario();
  document.querySelectorAll("[data-privado]").forEach((el) => { el.hidden = !u; });
  const caja = document.getElementById("nav-cuenta"); if (!caja) return;
  const activo = location.pathname.endsWith("cuenta.html") ? ' class="activo"' : "";
  caja.insertAdjacentHTML("afterbegin", u
    ? `<li class="saludo">Hola, ${esc(u.nombre.split(" ")[0])}</li><li><button type="button" class="claro" id="btn-salir-user">Cerrar sesión</button></li>`
    : `<li><a${activo} href="cuenta.html">Ingresar</a></li>`);
  const b = document.getElementById("btn-salir-user");
  if (b) b.onclick = () => { sessionStorage.removeItem("amb_user"); window.location.href = "index.html"; };
}
document.addEventListener("click", (e) => {      // quiz o seguimiento sin cuenta → registro/acceso
  const a = e.target.closest('a[href^="quiz.html"], a[href^="seguimiento.html"]');
  if (a && !getUsuario()) { e.preventDefault(); window.location.href = "cuenta.html?volver=" + encodeURIComponent(a.getAttribute("href")); }
});
pintarNav();
// Reduce la foto (máx. 800 px) para que quepa en localStorage
function comprimirFoto(archivo, max = 800) {
  return new Promise((ok, no) => {
    const lector = new FileReader(); lector.onerror = no;
    lector.onload = () => {
      const img = new Image(); img.onerror = no;
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = img.width * k; c.height = img.height * k;
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        ok(c.toDataURL("image/jpeg", 0.7));
      };
      img.src = lector.result;
    };
    lector.readAsDataURL(archivo);
  });
}

// ---------- Contenidos educativos (12 lecciones) ----------
const LECCIONES = [
  { cat: "Reciclaje", min: 3, titulo: "Separa tus residuos en 3 pasos", gancho: "Separa mejor, recicla más.",
    resumen: "Empieza por los envases de plástico que usas cada día.", desc: "Aprende a preparar tus plásticos y elegir el tacho adecuado.",
    aprenderas: [["Reconocer los materiales", "Distingue los residuos reciclables."], ["Preparar tus residuos", "Vacía, limpia y separa los envases."], ["Elegir el tacho adecuado", "Pon en práctica lo aprendido."]],
    pasos: [["Vacía y limpia", "Retira los restos y enjuaga los envases si es necesario. Déjalos secar."], ["Separa por material", "Mantén los plásticos separados de los residuos orgánicos y peligrosos."], ["Elige el tacho adecuado", "En este recorrido, los plásticos van al tacho amarillo. Revisa siempre las indicaciones de tu localidad."]],
    recuerda: "Las pilas y los medicamentos necesitan puntos de recogida especiales." },
  { cat: "Las 3R", min: 3, titulo: "Reducir, reutilizar y reciclar", resumen: "Tres hábitos para que menos residuos lleguen a un botadero.",
    pasos: [["Reduce", "Compra solo lo necesario y evita los envases de un solo uso."], ["Reutiliza", "Dale una segunda vida a frascos, bolsas y cajas antes de desecharlos."], ["Recicla", "Lo que no puedas reducir ni reutilizar, sepáralo para reciclar."]],
    recuerda: "Reducir es la R más efectiva: el residuo que no se genera no hay que gestionarlo." },
  { cat: "Compostaje", min: 4, titulo: "Convierte tus restos en abono", resumen: "Los restos de frutas, verduras y hojas pueden volver a la tierra.",
    pasos: [["Junta restos orgánicos", "Cáscaras de frutas y verduras, restos de café y hojas secas. Evita carne, lácteos y aceites."], ["Mezcla y airea", "Alterna restos húmedos con hojas secas y remueve cada semana."], ["Espera y usa", "Tras algunas semanas obtendrás abono para tus macetas o tu huerto."]],
    recuerda: "Un compost bien cuidado no huele mal; si huele, agrega hojas secas y remueve." },
  { cat: "Aire limpio", min: 3, titulo: "Por qué no se debe quemar basura", resumen: "La quema libera humo y gases que dañan el aire y la salud.",
    pasos: [["Reconoce el riesgo", "El humo de la quema contiene gases tóxicos que respiramos cerca de casa."], ["Busca otra salida", "Separa, composta y entrega tus residuos al recojo municipal."], ["Avisa si ocurre", "Si ves quema de residuos a cielo abierto, repórtala con foto y ubicación."]],
    recuerda: "Quema de residuos es una de las categorías que puedes reportar en EcoJunín." },
  { cat: "Botaderos", min: 4, titulo: "Botaderos informales: un problema de todos", resumen: "Cómo se forman y por qué ponen en riesgo el agua y la salud.",
    pasos: [["Cómo nacen", "Un punto donde se deja basura una vez suele atraer más basura."], ["Qué causan", "Mal olor, plagas y líquidos que llegan al suelo y a los ríos."], ["Qué hacer", "No sumes residuos al lugar: repórtalo para que la municipalidad lo atienda."]],
    recuerda: "El OEFA recomendó desde 2011 construir una planta de tratamiento en Huancayo, porque los botaderos no son una solución definitiva." },
  { cat: "Río Mantaro", min: 4, titulo: "Cuidemos el río Mantaro", resumen: "Los residuos y vertimientos llegan al cauce y afectan el agua.",
    pasos: [["Mira tu ribera", "Botaderos a orillas del río, como «El Edén» y «Agua de las Vírgenes», afectan su calidad."], ["No arrojes residuos", "Nada de basura ni desmonte en la ribera ni en las acequias."], ["Participa", "Reporta residuos en el río y súmate a las limpiezas comunitarias."]],
    recuerda: "La ANA identificó botaderos y vertimientos como fuentes de contaminación en la cuenca del Mantaro." },
  { cat: "Residuos peligrosos", min: 3, titulo: "Pilas, medicinas y otros residuos especiales", resumen: "No van al tacho común: necesitan un manejo distinto.",
    pasos: [["Identifícalos", "Pilas, baterías, medicamentos vencidos, focos y aceites usados."], ["Guárdalos aparte", "Usa un recipiente cerrado y rotulado, lejos de niños y mascotas."], ["Entrégalos bien", "Llévalos a puntos de recogida autorizados; consulta a tu municipalidad."]],
    recuerda: "Nunca los botes al desagüe ni los mezcles con la basura orgánica." },
  { cat: "Clima", min: 4, titulo: "Cambio climático y ODS 13", resumen: "Qué es el ODS 13 y cómo se relaciona con tus hábitos.",
    pasos: [["Qué pasa", "El CO₂, emitido sobre todo al quemar combustibles, es el principal gas de efecto invernadero."], ["Qué propone el ODS 13", "«Acción por el Clima»: medidas urgentes contra el cambio climático y educación ambiental."], ["Qué puedes hacer", "Ahorra energía, camina o comparte transporte y cuida los árboles de tu zona."]],
    recuerda: "Los árboles ayudan a limpiar el aire." },
  { cat: "Agua", min: 3, titulo: "El agua limpia es vida", resumen: "Pequeños gestos para cuidar y ahorrar agua cada día.",
    pasos: [["Cierra el caño", "Cierra la llave mientras te cepillas o enjabonas los platos."], ["Repara las fugas", "Una gotera constante desperdicia mucha agua al mes."], ["No contamines", "Aceites, pinturas y residuos no van al desagüe ni al río."]],
    recuerda: "Cuidar el agua empieza en casa y termina en el río." },
  { cat: "Reportar", min: 3, titulo: "Cómo hacer un buen reporte", resumen: "Un reporte claro ayuda a que la municipalidad actúe más rápido.",
    pasos: [["Toma la foto", "Hazlo desde un lugar seguro y que se vea el problema completo."], ["Marca la ubicación", "Usa el GPS o pega las coordenadas de Google Maps."], ["Describe y da seguimiento", "Cuenta qué ves y revisa el estado de tu reporte en la sección Seguimiento."]],
    recuerda: "Si la municipalidad pide más información, podrás completarla desde Seguimiento." },
  { cat: "Consumo", min: 3, titulo: "Consume con responsabilidad", resumen: "Elegir bien lo que compras también reduce residuos.",
    pasos: [["Pregúntate si lo necesitas", "Evita compras impulsivas que terminan en la basura."], ["Prefiere lo duradero", "Elige envases retornables, a granel o con menos empaque."], ["Lleva tu bolsa", "Una bolsa reutilizable evita decenas de bolsas descartables al año."]],
    recuerda: "Cada compra es una decisión que puede reducir la basura." },
  { cat: "Comunidad", min: 4, titulo: "Autoridades, vecinos y limpiezas comunitarias", resumen: "Qué hace cada actor para gestionar los residuos.",
    pasos: [["La municipalidad", "Las municipalidades gestionan los residuos sólidos dentro de su jurisdicción."], ["Tu barrio", "Organiza jornadas de limpieza con vecinos, colegios y juntas vecinales."], ["Tú", "Informa, participa y reporta para que la atención llegue a tu zona."]],
    recuerda: "Un reporte con foto, ubicación y descripción permite que la municipalidad le dé seguimiento." }
];
