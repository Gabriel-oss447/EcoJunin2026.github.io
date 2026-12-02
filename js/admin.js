// admin.js → bandeja municipal, detalle del reporte, resumen y alta de preguntas del quiz
const $ = (id) => document.getElementById(id);
const cuenta = USUARIOS.find((u) => u.usuario === sessionStorage.getItem("amb_sesion"));
if (!cuenta) { window.location.href = "ingreso.html"; throw new Error("Sin sesión"); }   // protección de la página

// La cuenta "admin" es la administración general; las cuentas municipales conservan su filtro por distrito.
const esAdminGeneral = cuenta.usuario === "admin";
$("titulo-bandeja").textContent = esAdminGeneral ? "Bandeja general – EcoJunín" : "Bandeja municipal – " + cuenta.entidad;
$("jurisdiccion").textContent = esAdminGeneral ? "Reportes de todas las jurisdicciones" : "Reportes de mi jurisdicción (solo " + cuenta.distrito + ")";
$("f-estado").innerHTML = `<option value="">Todos</option>` + ESTADOS.map((e) => `<option>${e}</option>`).join("");
$("f-categoria").innerHTML = `<option value="">Todas</option>` + CATEGORIAS.map((c) => `<option>${c}</option>`).join("");

// La administración general ve todos los reportes; cada cuenta municipal ve solo su distrito.
const misReportes = () => getReportes().filter((r) => esAdminGeneral || r.distrito === cuenta.distrito);
const ciudadano = (r) => r.autoriza ? `${esc(r.nombres.trim()[0] || "")}. ${esc(r.apellidos.trim().split(" ")[0])} (autorizado)` : "Identidad reservada";

// SQL: SELECT COUNT(*), SUM(estado='FINALIZADO'), SUM(estado='RECHAZADO') FROM reporte_ambiental WHERE ... (vista v_resumen_reportes)
function pintarResumen() {
  const r = misReportes(), fin = r.filter((x) => x.estado === "Finalizado").length, rech = r.filter((x) => x.estado === "Rechazado").length;
  $("n-total").textContent = r.length; $("n-atendidos").textContent = fin;
  $("n-pendientes").textContent = r.length - fin - rech; $("n-rechazados").textContent = rech;
}

// ---------- Bandeja con filtros (RF20) ----------
function filtrados() {
  const e = $("f-estado").value, c = $("f-categoria").value, d = $("f-desde").value, h = $("f-hasta").value;
  return misReportes().filter((r) => (!e || r.estado === e) && (!c || r.categoria === c)
    && (!d || fechaClave(r.creado) >= d) && (!h || fechaClave(r.creado) <= h));
}
function pintarReportes() {
  $("tabla-reportes").innerHTML = filtrados().sort((a, b) => b.id - a.id).map((r) => `<tr>
    <td>${r.codigo}</td><td>${esc(r.categoria)}</td><td>${ciudadano(r)}</td><td>${chip(r.estado)}</td><td>${diasReporte(r)}</td>
    <td><button type="button" data-abrir="${r.id}">Abrir</button></td></tr>`).join("")
    || `<tr><td colspan="6" class="vacio">No hay reportes con estos filtros.</td></tr>`;
}
$("form-filtros").addEventListener("submit", (e) => { e.preventDefault(); pintarReportes(); });
$("tabla-reportes").addEventListener("click", (e) => { const b = e.target.closest("[data-abrir]"); if (b) abrirDetalle(b.dataset.abrir); });

// ---------- Detalle del reporte ----------
let actual = null, fotoPost = "";

function duplicado(r) {                      // reporte anterior, misma categoría y a ≤ 50 m
  let mejor = null;
  misReportes().forEach((x) => {
    if (x.id >= r.id || x.estado === "Rechazado" || x.categoria !== r.categoria) return;
    const m = Math.round(distM(r, x));
    if (m <= 50 && (!mejor || m < mejor.m)) mejor = { m, codigo: x.codigo };
  });
  return mejor;
}

function abrirDetalle(id) {
  const reportes = getReportes(), r = reportes.find((x) => x.id == id);
  if (!r) return;
  if (r.estado === "Registrado") {           // al abrirlo, la municipalidad lo toma para evaluación
    cambiarEstado(r, "En evaluación", "Reporte abierto por la municipalidad");
    setReportes(reportes); pintarTodo();
  }
  actual = r.id; fotoPost = "";
  pintarDetalle(r);
  if (!("detalle").open) $("detalle").showModal();
}

