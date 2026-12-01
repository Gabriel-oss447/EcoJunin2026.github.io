// seguimiento.js → panel de seguimiento del reporte (solo con cuenta; cada usuario ve únicamente sus reportes)
const usuario = exigirUsuario("seguimiento.html");
const $ = (id) => document.getElementById(id);
const misReportes = () => getReportes().filter((r) => r.correo === usuario.correo);
const PASOS = ["Registrado", "En evaluación", "Observado", "En atención", "Finalizado"];
let codigoActual = "", nuevas = [];                      // nuevas = fotos adicionales aún no enviadas

const aviso = (id, t) => { $(id).textContent = t; $(id).hidden = false; };
const buscarReporte = (cod) => misReportes().find((x) => x.codigo === String(cod).trim().toUpperCase());

function mensaje(r) {
  const ult = (e) => fmtFecha([...r.historial].reverse().find((h) => h.estado === e).fecha);
  return {
    "Registrado": "Estado actual: Registrado — tu reporte llegó a la municipalidad y espera ser revisado.",
    "En evaluación": "Estado actual: En evaluación — la municipalidad está revisando tu reporte.",
    "Observado": `Estado actual: Observado — la municipalidad solicitó más información (${ult("Observado")}).`,
    "En atención": "Estado actual: En atención — tu reporte fue validado y el personal municipal lo está atendiendo.",
    "Finalizado": `Estado actual: Finalizado — la municipalidad atendió tu reporte (${ult("Finalizado")}).`,
    "Rechazado": `Estado actual: Rechazado — ${esc(r.motivoRechazo || "el reporte no procede")}${r.duplicadoDe ? " (ya existe el reporte " + esc(r.duplicadoDe) + ")" : ""}.`
  }[r.estado];
}

function pintarPasos(r) {
  const lista = r.estado === "Rechazado" ? PASOS.slice(0, 4).concat("Rechazado") : PASOS;
  const vistos = new Set(r.historial.map((h) => h.estado));
  $("pasos").innerHTML = lista.map((e) => `<li class="paso${vistos.has(e) ? " on" : ""}${e === r.estado ? " actual" : ""}" style="--c:var(--st-${slug(e)})"><i></i><span>${e}</span></li>`).join("");
}

function pintarDetalle(r) {
  const a = r.atencion;
  $("detalle-rep").innerHTML = `<p><b>Zona:</b> ${esc(r.zona)} (${esc(r.distrito)}) · <b>Enviado:</b> ${esc(r.fecha)}</p>
    <div class="fotos-seg">${r.fotos.map((f, i) => `<img src="${f}" alt="Foto ${i + 1} de tu reporte">`).join("")}</div>
    ${a ? `<div class="obs-caja"><b>Atención realizada:</b> ${esc(a.descripcion)}${a.foto ? `<img src="${a.foto}" alt="Evidencia de la atención">` : ""}</div>` : ""}
    <h3 style="margin:14px 0 4px">Movimientos</h3>
    <ul class="hist">${r.historial.map((h) => `<li><b>${h.estado}</b> · ${fmtFecha(h.fecha)}${h.nota ? " — " + esc(h.nota) : ""}</li>`).join("")}</ul>`;
}

// RF26: el ciudadano completa lo que pidió la municipalidad (hasta 3 fotos en total)
function pintarSlots(r) {
  const total = r.fotos.length + nuevas.length;
  $("slots").innerHTML = r.fotos.map((f, i) => `<div class="slot"><img src="${f}" alt="Foto ${i + 1}"></div>`).join("")
    + nuevas.map((f, i) => `<div class="slot"><img src="${f}" alt="Foto nueva"><button type="button" class="quitar" data-q="${i}" aria-label="Quitar foto">×</button></div>`).join("")
    + (total < 3 ? `<label class="slot add" for="c-foto">+ Agregar</label>` : "");
}
function pintarCompletar(r) {
  $("completar").hidden = r.estado !== "Observado";
  if (r.estado !== "Observado") return;
  $("obs-texto").textContent = `Observación de la municipalidad: «${r.observacion || "Falta información."}»`;
  pintarSlots(r);
}

