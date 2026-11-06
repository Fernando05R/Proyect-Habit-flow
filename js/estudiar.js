/* ===== Habit Flow · sesión de estudio =====
   - Las tarjetas salen en orden aleatorio (se barajan al empezar).
   - Al calificar, la tarjeta se repite según el nivel (ver REPETICIONES en mazos.js). */
function iniciarEstudio() {
  if (!obtenerSesion()) return;

  const id = new URLSearchParams(window.location.search).get("id");
  const mazo = id ? obtenerMazo(id) : null;
  const vacio = document.getElementById("estudio-vacio");
  const estudio = document.getElementById("estudio");
  const resumen = document.getElementById("resumen");

  if (!mazo || !mazo.tarjetas.length) { vacio.hidden = false; return; }

  const enlaceMazo = `mazo.html?id=${encodeURIComponent(mazo.id)}`;
  document.getElementById("volver").href = enlaceMazo;
  document.getElementById("volver-mazo").href = enlaceMazo;
  document.title = `Estudiar: ${mazo.nombre} · Habit Flow`;

  const tarjetas = new Map(mazo.tarjetas.map((t) => [t.id, t]));
  const ficha = document.getElementById("ficha");
  const frente = document.getElementById("cara-frente");
  const dorso = document.getElementById("cara-dorso");
  const pista = document.getElementById("pista");
  const botones = [...document.querySelectorAll(".calif")];

  let sesion = null;
  let revelada = false;

  function textoRepeticiones(n) {
    if (n <= 0) return "Ya la sé";
    return n === 1 ? "Se repite 1 vez más" : `Se repite ${n} veces más`;
  }

  function empezar() {
    sesion = crearSesionEstudio(mazo.tarjetas.map((t) => t.id)); // se barajan aquí
    resumen.hidden = true;
    estudio.hidden = false;
    mostrarTarjeta();
  }

  function mostrarTarjeta() {
    const item = tarjetaActual(sesion);
    if (!item) return terminar();
    const t = tarjetas.get(item.id);

    // Cambia de tarjeta sin animación, para que nunca se vea la respuesta de la siguiente
    ficha.classList.add("sin-transicion");
    ficha.classList.remove("volteada");
    frente.innerHTML = limpiarHtml(t.anverso);
    dorso.innerHTML = limpiarHtml(t.reverso);
    void ficha.offsetWidth;
    requestAnimationFrame(() => ficha.classList.remove("sin-transicion"));

    revelada = false;
    ficha.setAttribute("aria-label", "Tarjeta. Presiona para voltearla.");
    pista.textContent = "Toca la tarjeta o presiona Espacio para ver la respuesta.";
    botones.forEach((b) => {
      b.disabled = true;
      b.querySelector("span").textContent = textoRepeticiones(restantesTras(item, b.dataset.nivel));
    });
    actualizarProgreso();
    ficha.focus({ preventScroll: true });
  }

  function actualizarProgreso() {
    document.getElementById("progreso").textContent =
      `Aprendidas ${sesion.aprendidas} de ${sesion.total} · En cola: ${sesion.cola.length}`;
    document.getElementById("barra-progreso").style.width = `${(sesion.aprendidas / sesion.total) * 100}%`;
  }

  function voltear() {
    const volteada = ficha.classList.toggle("volteada");
    if (!revelada) {
      revelada = true;
      botones.forEach((b) => { b.disabled = false; });
    }
    pista.textContent = volteada
      ? "Elige qué tan bien la supiste (o presiona 1, 2, 3 o 4)."
      : "Presiona de nuevo para ver la respuesta.";
  }

  function calificar(nivel) {
    if (!revelada) return;
    calificarTarjeta(sesion, nivel);
    mostrarTarjeta();
  }

  function terminar() {
    estudio.hidden = true;
    resumen.hidden = false;
    const completo = sesion.aprendidas === sesion.total;
    document.getElementById("resumen-titulo").textContent = completo ? "¡Mazo completado!" : "Sesión terminada";
    document.getElementById("resumen-texto").textContent =
      `Aprendiste ${sesion.aprendidas} de ${sesion.total} tarjetas en ${sesion.calificaciones} repasos.`;
    const nombres = { nosupe: "No supe", dificil: "Difícil", medio: "Medio", facil: "Fácil" };
    const lista = document.getElementById("resumen-lista");
    lista.replaceChildren();
    Object.entries(nombres).forEach(([nivel, nombre]) => {
      const li = document.createElement("li");
      li.textContent = `${nombre}: ${sesion.conteo[nivel]}`;
      lista.append(li);
    });
  }

  ficha.addEventListener("click", voltear);
  ficha.addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); voltear(); }
  });
  botones.forEach((b) => b.addEventListener("click", () => calificar(b.dataset.nivel)));
  document.addEventListener("keydown", (e) => {
    if (estudio.hidden || e.target.closest("button, input, textarea")) return;
    const niveles = { 1: "nosupe", 2: "dificil", 3: "medio", 4: "facil" };
    if (niveles[e.key]) calificar(niveles[e.key]);
  });
  document.getElementById("terminar").addEventListener("click", terminar);
  document.getElementById("otra-vez").addEventListener("click", empezar);

  empezar();
}
