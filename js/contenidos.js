// contenidos.js → lista de lecciones y lectura de cada lección (los datos viven en datos.js → LECCIONES)
const $ = (id) => document.getElementById(id);
const HOJA = `<svg class="hoja" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4C10 4 5 9 5 15c0 3 2 6 6 6 6 0 9-6 9-17z"/><path d="M5 21c2-5 5-8 9-10"/></svg>`;

function pintarLista() {
  const L = LECCIONES[0];                                // lección destacada: la primera
  $("destacada").innerHTML = `<p class="kicker">${esc(L.cat)} · Lección 1 de ${LECCIONES.length}</p><h2>${esc(L.gancho)}</h2>${HOJA}
    <p>${esc(L.desc)} Lectura de ${L.min} min.</p><button type="button" data-ir="1">Explorar lección</button>`;
  $("aprenderas").innerHTML = L.aprenderas.map(([t, d], i) => `<li><b class="n">0${i + 1}</b><div><strong>${esc(t)}</strong><br><small>${esc(d)}</small></div></li>`).join("");
  $("todas").innerHTML = LECCIONES.map((l, i) => `<a class="leccion-card" href="#leccion-${i + 1}">
    <span class="kicker">${esc(l.cat)} · ${l.min} min</span><strong>${esc(l.titulo)}</strong><small>${esc(l.resumen)}</small></a>`).join("");
}

function pintarLeccion(l, n) {
  $("leccion").innerHTML = `<a class="volver" href="#">← Contenidos educativos</a>
    <p class="kicker" style="margin-top:14px">${esc(l.cat)} · ${l.min} min de lectura · Lección ${n} de ${LECCIONES.length}</p>
    <h1>${esc(l.titulo)}</h1><p>${esc(l.resumen)}</p>
    ${l.pasos.map(([t, d], i) => `<div class="paso-card"><h3><span>0${i + 1}</span>${esc(t)}</h3><p>${esc(d)}</p></div>`).join("")}
    <div class="recuerda"><strong>Recuerda</strong><p>${esc(l.recuerda)}</p></div>
    <div class="acciones"><a href="quiz.html"><button type="button">Poner a prueba lo aprendido</button></a>
      <small class="centro">10 preguntas al azar · Sin límite de tiempo</small></div>
    <div class="nav-lec">${n > 1 ? `<button type="button" class="claro" data-ir="${n - 1}">← Anterior</button>` : "<span></span>"}
      ${n < LECCIONES.length ? `<button type="button" class="claro" data-ir="${n + 1}">Siguiente →</button>` : "<span></span>"}</div>`;
}

function render() {                                      // #leccion-N → lección; cualquier otro hash → lista
  const m = location.hash.match(/^#leccion-(\d+)$/), n = m ? +m[1] : 0, ok = n >= 1 && n <= LECCIONES.length;
  $("vista-lista").hidden = ok; $("vista-leccion").hidden = !ok;
  if (ok) { pintarLeccion(LECCIONES[n - 1], n); window.scrollTo(0, 0); }
}

document.addEventListener("click", (e) => { const b = e.target.closest("[data-ir]"); if (b) location.hash = "leccion-" + b.dataset.ir; });
window.addEventListener("hashchange", render);
pintarLista();
render();
pintarGaleria("galeria", 3);
