/* ===== Habit Flow · detalle de un mazo (ver, añadir, editar, eliminar tarjetas) ===== */
function iniciarMazo() {
  if (!obtenerSesion()) return;

  const id = new URLSearchParams(window.location.search).get("id");
  const detalle = document.getElementById("detalle");
  const noEncontrado = document.getElementById("no-encontrado");
  const contenedor = document.getElementById("tarjetas");
  const btnEstudiar = document.getElementById("btn-estudiar");
  const btnAnadir = document.getElementById("btn-anadir");
  const dlgRenombrar = document.getElementById("dlg-renombrar");

  function pintar() {
    const mazo = id ? obtenerMazo(id) : null;
    if (!mazo) {
      detalle.hidden = true;
      noEncontrado.hidden = false;
      return;
    }
    noEncontrado.hidden = true;
    detalle.hidden = false;
    document.title = `${mazo.nombre} · Habit Flow`;
    document.getElementById("mazo-nombre").textContent = mazo.nombre;
    const n = mazo.tarjetas.length;
    document.getElementById("mazo-meta").textContent =
      `${n} de ${LIMITE_TARJETAS} tarjetas · Modificado: ${formatearFecha(mazo.modificado)}`;
    btnEstudiar.disabled = n === 0;
    btnAnadir.disabled = n >= LIMITE_TARJETAS;

    contenedor.replaceChildren();
    if (!n) {
      const vacio = document.createElement("p");
      vacio.className = "vacio";
      vacio.textContent = "Este mazo aún no tiene tarjetas. Presiona “Añadir tarjeta” para crear la primera.";
      contenedor.append(vacio);
      return;
    }
    mazo.tarjetas.forEach((t) => contenedor.append(crearFicha(mazo, t)));
  }

  function lado(titulo, html) {
    const caja = document.createElement("div");
    caja.className = "ficha-mini__lado";
    const etiqueta = document.createElement("span");
    etiqueta.className = "ficha-mini__etiqueta";
    etiqueta.textContent = titulo;
    const contenido = document.createElement("div");
    contenido.className = "contenido";
    contenido.innerHTML = limpiarHtml(html); // contenido ya limpio: solo formato permitido
    caja.append(etiqueta, contenido);
    return caja;
  }

  function crearFicha(mazo, t) {
    const ficha = document.createElement("article");
    ficha.className = "ficha-mini";
    ficha.append(lado("Anverso", t.anverso), lado("Reverso", t.reverso));

    if (t.etiquetas && t.etiquetas.length) {
      const etiquetas = document.createElement("p");
      etiquetas.className = "ficha-mini__etiquetas";
      etiquetas.textContent = t.etiquetas.map((e) => `#${e}`).join(" ");
      ficha.append(etiquetas);
    }

    const acciones = document.createElement("div");
    acciones.className = "ficha-mini__acciones";
    const editar = document.createElement("button");
    editar.type = "button";
    editar.className = "guardar";
    editar.textContent = "Editar";
    editar.addEventListener("click", () => abrirEditorTarjeta({ mazoId: mazo.id, tarjeta: t, alCambiar: pintar }));
    const borrar = document.createElement("button");
    borrar.type = "button";
    borrar.className = "guardar";
    borrar.textContent = "Eliminar";
    borrar.addEventListener("click", () => {
      if (!window.confirm("¿Eliminar esta tarjeta? Esta acción no se puede deshacer.")) return;
      eliminarTarjeta(mazo.id, t.id);
      pintar();
    });
    acciones.append(editar, borrar);
    ficha.append(acciones);
    return ficha;
  }

  btnAnadir.addEventListener("click", () => abrirEditorTarjeta({ mazoId: id, alCambiar: pintar }));
  btnEstudiar.addEventListener("click", () => { window.location.href = `estudiar.html?id=${encodeURIComponent(id)}`; });

  document.getElementById("btn-eliminar-mazo").addEventListener("click", () => {
    const mazo = obtenerMazo(id);
    if (!mazo) return;
    const aviso = `¿Eliminar el mazo “${mazo.nombre}” y sus ${mazo.tarjetas.length} tarjetas? Esta acción no se puede deshacer.`;
    if (!window.confirm(aviso)) return;
    eliminarMazo(id);
    window.location.href = "flashcards.html";
  });

  /* Cambiar nombre */
  const msgRenombrar = document.getElementById("mensaje-renombrar");
  document.getElementById("btn-renombrar").addEventListener("click", () => {
    const mazo = obtenerMazo(id);
    if (!mazo) return;
    document.getElementById("nuevo-nombre").value = mazo.nombre;
    msgRenombrar.className = "mensaje";
    dlgRenombrar.showModal();
    document.getElementById("nuevo-nombre").select();
  });
  dlgRenombrar.querySelectorAll("[data-cerrar]").forEach((b) => b.addEventListener("click", () => dlgRenombrar.close()));
  document.getElementById("form-renombrar").addEventListener("submit", (e) => {
    e.preventDefault();
    try {
      renombrarMazo(id, document.getElementById("nuevo-nombre").value);
      dlgRenombrar.close();
      pintar();
    } catch (err) {
      msgRenombrar.textContent = err.message;
      msgRenombrar.className = "mensaje mensaje--visible mensaje--error";
    }
  });

  pintar();
}
