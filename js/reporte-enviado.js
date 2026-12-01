// reporte-enviado.js → pantalla de éxito tras enviar un reporte (solo con cuenta)
const usuario = exigirUsuario("reportar.html");
const cod = new URLSearchParams(location.search).get("codigo");
const r = getReportes().find((x) => x.codigo === cod && x.correo === usuario.correo);   // solo muestra su propio reporte
if (r) {
  document.getElementById("linea-codigo").innerHTML = `Tu código de reporte es <b>${esc(r.codigo)}</b>.`;
  document.getElementById("ver-seguimiento").href = "seguimiento.html?codigo=" + encodeURIComponent(r.codigo);
}
pintarGaleria("galeria", 3);
