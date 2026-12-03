/* ===== Habit Flow · lista de exámenes, nuevo examen y crear con IA ===== */
function iniciarCuestionarios() {
  if (!obtenerSesion()) return;

  const lista = document.getElementById("examenes");
  const dlgExamen = document.getElementById("dlg-examen");
  const dlgIa = document.getElementById("dlg-ia");
  const ir = (id) => { window.location.href = `examen.html?id=${encodeURIComponent(id)}`; };

  function pintar() {
    const examenes = examenesOrdenados();
    lista.replaceChildren();
    if (!examenes.length) {
      pintarVacio(lista, {
        dibujo: "examenes",
        titulo: "Aquí van a vivir tus exámenes",
        texto: "Practica con preguntas de opción múltiple y abiertas, y recibe una calificación del 0 al 10 cada vez que lo resuelvas.",
        accion: { texto: "Crear mi primer examen con IA", alTocar: () => document.getElementById("btn-ia").click() },
      });
      return;
    }
    examenes.forEach((e) => {
      const a = document.createElement("a");
      a.className = "mazo mazo--examen";
      a.href = `examen.html?id=${encodeURIComponent(e.id)}`;
      const nombre = document.createElement("strong");
      nombre.textContent = e.nombre;
      const n = e.preguntas.length;
      const cuenta = document.createElement("span");
      cuenta.textContent = n === 1 ? "1 pregunta" : `${n} preguntas`;
      const res = resumenIntentos(e);
      const notas = document.createElement("span");
      notas.textContent = res ? `Último: ${res.ultimo} · Mejor: ${res.mejor}` : "Sin intentos todavía";
      const fecha = document.createElement("span");
      fecha.className = "mazo__fecha";
      fecha.textContent = `Modificado: ${fechaExamen(e.modificado)}`;
      a.append(nombre, cuenta, notas, fecha);
      lista.append(a);
    });
  }

  [dlgExamen, dlgIa].forEach((d) => d.querySelectorAll("[data-cerrar]").forEach((b) => b.addEventListener("click", () => d.close())));

  /* ---------- Crear manualmente ---------- */
  const msgExamen = document.getElementById("mensaje-examen");
  document.getElementById("btn-manual").addEventListener("click", () => {
    document.getElementById("form-examen").reset();
    msgExamen.className = "mensaje";
    dlgExamen.showModal();
    document.getElementById("nombre-examen").focus();
  });
  document.getElementById("form-examen").addEventListener("submit", (e) => {
    e.preventDefault();
    try {
      ir(crearExamen({ nombre: document.getElementById("nombre-examen").value }).id);
    } catch (err) {
      if (manejarErrorDeCupo(err)) { dlgExamen.close(); return; }
      msgExamen.textContent = err.message;
      msgExamen.className = "mensaje mensaje--visible mensaje--error";
    }
  });

  /* ---------- Crear con IA ---------- */
  const formIa = document.getElementById("form-ia");
  const previa = document.getElementById("ia-previa");
  const listaPrevia = document.getElementById("ia-lista");
  const estado = document.getElementById("ia-estado");
  const botonGenerar = document.getElementById("ia-generar");
  const selCantidad = document.getElementById("ia-cantidad");
  const campoOtra = document.getElementById("campo-otra");
  let nombreBorrador = "";
  let formularios = [];

  function mensajeIa(texto) {
    const caja = document.getElementById("mensaje-ia");
    caja.textContent = texto;
    caja.className = texto ? "mensaje mensaje--visible mensaje--error" : "mensaje";
  }
  selCantidad.addEventListener("change", () => { campoOtra.hidden = selCantidad.value !== "otra"; });

  document.getElementById("btn-ia").addEventListener("click", () => {
    if (!puedeUsarIA("examenes")) {
      return mostrarMuroRegistro("En la prueba puedes generar un examen con IA. Crea tu cuenta para usarla sin límite.");
    }
    formIa.reset();
    campoOtra.hidden = true;
    formIa.hidden = false;
    previa.hidden = true;
    mensajeIa("");
    dlgIa.showModal();
    document.getElementById("ia-tema").focus();
  });
  /* El tema se sugiere como nombre, pero va de marcador de posición y no se
     escribe dentro del campo: rellenarlo al salir del tema dejaba el cursor
     del usuario a media palabra y lo escrito se insertaba en medio. */
  document.getElementById("ia-tema").addEventListener("input", (e) => {
    const sugerido = e.target.value.trim().slice(0, 60);
    document.getElementById("ia-nombre").placeholder = sugerido || "El mismo que el tema";
  });

  formIa.addEventListener("submit", async (e) => {
    e.preventDefault();
    mensajeIa("");
    const tema = document.getElementById("ia-tema").value.trim();
    const tipo = document.getElementById("ia-tipo").value;
    const cantidad = selCantidad.value === "otra" ? Number(document.getElementById("ia-otra").value) : Number(selCantidad.value);

    if (!tema) return mensajeIa("Escribe un tema para generar el examen.");
    // sin nombre, el examen se llama como el tema
    const nombre = document.getElementById("ia-nombre").value.trim() || tema.slice(0, 60);
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > LIMITE_PREGUNTAS) {
      return mensajeIa(`La cantidad debe ser un número entero entre 1 y ${LIMITE_PREGUNTAS}.`);
    }

    botonGenerar.disabled = true;
    estado.classList.add("estado--visible");
    try {
      const resp = await fetch("/api/examen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tema, cantidad, tipo }),
      });
      const datos = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(datos.error || "No se pudo generar el examen.");
      registrarUsoIA("examenes"); // la llamada ya se hizo, se cuenta aunque no confirme
      mostrarVistaPrevia(nombre, datos.preguntas);
    } catch (err) {
      mensajeIa(err instanceof TypeError
        ? "No se pudo conectar con el servidor. Abre la página desde http://localhost:3000 y revisa que el servidor esté encendido."
        : err.message);
    } finally {
      botonGenerar.disabled = false;
      estado.classList.remove("estado--visible");
    }
  });

  /* Vista previa editable: no se guarda nada hasta confirmar */
  function actualizarResumen() {
    const n = formularios.length;
    document.getElementById("ia-resumen").textContent =
      `Examen “${nombreBorrador}”: ${n} ${n === 1 ? "pregunta" : "preguntas"}. Revisa y edita lo que necesites; el examen se crea al confirmar.`;
  }
  function mostrarVistaPrevia(nombre, preguntas) {
    nombreBorrador = nombre;
    listaPrevia.replaceChildren();
    formularios = [];
    preguntas.forEach((p, i) => {
      const f = crearFormularioPregunta(p);
      const fila = document.createElement("article");
      fila.className = "previa__tarjeta previa__tarjeta--pregunta";
      const titulo = document.createElement("strong");
      titulo.textContent = `Pregunta ${i + 1}`;
      const quitar = document.createElement("button");
      quitar.type = "button"; quitar.className = "guardar"; quitar.textContent = "Quitar";
      const item = { f, fila };
      quitar.addEventListener("click", () => {
        fila.remove();
        formularios = formularios.filter((x) => x !== item);
        actualizarResumen();
      });
      const cab = document.createElement("div");
      cab.className = "previa__cab";
      cab.append(titulo, quitar);
      fila.append(cab, f.el);
      listaPrevia.append(fila);
      formularios.push(item);
    });
    actualizarResumen();
    formIa.hidden = true;
    previa.hidden = false;
  }
  document.getElementById("ia-volver").addEventListener("click", () => { previa.hidden = true; formIa.hidden = false; mensajeIa(""); });

  document.getElementById("ia-confirmar").addEventListener("click", () => {
    mensajeIa("");
    try {
      const preguntas = formularios.map(({ f }, i) => {
        try { return f.leer(); } catch (err) { throw new Error(`Pregunta ${i + 1}: ${err.message}`); }
      });
      ir(crearExamenConPreguntas(nombreBorrador, preguntas).id);
    } catch (err) {
      if (manejarErrorDeCupo(err)) { dlgIa.close(); return; }
      mensajeIa(err.message);
    }
  });

  pintar();
}