function pintarDetalle(r) {
  const ev = r.estado === "En evaluación", at = r.estado === "En atención", fin = r.estado === "Finalizado";
  const dup = duplicado(r), a = r.atencion || {}, off = (ok) => ok ? "" : "disabled";
  const ayuda = r.estado === "Observado" ? "Esperando que el ciudadano complete la información solicitada."
    : r.estado === "Rechazado" ? `Reporte rechazado${r.duplicadoDe ? " como duplicado de " + esc(r.duplicadoDe) : ""}.`
    : fin ? "Reporte finalizado: no se puede modificar (RN03)." : "";
  $("detalle").innerHTML = `
    <div class="det-cab"><h2>Detalle del reporte ${r.codigo}</h2><span class="rol">Personal municipal</span></div>
    <div class="det-grid">
      <section class="caja"><h3>Datos y evidencia</h3>
        <div class="fotos">${r.fotos.map((f, i) => `<img src="${f}" alt="Foto ${i + 1} del reporte">`).join("")}</div>
        <p><b>Categoría:</b> ${esc(r.categoria)}</p>
        <p><b>Ubicación:</b> <a href="${urlMapa(r.lat, r.lng)}" target="_blank" rel="noopener">${r.lat}, ${r.lng} (abrir mapa)</a></p>
        <p><b>Zona:</b> ${esc(r.zona)} · ${esc(r.distrito)}</p>
        <p><b>Ciudadano:</b> ${r.autoriza ? esc(r.nombres) + " " + esc(r.apellidos) : "Identidad reservada"} · ${esc(r.fecha)}</p>
        <p><b>Descripción:</b> ${esc(r.descripcion)}</p>
        ${(r.complementos || []).map((c) => `<p><b>Información del ciudadano (${fmtFecha(c.fecha)}):</b> ${esc(c.texto)}</p>`).join("")}
        ${dup ? `<p class="dup">Posible duplicado a ${dup.m} m: ${dup.codigo}</p>` : ""}
        <p>${chip(r.estado)}</p>
      </section>
      <section class="caja"><h3>Evaluación (estado ${r.estado})</h3>
        <div class="botones3">
          <button type="button" class="b-validar" data-acc="validar" ${off(ev)}>Validar</button>
          <button type="button" class="b-observar" data-acc="observar" ${off(ev)}>Observar</button>
          <button type="button" class="b-rechazar" data-acc="rechazar" ${off(ev)}>Rechazar / duplicado</button>
        </div>
        <label for="d-motivo">Motivo (obligatorio al observar o rechazar)</label>
        <input id="d-motivo" maxlength="300" value="${esc(r.estado === "Observado" ? r.observacion : r.estado === "Rechazado" ? r.motivoRechazo : "")}" ${off(ev)} />
        <label for="d-vinculo">Vincular al reporte original</label>
        <input id="d-vinculo" placeholder="${dup ? dup.codigo : "RA-2611-0001"}" value="${esc(r.duplicadoDe || "")}" ${off(ev)} />
        ${ayuda ? `<p class="ayuda">${ayuda}</p>` : ""}
      </section>
    </div>
    <section class="caja"><h3>Atención y cierre (estado ${r.estado})</h3>
      <div class="fila2">
        <div><label for="d-resp">Responsable (solo personal de mi municipalidad)</label>
          <input id="d-resp" maxlength="80" placeholder="Ej: R. Pérez – Limpieza pública" value="${esc(a.responsable || "")}" ${off(at)} /></div>
        <div><label for="d-fecha">Fecha de atención</label>
          <input type="date" id="d-fecha" value="${a.fecha || fechaClave(new Date().toISOString())}" ${off(at)} /></div>
      </div>
      <label for="d-desc">Descripción de la atención realizada (RN06 d)</label>
      <textarea id="d-desc" rows="2" maxlength="500" placeholder="Ej: Se retiraron 3 m³ de residuos…" ${off(at)}>${esc(a.descripcion || "")}</textarea>
      <label for="d-foto">Foto de evidencia posterior (RN06 e)</label>
      ${a.foto ? `<img class="post" src="${a.foto}" alt="Evidencia posterior de la atención">`
        : `<input type="file" id="d-foto" accept="image/*" ${off(at)} /><img id="d-vista" class="post" alt="" hidden />`}
      <p id="det-msg" class="error" hidden></p>
      ${at ? `<div class="aviso-final"><h4>Confirmación previa a finalizar (RN03: un reporte finalizado no se puede revertir)</h4>
          <label class="chk"><input type="checkbox" id="d-confirma" /> Verifiqué la descripción y la evidencia de la atención.</label>
          <div class="acciones-fin"><button type="button" class="gris" data-acc="cancelar">Cancelar</button>
          <button type="button" id="d-finalizar" data-acc="finalizar" disabled>Finalizar reporte</button></div></div>`
        : `<div class="acciones-fin"><button type="button" class="claro" data-acc="cancelar">Cerrar</button></div>`}
    </section>
    <section class="caja" style="margin-top:16px"><h3>Historial</h3>
      <ul class="hist">${r.historial.map((h) => `<li><b>${h.estado}</b> · ${fmtFecha(h.fecha)}${h.nota ? " — " + esc(h.nota) : ""}</li>`).join("")}</ul>
    </section>`;
}

const avisoDet = (t) => { $("det-msg").textContent = t; $("det-msg").hidden = false; };

