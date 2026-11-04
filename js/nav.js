/* ===== Habit Flow · barra de navegación compartida =====
   Se usa en todas las páginas con: <header id="barra"></header> y pintarBarra(); */
function pintarBarra() {
  const sesion = obtenerSesion();
  const actual = location.pathname.split("/").pop() || "index.html";

  const enlaces = [
    ["index.html", "Inicio"],
    ["metodos.html", "Métodos de Estudio"],
    ["rutinas.html", "Rutinas de Ejercicios"],
    ["comunidad.html", "Comunidad"],
  ];
  if (sesion) enlaces.splice(1, 0, ["dashboard.html", "Dashboard"]);

  const links = enlaces
    .map(([href, texto]) => `<a href="${href}"${href === actual ? ' aria-current="page"' : ""}>${texto}</a>`)
    .join("");

  const acciones = sesion
    ? `<span class="barra__usuario"></span>
       <button class="boton boton--auto boton--chico boton--contorno" id="btn-salir" type="button">Cerrar sesión</button>`
    : `<a class="boton boton--auto boton--chico boton--contorno" href="login.html">Iniciar Sesión</a>
       <a class="boton boton--auto boton--chico boton--negro" href="registro.html">Crear Cuenta</a>`;

  const barra = document.getElementById("barra");
  barra.className = "barra";
  barra.innerHTML = `
    <div class="barra__interior">
      <a class="marca" href="index.html">HABIT FLOW</a>
      <nav class="barra__enlaces" aria-label="Principal">${links}</nav>
      <div class="barra__acciones">${acciones}</div>
    </div>`;

  if (sesion) {
    barra.querySelector(".barra__usuario").textContent = sesion.nombre; // textContent evita inyección de HTML
    document.getElementById("btn-salir").addEventListener("click", cerrarSesion);
  }
}
