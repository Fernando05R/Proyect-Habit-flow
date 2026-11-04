/* ===== Habit Flow · registro e inicio de sesión =====
   IMPORTANTE: esto guarda los usuarios en localStorage solo para PROBAR el flujo.
   Cuando el backend esté listo, reemplaza las funciones de la sección "Servicio de usuarios"
   por llamadas fetch() a la API (la validación y la interfaz se quedan igual). */

const CLAVE_USUARIOS = "hf_usuarios";
const CLAVE_SESION = "hf_sesion";
const PAGINA_DESTINO = "dashboard.html";

/* ---------- Utilidades de interfaz ---------- */
function mostrarMensaje(texto, tipo) {
  const caja = document.getElementById("mensaje");
  caja.textContent = texto;
  caja.className = `mensaje mensaje--visible mensaje--${tipo}`;
}

function limpiarErrores(form) {
  form.querySelectorAll(".campo").forEach((c) => c.classList.remove("campo--error"));
  form.querySelectorAll("[data-error-para]").forEach((s) => (s.textContent = ""));
  const caja = document.getElementById("mensaje");
  caja.className = "mensaje";
  caja.textContent = "";
}

function ponerError(form, campo, texto) {
  const input = form.elements[campo];
  input.closest(".campo").classList.add("campo--error");
  form.querySelector(`[data-error-para="${campo}"]`).textContent = texto;
}

/* ---------- Validaciones ---------- */
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validarLogin(datos) {
  const errores = {};
  if (!datos.correo) errores.correo = "Escribe tu correo electrónico.";
  else if (!REGEX_CORREO.test(datos.correo)) errores.correo = "Escribe un correo válido, por ejemplo tu@correo.com.";
  if (!datos.contrasena) errores.contrasena = "Escribe tu contraseña.";
  return errores;
}

function validarRegistro(datos) {
  const errores = {};
  if (!datos.nombre) errores.nombre = "Escribe tu nombre.";
  if (!datos.apellidos) errores.apellidos = "Escribe tus apellidos.";
  if (!datos.correo) errores.correo = "Escribe tu correo electrónico.";
  else if (!REGEX_CORREO.test(datos.correo)) errores.correo = "Escribe un correo válido, por ejemplo tu@correo.com.";
  if (!datos.contrasena) errores.contrasena = "Crea una contraseña.";
  else if (datos.contrasena.length < 8) errores.contrasena = "Usa al menos 8 caracteres.";
  return errores;
}

/* ---------- Servicio de usuarios (simulado con localStorage) ---------- */
async function hashContrasena(contrasena, sal) {
  const bytes = new TextEncoder().encode(sal + contrasena);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function leerUsuarios() {
  try { return JSON.parse(localStorage.getItem(CLAVE_USUARIOS)) || []; }
  catch { return []; }
}

async function registrarUsuario({ nombre, apellidos, correo, contrasena }) {
  const usuarios = leerUsuarios();
  if (usuarios.some((u) => u.correo === correo)) {
    throw new Error("Ya existe una cuenta con ese correo. Inicia sesión o usa otro correo.");
  }
  const sal = crypto.randomUUID();
  usuarios.push({
    id: crypto.randomUUID(),
    nombre, apellidos, correo, sal,
    hash: await hashContrasena(contrasena, sal),
  });
  localStorage.setItem(CLAVE_USUARIOS, JSON.stringify(usuarios));
}

async function autenticarUsuario(correo, contrasena) {
  const usuario = leerUsuarios().find((u) => u.correo === correo);
  const hash = usuario ? await hashContrasena(contrasena, usuario.sal) : null;
  if (!usuario || hash !== usuario.hash) {
    throw new Error("Correo o contraseña incorrectos. Revisa tus datos e inténtalo de nuevo.");
  }
  localStorage.setItem(CLAVE_SESION, JSON.stringify({ id: usuario.id, nombre: usuario.nombre, correo: usuario.correo }));
}

/* Sesión: úsalo en dashboard.html y demás páginas protegidas */
function obtenerSesion() {
  try { return JSON.parse(localStorage.getItem(CLAVE_SESION)); }
  catch { return null; }
}
function cerrarSesion() {
  localStorage.removeItem(CLAVE_SESION);
  window.location.href = "login.html";
}
function protegerPagina() {
  if (!obtenerSesion()) {
    // Recuerda la página que quería abrir para llevarlo ahí después de iniciar sesión
    sessionStorage.setItem("hf_destino", location.pathname.split("/").pop());
    window.location.href = "login.html";
  }
}

/* ---------- Pantallas ---------- */
function datosDelForm(form) {
  const datos = Object.fromEntries(new FormData(form).entries());
  Object.keys(datos).forEach((k) => {
    datos[k] = k === "contrasena" ? datos[k] : datos[k].trim();
  });
  if (datos.correo) datos.correo = datos.correo.toLowerCase();
  return datos;
}

function iniciarLogin() {
  if (obtenerSesion()) { window.location.href = PAGINA_DESTINO; return; }

  const form = document.getElementById("form-login");
  const boton = form.querySelector("button[type=submit]");

  document.getElementById("olvide").addEventListener("click", (e) => {
    e.preventDefault();
    mostrarMensaje("La recuperación de contraseña estará disponible pronto.", "error");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    limpiarErrores(form);
    const datos = datosDelForm(form);
    const errores = validarLogin(datos);
    if (Object.keys(errores).length) {
      Object.entries(errores).forEach(([campo, texto]) => ponerError(form, campo, texto));
      return;
    }
    boton.disabled = true;
    try {
      await autenticarUsuario(datos.correo, datos.contrasena);
      const destino = sessionStorage.getItem("hf_destino") || PAGINA_DESTINO;
      sessionStorage.removeItem("hf_destino");
      window.location.href = destino;
    } catch (err) {
      mostrarMensaje(err.message, "error");
      boton.disabled = false;
    }
  });
}

function iniciarRegistro() {
  const form = document.getElementById("form-registro");
  const boton = form.querySelector("button[type=submit]");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    limpiarErrores(form);
    const datos = datosDelForm(form);
    const errores = validarRegistro(datos);
    if (Object.keys(errores).length) {
      Object.entries(errores).forEach(([campo, texto]) => ponerError(form, campo, texto));
      return;
    }
    boton.disabled = true;
    try {
      await registrarUsuario(datos);
      mostrarMensaje("Cuenta creada. Te llevamos a iniciar sesión…", "exito");
      setTimeout(() => (window.location.href = "login.html"), 1200);
    } catch (err) {
      mostrarMensaje(err.message, "error");
      boton.disabled = false;
    }
  });
}
