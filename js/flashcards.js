/* ===== Habit Flow · pantalla principal de Flashcards (lista de mazos, nuevo mazo, crear con IA) ===== */
function iniciarFlashcards() {
  if (!obtenerSesion()) return; // protegerPagina() ya lo está redirigiendo al login

  const listaMazos = document.getElementById("mazos");
  const dlgMazo = document.getElementById("dlg-mazo");
  const formMazo = document.getElementById("form-mazo");
  const dlgIa = document.getElementById("dlg-ia");
  let despuesDeCrearMazo = null;

  /* ---------- Lista de mazos ---------- */
  function pintarMazos() {
    const mazos = mazosOrdenados();
    listaMazos.replaceChildren();
    if (!mazos.length) {
      const vacio = document.createElement("p");
      vacio.className = "vacio";
      vacio.textContent = "Aún no tienes mazos. Crea uno nuevo o genera uno con IA.";
      listaMazos.append(vacio);
      return;
    }
    mazos.forEach((m) => {
      const enlace = document.createElement("a");
      enlace.className = "mazo";
      enlace.href = `mazo.html?id=${encodeURIComponent(m.id)}`;
      const nombre = document.createElement("strong");
      nombre.textContent = m.nombre;
      const cantidad = document.createElement("span");
      cantidad.textContent = m.tarjetas.length === 1 ? "1 tarjeta" : `${m.tarjetas.length} tarjetas`;
      const fecha = document.createElement("span");
      fecha.className = "mazo__fecha";
      fecha.textContent = `Modificado: ${formatearFecha(m.modificado)}`;
      enlace.append(nombre, cantidad, fecha);
      listaMazos.append(enlace);
    });
  }

  /* ---------- Ventanas: cerrar ---------- */
  [dlgMazo, dlgIa].forEach((dlg) => {
    dlg.querySelectorAll("[data-cerrar]").forEach((b) => b.addEventListener("click", () => dlg.close()));
  });

  /* ---------- Nuevo mazo ---------- */
  function mensajeMazo(texto) {
    const caja = document.getElementById("mensaje-mazo");
    caja.textContent = texto;
    caja.className = texto ? "mensaje mensaje--visible mensaje--error" : "mensaje";
  }
  function abrirNuevoMazo(callback = null) {
    despuesDeCrearMazo = callback;
    formMazo.reset();
    mensajeMazo("");
    dlgMazo.showModal();
    document.getElementById("nombre-mazo").focus();
  }
  document.getElementById("btn-mazo").addEventListener("click", () => abrirNuevoMazo());

  formMazo.addEventListener("submit", (e) => {
    e.preventDefault();
    try {
      const mazo = crearMazo({
        nombre: document.getElementById("nombre-mazo").value,
        descripcion: document.getElementById("descripcion-mazo").value,
      });
      dlgMazo.close();
      pintarMazos();
      if (despuesDeCrearMazo) despuesDeCrearMazo(mazo);
      else window.location.href = `mazo.html?id=${encodeURIComponent(mazo.id)}`;
    } catch (err) {
      mensajeMazo(err.message);
    }
  });

  /* ---------- Crear manualmente ---------- */
  document.getElementById("btn-manual").addEventListener("click", () => {
    const mazos = mazosOrdenados();
    const abrir = (mazoId) => abrirEditorTarjeta({ mazoId, alCambiar: pintarMazos });
    if (mazos.length) abrir(mazos[0].id);
    else abrirNuevoMazo((mazo) => abrir(mazo.id)); // primero necesita un mazo
  });

  /* ---------- Crear con IA ---------- */
  const formIa = document.getElementById("form-ia");
  const previa = document.getElementById("ia-previa");
  const listaPrevia = document.getElementById("ia-lista");
  const estadoIa = document.getElementById("ia-estado");
  const botonGenerar = document.getElementById("ia-generar");

  function mensajeIa(texto) {
    const caja = document.getElementById("mensaje-ia");
    caja.textContent = texto;
    caja.className = texto ? "mensaje mensaje--visible mensaje--error" : "mensaje";
  }

  document.getElementById("btn-ia").addEventListener("click", () => {
    formIa.reset();
    formIa.hidden = false;
    previa.hidden = true;
    mensajeIa("");
    dlgIa.showModal();
    document.getElementById("ia-tema").focus();
  });

  // Si el nombre está vacío, sugiere el tema como nombre del mazo
  document.getElementById("ia-tema").addEventListener("blur", () => {
    const nombre = document.getElementById("ia-nombre");
    if (!nombre.value.trim()) nombre.value = document.getElementById("ia-tema").value.trim().slice(0, 60);
  });

  formIa.addEventListener("submit", async (e) => {
    e.preventDefault();
    mensajeIa("");
    const tema = document.getElementById("ia-tema").value.trim();
    const cantidad = Number(document.getElementById("ia-cantidad").value);
    const nombre = document.getElementById("ia-nombre").value.trim();

    if (!tema) return mensajeIa("Escribe un tema para generar las tarjetas.");
    if (!nombre) return mensajeIa("Escribe un nombre para el mazo.");

    botonGenerar.disabled = true;
    estadoIa.classList.add("estado--visible");
    try {
      const resp = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tema, cantidad }),
      });
      const datos = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(datos.error || "No se pudieron generar las tarjetas.");
      mostrarVistaPrevia(nombre, datos.flashcards);
    } catch (err) {
      mensajeIa(err instanceof TypeError
        ? "No se pudo conectar con el servidor. Abre la página desde http://localhost:3000 y revisa que el servidor esté encendido."
        : err.message);
    } finally {
      botonGenerar.disabled = false;
      estadoIa.classList.remove("estado--visible");
    }
  });

  /* Vista previa editable: no se guarda nada hasta confirmar */
  let nombreBorrador = "";

  function mostrarVistaPrevia(nombre, tarjetas) {
    nombreBorrador = nombre;
    listaPrevia.replaceChildren();
    tarjetas.forEach((t) => agregarFilaPrevia(t.pregunta, t.respuesta));
    actualizarResumen();
    formIa.hidden = true;
    previa.hidden = false;
  }

  function actualizarResumen() {
    const n = listaPrevia.children.length;
    document.getElementById("ia-resumen").textContent =
      `Mazo “${nombreBorrador}”: ${n} ${n === 1 ? "tarjeta" : "tarjetas"}. Revisa y edita lo que necesites; el mazo se crea al confirmar.`;
  }

  function agregarFilaPrevia(anverso, reverso) {
    const fila = document.createElement("article");
    fila.className = "previa__tarjeta";

    const campos = document.createElement("div");
    campos.className = "previa__campos";
    const crearCampo = (etiqueta, valor, filas, max) => {
      const label = document.createElement("label");
      label.textContent = etiqueta;
      const area = document.createElement("textarea");
      area.rows = filas;
      area.maxLength = max;
      area.value = valor;
      label.append(area);
      return label;
    };
    campos.append(crearCampo("Anverso", anverso, 2, 300), crearCampo("Reverso", reverso, 3, 600));

    const quitar = document.createElement("button");
    quitar.type = "button";
    quitar.className = "guardar";
    quitar.textContent = "Quitar";
    quitar.addEventListener("click", () => { fila.remove(); actualizarResumen(); });

    fila.append(campos, quitar);
    listaPrevia.append(fila);
  }

  document.getElementById("ia-volver").addEventListener("click", () => {
    previa.hidden = true;
    formIa.hidden = false;
    mensajeIa("");
  });

  document.getElementById("ia-confirmar").addEventListener("click", () => {
    mensajeIa("");
    const tarjetas = [...listaPrevia.children].map((fila) => {
      const [anverso, reverso] = fila.querySelectorAll("textarea");
      return { anverso: anverso.value, reverso: reverso.value };
    });
    if (tarjetas.some((t) => !t.anverso.trim() || !t.reverso.trim())) {
      return mensajeIa("Hay tarjetas con el anverso o el reverso vacío. Complétalas o quítalas.");
    }
    try {
      const mazo = crearMazoConTarjetas(nombreBorrador, tarjetas);
      window.location.href = `mazo.html?id=${encodeURIComponent(mazo.id)}`;
    } catch (err) {
      mensajeIa(err.message);
    }
  });

  pintarMazos();
}