$("detalle").addEventListener("click", (e) => {
  const b = e.target.closest("[data-acc]"); if (!b) return;
  const acc = b.dataset.acc;
  if (acc === "cancelar") return $("detalle").close();
  const reportes = getReportes(), r = reportes.find((x) => x.id === actual); if (!r) return;
  const motivo = ($("d-motivo") ? $("d-motivo").value : "").trim();
  if (acc === "validar") cambiarEstado(r, "En atención", "Reporte validado por la municipalidad");
  else if (acc === "observar") {
    if (!motivo) return avisoDet("Escribe el motivo para observar el reporte.");
    r.observacion = motivo; cambiarEstado(r, "Observado", motivo);
  } else if (acc === "rechazar") {
    if (!motivo) return avisoDet("Escribe el motivo para rechazar el reporte.");
    const cod = $("d-vinculo").value.trim().toUpperCase();
    if (cod) {
      const orig = reportes.find((x) => x.codigo === cod && x.id !== r.id && x.distrito === cuenta.distrito);
      if (!orig) return avisoDet("No existe un reporte de tu jurisdicción con ese código.");
      r.duplicadoDe = orig.codigo;
    }
    r.motivoRechazo = motivo; cambiarEstado(r, "Rechazado", motivo + (r.duplicadoDe ? ` (duplicado de ${r.duplicadoDe})` : ""));
  } else if (acc === "finalizar") {           // RN03: no se puede revertir
    const resp = $("d-resp").value.trim(), fecha = $("d-fecha").value, desc = $("d-desc").value.trim();
    if (!resp || !fecha || desc.length < 10) return avisoDet("Completa el responsable, la fecha y la descripción de la atención (mínimo 10 caracteres).");
    if (!fotoPost) return avisoDet("Adjunta la foto de evidencia posterior.");
    if (!$("d-confirma").checked) return avisoDet("Marca la confirmación previa a finalizar.");
    r.atencion = { responsable: resp, fecha, descripcion: desc, foto: fotoPost };
    cambiarEstado(r, "Finalizado", "Atención realizada por " + resp);
  }
  try { setReportes(reportes); } catch { return avisoDet("No hay espacio para guardar los cambios. Usa una foto más liviana."); }
  pintarTodo(); pintarDetalle(r);
});

$("detalle").addEventListener("change", async (e) => {
  if (e.target.id === "d-foto") {
    const f = e.target.files[0]; if (!f) return;
    try { fotoPost = await comprimirFoto(f); $("d-vista").src = fotoPost; $("d-vista").hidden = false; }
    catch { fotoPost = ""; avisoDet("No se pudo leer la imagen. Prueba con otra foto."); }
  }
  if (e.target.id === "d-confirma") $("d-finalizar").disabled = !e.target.checked;
});

// ---------- Quiz (sin cambios) ----------
// SQL: SELECT p.id_pregunta, p.enunciado, o.texto_opcion FROM pregunta p JOIN opcion_respuesta o ON ... WHERE o.es_correcta
function pintarQuiz() {
  const p = getPreguntas();
  $("n-preguntas").textContent = `El banco tiene ${p.length} preguntas; cada intento muestra 10 al azar.`;
  $("tabla-quiz").innerHTML = p.map((q, i) => `<tr><td>${i + 1}</td><td>${esc(q.enunciado)}</td><td>${esc(q.opciones[q.correcta])}</td>
    <td><button type="button" data-borrar="${q.id}">Eliminar</button></td></tr>`).join("");
}

$("tabla-quiz").addEventListener("click", (e) => {
  const b = e.target.closest("[data-borrar]"); if (!b) return;
  if (confirm("¿Eliminar esta pregunta del quiz?")) { setPreguntas(getPreguntas().filter((q) => q.id != b.dataset.borrar)); pintarQuiz(); }
});

$("form-pregunta").addEventListener("submit", (e) => {         // SQL: INSERT INTO pregunta ...; INSERT INTO opcion_respuesta ... (x4)
  e.preventDefault();
  const p = getPreguntas();
  p.push({ id: Math.max(0, ...p.map((q) => q.id)) + 1, enunciado: $("q-enunciado").value.trim(), imagen: $("q-imagen").value.trim(),
    opciones: [0, 1, 2, 3].map((i) => $("q-o" + i).value.trim()), correcta: +$("q-correcta").value, retro: $("q-retro").value.trim() });
  setPreguntas(p); e.target.reset(); pintarQuiz();
  alert("¡Pregunta agregada! Ya puede salir en el quiz de la página principal.");
});

$("btn-salir").addEventListener("click", () => { sessionStorage.removeItem("amb_sesion"); window.location.href = "ingreso.html"; });
function pintarTodo() { pintarResumen(); pintarReportes(); pintarQuiz(); }
window.addEventListener("storage", pintarTodo);                  // se actualiza si llega un reporte desde otra pestaña
pintarTodo();
