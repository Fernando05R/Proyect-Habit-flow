/* ===== Habit Flow · flashcards =====
   Pide las tarjetas al servidor (/api/flashcards), las muestra y guarda las favoritas.
   Todo el texto de la IA se inserta con textContent para que nunca se interprete como HTML. */
function iniciarFlashcards() {
  const sesion = obtenerSesion();
  if (!sesion) return; // protegerPagina() ya lo está redirigiendo al login

  const CLAVE_FAVORITAS = `hf_favoritas_${sesion.id}`; // cada usuario guarda las suyas (versión de prueba)
  const form = document.getElementById("form-flashcards");
  const campoTema = document.getElementById("tema");
  const botonGenerar = document.getElementById("btn-generar");
  const estado = document.getElementById("estado");
  const resultado = document.getElementById("resultado");
  const contenedor = document.getElementById("tarjetas");
  const listaFavoritas = document.getElementById("favoritas");

  /* ---------- Favoritas ---------- */
  const llave = (tema, pregunta) => `${tema}||${pregunta}`;

  function leerFavoritas() {
    try { return JSON.parse(localStorage.getItem(CLAVE_FAVORITAS)) || []; }
    catch { return []; }
  }
  function guardarFavoritas(lista) {
    localStorage.setItem(CLAVE_FAVORITAS, JSON.stringify(lista));
  }
  function esFavorita(tema, pregunta) {
    return leerFavoritas().some((f) => llave(f.tema, f.pregunta) === llave(tema, pregunta));
  }
  function alternarFavorita(tarjeta) {
    const lista = leerFavoritas();
    const k = llave(tarjeta.tema, tarjeta.pregunta);
    const existe = lista.some((f) => llave(f.tema, f.pregunta) === k);
    guardarFavoritas(existe ? lista.filter((f) => llave(f.tema, f.pregunta) !== k) : [...lista, tarjeta]);
    pintarFavoritas();
    return !existe;
  }

  function pintarFavoritas() {
    const lista = leerFavoritas();
    listaFavoritas.replaceChildren();
    if (!lista.length) {
      const vacio = document.createElement("p");
      vacio.className = "vacio";
      vacio.textContent = "Aún no tienes favoritas. Toca “Guardar” en una tarjeta para verla aquí.";
      listaFavoritas.append(vacio);
      return;
    }
    lista.forEach((f) => {
      const fila = document.createElement("article");
      fila.className = "favorita";
      const texto = document.createElement("div");
      const tema = document.createElement("p"); tema.className = "favorita__tema"; tema.textContent = f.tema;
      const preg = document.createElement("p"); preg.className = "favorita__pregunta"; preg.textContent = f.pregunta;
      const resp = document.createElement("p"); resp.textContent = f.respuesta;
      texto.append(tema, preg, resp);

      const quitar = document.createElement("button");
      quitar.type = "button";
      quitar.className = "guardar";
      quitar.textContent = "Quitar";
      quitar.addEventListener("click", () => {
        guardarFavoritas(leerFavoritas().filter((x) => llave(x.tema, x.pregunta) !== llave(f.tema, f.pregunta)));
        pintarFavoritas();
        // actualiza el botón "Guardar" de las tarjetas que estén en pantalla
        contenedor.querySelectorAll(".guardar").forEach((b) => {
          if (b.dataset.llave === llave(f.tema, f.pregunta)) {
            b.setAttribute("aria-pressed", "false");
            b.textContent = "Guardar";
          }
        });
      });
      fila.append(texto, quitar);
      listaFavoritas.append(fila);
    });
  }

  /* ---------- Tarjetas ---------- */
  function crearTarjeta(tema, t) {
    const caja = document.createElement("article");
    caja.className = "flashcard";

    const flip = document.createElement("button");
    flip.type = "button";
    flip.className = "flip";
    flip.setAttribute("aria-pressed", "false");
    flip.setAttribute("aria-label", "Voltear tarjeta");

    const frente = document.createElement("span");
    frente.className = "cara cara--frente";
    frente.textContent = t.pregunta;
    const dorso = document.createElement("span");
    dorso.className = "cara cara--dorso";
    dorso.textContent = t.respuesta;
    dorso.setAttribute("aria-hidden", "true");
    flip.append(frente, dorso);

    flip.addEventListener("click", () => {
      const volteada = flip.classList.toggle("volteada");
      flip.setAttribute("aria-pressed", String(volteada));
      frente.setAttribute("aria-hidden", String(volteada));
      dorso.setAttribute("aria-hidden", String(!volteada));
    });

    const guardar = document.createElement("button");
    guardar.type = "button";
    guardar.className = "guardar";
    guardar.dataset.llave = llave(tema, t.pregunta);
    const marcar = (si) => {
      guardar.setAttribute("aria-pressed", String(si));
      guardar.textContent = si ? "Guardada" : "Guardar";
    };
    marcar(esFavorita(tema, t.pregunta));
    guardar.addEventListener("click", () => marcar(alternarFavorita({ tema, pregunta: t.pregunta, respuesta: t.respuesta })));

    caja.append(flip, guardar);
    return caja;
  }

  /* ---------- Mensajes ---------- */
  function mostrarError(texto) {
    const caja = document.getElementById("mensaje");
    caja.textContent = texto;
    caja.className = "mensaje mensaje--visible mensaje--error";
  }
  function limpiarMensajes() {
    const caja = document.getElementById("mensaje");
    caja.className = "mensaje";
    caja.textContent = "";
    campoTema.closest(".campo").classList.remove("campo--error");
    form.querySelector('[data-error-para="tema"]').textContent = "";
  }

  /* ---------- Generar ---------- */
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    limpiarMensajes();

    const tema = campoTema.value.trim();
    if (!tema) {
      campoTema.closest(".campo").classList.add("campo--error");
      form.querySelector('[data-error-para="tema"]').textContent = "Escribe un tema para generar las tarjetas.";
      return;
    }

    botonGenerar.disabled = true;
    estado.classList.add("estado--visible");
    resultado.hidden = true;

    try {
      const resp = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tema }),
      });
      const datos = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(datos.error || "No se pudieron generar las tarjetas.");

      contenedor.replaceChildren(...datos.flashcards.map((t) => crearTarjeta(datos.tema, t)));
      document.getElementById("titulo-resultado").textContent = `Tarjetas sobre: ${datos.tema}`;
      resultado.hidden = false;
    } catch (err) {
      const sinServidor = err instanceof TypeError; // fetch falla así cuando no hay servidor
      mostrarError(sinServidor
        ? "No se pudo conectar con el servidor. Abre la página desde http://localhost:3000 y revisa que el servidor esté encendido."
        : err.message);
    } finally {
      botonGenerar.disabled = false;
      estado.classList.remove("estado--visible");
    }
  });

  pintarFavoritas();
}