function listarMios() {
  const mios = misReportes().reverse();
  $("mis-reportes").innerHTML = mios.map((r) => `<button type="button" class="mio${r.codigo === codigoActual ? " sel" : ""}" data-cod="${r.codigo}">
    <b>${r.codigo}</b><span>${esc(r.categoria)}</span>${chip(r.estado)}</button>`).join("")
    || `<p class="vacio">Todavía no enviaste reportes con tu cuenta.</p>`;
}

function mostrar(cod) {
  const r = buscarReporte(cod);
  $("msg-buscar").hidden = true;
  if (!r) { $("panel").hidden = true; $("completar").hidden = true; return aviso("msg-buscar", "No encontramos un reporte tuyo con ese código. Revisa que esté escrito como RA-2611-0001."); }
  if (r.codigo !== codigoActual) { nuevas = []; $("c-info").value = ""; $("msg-completar").hidden = true; }
  codigoActual = r.codigo;
  $("panel").hidden = false;
  $("panel-titulo").textContent = `Reporte ${r.codigo} · ${r.categoria}`;
  pintarPasos(r); $("estado-actual").innerHTML = mensaje(r); pintarDetalle(r); pintarCompletar(r); listarMios();
}

$("form-buscar").addEventListener("submit", (e) => { e.preventDefault(); mostrar($("codigo").value); });
$("mis-reportes").addEventListener("click", (e) => { const b = e.target.closest("[data-cod]"); if (b) { $("codigo").value = b.dataset.cod; mostrar(b.dataset.cod); } });

$("c-foto").addEventListener("change", async (e) => {
  const f = e.target.files[0], r = buscarReporte(codigoActual); e.target.value = "";
  if (!f || !r || r.fotos.length + nuevas.length >= 3) return;
  try { nuevas.push(await comprimirFoto(f)); pintarSlots(r); } catch { aviso("msg-completar", "No se pudo leer la imagen. Prueba con otra foto."); }
});
$("slots").addEventListener("click", (e) => {
  const q = e.target.closest("[data-q]"), r = buscarReporte(codigoActual);
  if (q && r) { nuevas.splice(+q.dataset.q, 1); pintarSlots(r); }
});
$("c-cancelar").addEventListener("click", () => { nuevas = []; $("c-info").value = ""; $("msg-completar").hidden = true; const r = buscarReporte(codigoActual); if (r) pintarSlots(r); });

$("form-completar").addEventListener("submit", (e) => {
  e.preventDefault();
  const reportes = getReportes(), r = reportes.find((x) => x.codigo === codigoActual);
  if (!r || r.estado !== "Observado") return;
  const info = $("c-info").value.trim();
  if (!info && !nuevas.length) return aviso("msg-completar", "Agrega información adicional o al menos una foto para reenviar.");
  if (info) (r.complementos = r.complementos || []).push({ fecha: new Date().toISOString(), texto: info });
  r.fotos.push(...nuevas);
  cambiarEstado(r, "En evaluación", "El ciudadano reenvió la información solicitada");   // vuelve a evaluación
  try { setReportes(reportes); } catch { return aviso("msg-completar", "No hay espacio para guardar las fotos. Usa imágenes más livianas."); }
  nuevas = []; $("c-info").value = ""; $("msg-completar").hidden = true;
  mostrar(r.codigo);
  alert("¡Gracias! Reenviamos tu información a la municipalidad.");
});

window.addEventListener("storage", () => { if (codigoActual) mostrar(codigoActual); else listarMios(); });

const pedido = new URLSearchParams(location.search).get("codigo"), propios = misReportes();
if (pedido) { $("codigo").value = pedido; mostrar(pedido); }
else if (propios.length) { const ult = propios[propios.length - 1].codigo; $("codigo").value = ult; mostrar(ult); }
else listarMios();
pintarGaleria("galeria", 3);
