// index.js → clima, reportes públicos, contador de lecciones y galería aleatoria
const $ = (id) => document.getElementById(id);

// ---------- Clima (Open-Meteo, sin clave). Si falla, se deja el texto por defecto ----------
fetch("https://api.open-meteo.com/v1/forecast?latitude=-12.07&longitude=-75.21&current=temperature_2m,relative_humidity_2m")
  .then((r) => r.json())
  .then((d) => { $("temp").textContent = d.current.temperature_2m + " °C"; $("clima").textContent = "Huancayo ahora · humedad " + d.current.relative_humidity_2m + " %"; })
  .catch(() => { $("clima").textContent = "Temperatura no disponible sin conexión"; });

// ---------- Reportes públicos (SQL: SELECT ... FROM reporte_ambiental WHERE estado <> 'RECHAZADO' ORDER BY fecha_envio DESC) ----------
function pintarReportes() {
  $("lista-reportes").innerHTML = getReportes().filter((r) => r.estado !== "Rechazado").reverse().map((r) => `
    <div class="tarjeta"><img src="${r.fotos[0] || ""}" alt="Contaminación en ${esc(r.zona)}">
      <h5>${esc(r.zona)}</h5><small>${esc(r.fecha)} · ${esc(r.nombres.split(" ")[0])}</small>
      <p>${esc(r.descripcion)}</p>
      <small>${chip(r.estado)} · <a href="${urlMapa(r.lat, r.lng)}" target="_blank" rel="noopener">Ver mapa</a></small></div>`).join("")
    || `<p class="vacio">Aún no hay reportes. Sé la primera persona en reportar una zona contaminada.</p>`;
}

$("n-lecciones").textContent = LECCIONES.length + " lecciones";
pintarGaleria("galeria", 3);
pintarReportes();
