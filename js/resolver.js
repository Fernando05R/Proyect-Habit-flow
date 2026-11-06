/* ===== Habit Flow · resolver un examen =====
   Una pregunta por pantalla. Preguntas y opciones se barajan en cada intento.
   El intento se guarda solo al terminar. */
function iniciarResolver() {
  if (!obtenerSesion()) return;
  const id = new URLSearchParams(window.location.search).get("id");
  const examen = id ? obtenerExamen(id) : null;
  if (!examen || !examen.preguntas.length) { document.getElementById("no-encontrado").hidden = false; return; }

  const $ = (x) => document.getElementById(x);
  const vista = $("pregunta-vista");
  const resultado = $("resultado");
  const enlaceExamen = `examen.html?id=${encodeURIComponent(examen.id)}`;
  $("volver-examen").href = enlaceExamen;
  $("salir").addEventListener("click", (e) => {
    if (intento && intento.indice < intento.preguntas.length && !confirm("Si sales ahora, este intento no se guardará. ¿Salir?")) e.preventDefault();
  });
  document.title = `${examen.nombre} · Habit Flow`;

  let intento = null;

  function empezar() {
    intento = {
      preguntas: mezclarLista(examen.preguntas).map((p) => {
        if (p.tipo !== "multiple") return p;
        const orden = mezclarLista([0, 1, 2, 3]); // orden de las opciones en pantalla
        return { ...p, orden };
      }),
      indice: 0, detalle: [], respondida: false, ocupado: false,
    };
    resultado.hidden = true;
    vista.hidden = false;
    mostrar();
  }

  function mostrar() {
    const p = intento.preguntas[intento.indice];
    const total = intento.preguntas.length;
    intento.respondida = false;
    $("progreso-texto").textContent = `Pregunta ${intento.indice + 1} de ${total}`;
    $("barra-progreso").style.width = `${(intento.indice / total) * 100}%`;
    $("enunciado").textContent = p.enunciado;
    $("retro").hidden = true;
    $("autoevaluar").hidden = true;
    $("siguiente").hidden = true;
    $("estado-eval").classList.remove("estado--visible");

    const multiple = p.tipo === "multiple";
    $("bloque-multiple").hidden = !multiple;
    $("bloque-abierta").hidden = multiple;
    if (multiple) {
      const cont = $("bloque-multiple");
      cont.replaceChildren();
      p.orden.forEach((original) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "opcion"; b.textContent = p.opciones[original];
        b.dataset.original = String(original);
        b.addEventListener("click", () => responderMultiple(p, original));
        cont.append(b);
      });
      cont.querySelector("button").focus({ preventScroll: true });
    } else {
      $("resp-abierta").value = "";
      $("resp-abierta").disabled = false;
      $("enviar-abierta").disabled = false;
      $("resp-abierta").focus({ preventScroll: true });
    }
  }

  function registrar(p, veredicto, respuestaUsuario, respuestaCorrecta, explicacion) {
    intento.respondida = true;
    intento.detalle.push({
      enunciado: p.enunciado, tipo: p.tipo, veredicto,
      respuesta_usuario: respuestaUsuario, respuesta_correcta: respuestaCorrecta, explicacion: explicacion || "",
    });
    const ult = intento.indice === intento.preguntas.length - 1;
    $("siguiente").textContent = ult ? "Ver resultado" : "Siguiente";
  }

  function mostrarRetro(veredicto, correcta, explicacion) {
    const retro = $("retro");
    retro.className = `retro retro--${veredicto}`;
    $("retro-titulo").textContent = ETIQUETAS_VEREDICTO[veredicto] === "Correcta" ? "¡Correcta!" : veredicto === "parcial" ? "Parcialmente correcta (0.5 puntos)" : "Incorrecta";
    $("retro-correcta").textContent = `Respuesta correcta: ${correcta}`;
    $("retro-explicacion").textContent = explicacion ? `Explicación: ${explicacion}` : "";
    $("retro-explicacion").hidden = !explicacion;
    retro.hidden = false;
    $("siguiente").hidden = false;
    $("siguiente").focus({ preventScroll: true });
    retro.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function responderMultiple(p, elegida) {
    if (intento.respondida) return;
    const ok = elegida === p.correcta;
    document.querySelectorAll("#bloque-multiple .opcion").forEach((b) => {
      b.disabled = true;
      const o = Number(b.dataset.original);
      if (o === p.correcta) b.classList.add("opcion--correcta");
      else if (o === elegida) b.classList.add("opcion--incorrecta");
    });
    const veredicto = ok ? "correcta" : "incorrecta";
    registrar(p, veredicto, p.opciones[elegida], p.opciones[p.correcta], p.explicacion);
    mostrarRetro(veredicto, p.opciones[p.correcta], p.explicacion);
  }

  async function enviarAbierta() {
    if (intento.respondida || intento.ocupado) return;
    const p = intento.preguntas[intento.indice];
    const texto = $("resp-abierta").value.trim();
    if (!texto) { $("resp-abierta").focus(); return; } // no se puede avanzar sin responder
    intento.ocupado = true;
    $("enviar-abierta").disabled = true;
    $("resp-abierta").disabled = true;
    $("estado-eval").classList.add("estado--visible");
    try {
      const resp = await fetch("/api/evaluar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pregunta: p.enunciado, respuesta_modelo: p.respuesta_modelo, respuesta_usuario: texto }),
      });
      const datos = await resp.json().catch(() => ({}));
      if (!resp.ok || !["correcta", "parcial", "incorrecta"].includes(datos.veredicto)) throw new Error("fallo");
      registrar(p, datos.veredicto, texto, p.respuesta_modelo, datos.explicacion);
      mostrarRetro(datos.veredicto, p.respuesta_modelo, datos.explicacion);
    } catch {
      // Plan B: mostrar la respuesta modelo y dejar que el usuario se califique
      intento.fallback = { p, texto };
      const retro = $("retro");
      retro.className = "retro";
      $("retro-titulo").textContent = "No pudimos evaluar tu respuesta con la IA";
      $("retro-correcta").textContent = `Respuesta modelo: ${p.respuesta_modelo}`;
      $("retro-explicacion").textContent = "Compárala con la tuya y dinos cómo te fue.";
      $("retro-explicacion").hidden = false;
      $("autoevaluar").hidden = false;
      retro.hidden = false;
    } finally {
      intento.ocupado = false;
      $("estado-eval").classList.remove("estado--visible");
    }
  }

  document.querySelectorAll("[data-auto]").forEach((b) => b.addEventListener("click", () => {
    if (intento.respondida || !intento.fallback) return;
    const { p, texto } = intento.fallback;
    intento.fallback = null;
    registrar(p, b.dataset.auto, texto, p.respuesta_modelo, "");
    $("autoevaluar").hidden = true;
    mostrarRetro(b.dataset.auto, p.respuesta_modelo, "");
  }));

  $("enviar-abierta").addEventListener("click", enviarAbierta);
  $("resp-abierta").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); enviarAbierta(); }
  });

  $("siguiente").addEventListener("click", () => {
    if (!intento.respondida) return; // no se avanza sin responder
    intento.indice += 1;
    if (intento.indice >= intento.preguntas.length) terminar(); else mostrar();
  });

  function terminar() {
    const res = calcularResultado(intento.detalle.map((d) => d.veredicto));
    guardarIntento(examen.id, { ...res, detalle: intento.detalle });
    vista.hidden = true;
    resultado.hidden = false;
    $("res-titulo").textContent = res.nota >= 6 ? "¡Buen trabajo!" : "Sigue practicando";
    $("res-nota").textContent = `${res.nota} / 10`;
    const cifras = $("res-cifras");
    cifras.replaceChildren();
    [`Aciertos: ${res.correctas}`, `Parciales: ${res.parciales}`, `Errores: ${res.incorrectas}`, `Total: ${res.total}`].forEach((t) => {
      const s = document.createElement("span"); s.textContent = t; cifras.append(s);
    });
    pintarRevision($("res-revision"), intento.detalle);
    intento.indice = intento.preguntas.length; // marca el intento como terminado
    window.scrollTo(0, 0);
  }

  $("reintentar").addEventListener("click", empezar);
  empezar();
}
