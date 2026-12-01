// cuenta.js → iniciar sesión o crear cuenta; al terminar vuelve a la página que lo pidió (?volver=...)
const $ = (id) => document.getElementById(id);
let volver = new URLSearchParams(location.search).get("volver") || "index.html";
if (!/^[a-z-]+\.html(\?[\w=&%.-]*)?$/.test(volver)) volver = "index.html";      // solo páginas del propio sitio
if (getUsuario()) window.location.replace(volver);                               // ya tiene sesión

const MOTIVOS = {
  "quiz.html": "Para desarrollar el quiz necesitas iniciar sesión o crear una cuenta.",
  "reportar.html": "Para enviar tu reporte necesitas iniciar sesión o crear una cuenta. Lo que escribiste y tu foto se conservan.",
  "seguimiento.html": "Para ver el seguimiento de tus reportes necesitas iniciar sesión o crear una cuenta."
};
const motivo = MOTIVOS[volver.split("?")[0]];
if (motivo) { $("motivo").textContent = motivo; $("motivo").hidden = false; }

function pestana(crear) {
  $("form-entrar").hidden = crear; $("form-crear").hidden = !crear;
  $("t-entrar").classList.toggle("claro", crear); $("t-crear").classList.toggle("claro", !crear);
}
$("t-entrar").onclick = () => pestana(false);
$("t-crear").onclick = () => pestana(true);

const error = (id, t) => { $(id).textContent = t; $(id).hidden = false; };
const entrar = (correo) => { sessionStorage.setItem("amb_user", correo); window.location.href = volver; };   // sessionStorage: se borra al cerrar la pestaña

$("form-entrar").addEventListener("submit", (e) => {            // SQL real: SELECT ... FROM usuario WHERE correo_electronico = ? y comparar el hash en el servidor
  e.preventDefault();
  const correo = $("e-correo").value.trim().toLowerCase();
  const c = getCuentas().find((x) => x.correo === correo && x.clave === $("e-clave").value);
  if (!c) return error("e-error", "Correo o contraseña incorrectos. Revisa los datos o crea una cuenta nueva.");
  entrar(c.correo);
});

$("form-crear").addEventListener("submit", (e) => {             // SQL real: INSERT INTO usuario (nombre, correo_electronico, hash_clave, rol_usuario = 'CIUDADANO')
  e.preventDefault();
  const nombre = $("c-nombre").value.trim(), correo = $("c-correo").value.trim().toLowerCase(), clave = $("c-clave").value;
  if (clave !== $("c-clave2").value) return error("c-error", "Las contraseñas no coinciden.");
  const cuentas = getCuentas();
  if (cuentas.some((x) => x.correo === correo)) return error("c-error", "Ya existe una cuenta con ese correo. Inicia sesión.");
  cuentas.push({ nombre, correo, clave }); setCuentas(cuentas);
  entrar(correo);
});
