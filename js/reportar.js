// reportar.js → formulario de reporte ambiental (se puede llenar sin cuenta; al enviar se pide iniciar sesión)
const $ = (id) => document.getElementById(id);
const usuario = getUsuario();                                     // null si todavía no tiene cuenta
// ---------- Formulario de reporte ----------
$("fecha").value = new Date().toLocaleDateString("es-PE");        // fecha automática del día
$("distrito").innerHTML = `<option value="">Selecciona el distrito…</option>` + DISTRITOS.map((d) => `<option>${d}</option>`).join("");
$("categoria").innerHTML = `<option value="">Selecciona el tipo…</option>` + CATEGORIAS.map((c) => `<option>${c}</option>`).join("");
let fotoData = "";

$("foto").addEventListener("change", async (e) => {               // comprime la foto de la galería (máx. 800 px)
  const f = e.target.files[0]; if (!f) return;
  try { fotoData = await comprimirFoto(f); $("vista").src = fotoData; $("vista").hidden = false; }
  catch { fotoData = ""; aviso("No se pudo leer la imagen. Prueba con otra foto."); }
});

function leerCoords(t) {                                          // acepta "-12.06, -75.21" o un enlace de Google Maps con @lat,lng
  const m = t.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
  return m ? { lat: +m[1], lng: +m[2] } : null;
}
function actualizarMapa() {
  const c = leerCoords($("coords").value);
  if (c) $("mapa").src = `https://www.google.com/maps?q=${c.lat},${c.lng}&output=embed`;
}
$("coords").addEventListener("change", actualizarMapa);
$("btn-gps").addEventListener("click", () => {
  navigator.geolocation?.getCurrentPosition(
    (p) => { $("coords").value = p.coords.latitude.toFixed(6) + ", " + p.coords.longitude.toFixed(6); actualizarMapa(); },
    () => alert("No se pudo obtener tu ubicación. Pega las coordenadas desde Google Maps."));
});

function aviso(t) { $("msg-reporte").textContent = t; $("msg-reporte").hidden = false; }

// ---------- Borrador: lo escrito se conserva mientras la persona inicia sesión o crea su cuenta ----------
const CAMPOS = ["nombres", "apellidos", "distrito", "categoria", "zona", "coords", "descripcion"];
function guardarBorrador() {
  const b = { foto: fotoData, autoriza: $("autoriza").checked };
  CAMPOS.forEach((id) => { b[id] = $(id).value; });
  try { sessionStorage.setItem("amb_borrador", JSON.stringify(b)); return true; } catch { return false; }
}
function restaurarBorrador() {
  let b = null; try { b = JSON.parse(sessionStorage.getItem("amb_borrador")); } catch { /* sin borrador */ }
  if (!b) return;
  CAMPOS.forEach((id) => { $(id).value = b[id] || ""; });
  $("autoriza").checked = b.autoriza !== false;
  if (b.foto) { fotoData = b.foto; $("vista").src = fotoData; $("vista").hidden = false; $("foto").required = false; }
  actualizarMapa();
  if (usuario) { $("msg-info").textContent = "Ya iniciaste sesión. Revisa tu reporte y pulsa «Enviar reporte»."; $("msg-info").hidden = false; }
}

$("form-reporte").addEventListener("submit", (e) => {
  e.preventDefault();
  const c = leerCoords($("coords").value);
  if (!c) return aviso("No se reconoce la ubicación. Usa el botón de GPS o pega coordenadas como -12.0903, -75.2090.");
  if (!fotoData) return aviso("Espera a que cargue la foto e inténtalo de nuevo.");
  if (!usuario) {                                                 // sin cuenta: guarda el borrador y pide iniciar sesión o registrarse
    if (!guardarBorrador() && !confirm("No pudimos conservar tu foto (es muy pesada). Tendrás que volver a adjuntarla. ¿Continuar?")) return;
    return void (window.location.href = "cuenta.html?volver=" + encodeURIComponent("reportar.html"));
  }
  const reportes = getReportes();
  const id = reportes.length ? Math.max(...reportes.map((r) => r.id)) + 1 : 1;
  const creado = new Date().toISOString(), codigo = codigoReporte(id, creado);
  reportes.push({                                                 // SQL: CALL sp_registrar_reporte(...) → estado REGISTRADO + historial_estado
    id, codigo, creado, correo: usuario.correo,
    nombres: $("nombres").value.trim(), apellidos: $("apellidos").value.trim(), autoriza: $("autoriza").checked,
    fecha: $("fecha").value, distrito: $("distrito").value, categoria: $("categoria").value,
    zona: $("zona").value.trim(), descripcion: $("descripcion").value.trim(),
    lat: c.lat, lng: c.lng, fotos: [fotoData], estado: "Registrado",
    historial: [{ estado: "Registrado", fecha: creado, nota: "Reporte recibido" }]
  });
  try { setReportes(reportes); } catch { return aviso("No hay espacio para guardar la foto. Usa una imagen más liviana."); }
  sessionStorage.removeItem("amb_borrador");
  window.location.href = "reporte-enviado.html?codigo=" + codigo;  // pantalla de éxito: Ver seguimiento / Volver al inicio
});

restaurarBorrador();
pintarGaleria("galeria", 3);
