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
      const vacio = document.createElement("p");
      vacio.className = "vacio";
      vacio.textContent = "Aún no tienes exámenes. Genera uno con IA o créalo manualmente.";
      lista.append(vacio);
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
    formIa.reset();
    campoOtra.hidden = true;
    formIa.hidden = false;
    previa.hidden = true;
    mensajeIa("");
    dlgIa.showModal();
    document.getElementById("ia-tema").focus();
  });
  document.getElementById("ia-tema").addEventListener("blur", () => {
    const nombre = document.getElementById("ia-nombre");
    if (!nombre.value.trim()) nombre.value = document.getElementById("ia-tema").value.trim().slice(0, 60);
  });

  formIa.addEventListener("submit", async (e) => {
    e.preventDefault();
    mensajeIa("");
    const tema = document.getElementById("ia-tema").value.trim();
    const nombre = document.getElementById("ia-nombre").value.trim();
    const tipo = document.getElementById("ia-tipo").value;
    const cantidad = selCantidad.value === "otra" ? Number(document.getElementById("ia-otra").value) : Number(selCantidad.value);

    if (!tema) return mensajeIa("Escribe un tema para generar el examen.");
    if (!nombre) return mensajeIa("Escribe un nombre para el examen.");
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
      mensajeIa(err.message);
    }
  });

  pintar();
}
