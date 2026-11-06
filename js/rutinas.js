/* ===== Habit Flow · rutinas de ejercicio: cuestionario, semana, tarjetas, temporizador y seguimiento ===== */

/* ---------- Temporizador de descanso ---------- */
function crearTemporizador(panel) {
  const porId = (id) => panel.querySelector(id);
  const etiqueta = porId("#tmp-etiqueta"), tiempo = porId("#tmp-tiempo"), fin = porId("#tmp-fin");
  const botonPrincipal = porId("#tmp-iniciar");
  let total = 0, restante = 0, finEn = 0, intervalo = null, corriendo = false;

  function pintar() {
    const m = String(Math.floor(restante / 60)).padStart(2, "0"), s = String(restante % 60).padStart(2, "0");
    tiempo.textContent = `${m}:${s}`;
  }
  function detener() { clearInterval(intervalo); intervalo = null; corriendo = false; }
  function avisarFin() {
    panel.classList.add("rut-temporizador--fin");
    fin.textContent = "¡Descanso terminado! Sigue con la siguiente serie.";
    botonPrincipal.textContent = "Iniciar descanso";
    try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch { /* sin vibración */ }
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio) {
        const ctx = new Audio(), osc = ctx.createOscillator(), gan = ctx.createGain();
        osc.connect(gan); gan.connect(ctx.destination);
        gan.gain.value = 0.08; osc.frequency.value = 880;
        osc.start(); osc.stop(ctx.currentTime + 0.35);
      }
    } catch { /* sin sonido */ }
  }
  function tick() {
    restante = Math.max(0, Math.ceil((finEn - Date.now()) / 1000));
    pintar();
    if (restante <= 0) { detener(); avisarFin(); }
  }
  function alternar() {
    if (corriendo) { // pausar
      tick(); detener();
      botonPrincipal.textContent = "Continuar";
      return;
    }
    if (restante <= 0) restante = total;
    panel.classList.remove("rut-temporizador--fin");
    fin.textContent = "";
    finEn = Date.now() + restante * 1000;
    corriendo = true;
    intervalo = setInterval(tick, 250);
    botonPrincipal.textContent = "Pausar";
  }
  function reiniciar() {
    detener();
    restante = total;
    panel.classList.remove("rut-temporizador--fin");
    fin.textContent = "";
    botonPrincipal.textContent = "Iniciar descanso";
    pintar();
  }
  function cerrar() {
    detener();
    panel.hidden = true;
    document.body.classList.remove("con-temporizador");
  }
  function abrir(segundos, nombre) {
    detener();
    total = restante = segundos;
    etiqueta.textContent = `Descanso: ${nombre}`;
    panel.hidden = false;
    document.body.classList.add("con-temporizador");
    reiniciar();
  }
  botonPrincipal.addEventListener("click", alternar);
  porId("#tmp-reiniciar").addEventListener("click", reiniciar);
  porId("#tmp-cerrar").addEventListener("click", cerrar);
  return { abrir, alternar, reiniciar, cerrar, estado: () => ({ total, restante, corriendo }) };
}

/* ---------- Pantalla de rutinas ---------- */
function iniciarRutinas() {
  const sesionUsuario = obtenerSesion();
  if (!sesionUsuario) return;

  const CLAVE_CONFIG = `hf_rutina_${sesionUsuario.id}`;
  const CLAVE_PROGRESO = `hf_rutina_progreso_${sesionUsuario.id}`;
  const $ = (id) => document.getElementById(id);
  const crear = (tag, clase, texto) => {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    return e;
  };

  /* ----- datos guardados (por usuario, en el navegador) ----- */
  function leerConfig() {
    try {
      const c = JSON.parse(localStorage.getItem(CLAVE_CONFIG));
      if (!c || !c.perfil || !c.cuestionario) return null;
      validarPerfil(c.perfil);
      return c;
    } catch { return null; }
  }
  function guardarConfig(c) { localStorage.setItem(CLAVE_CONFIG, JSON.stringify(c)); }
  function leerProgreso() {
    try { const p = JSON.parse(localStorage.getItem(CLAVE_PROGRESO)); return Array.isArray(p) ? p : []; }
    catch { return []; }
  }
  function guardarProgreso(lista) { localStorage.setItem(CLAVE_PROGRESO, JSON.stringify(lista)); }

  const vistaForm = $("vista-form"), vistaPlan = $("vista-plan");
  const temporizador = crearTemporizador($("temporizador"));
  let config = leerConfig();
  let plan = null;
  let diaSel = indiceDiaHoy();

  /* ================= CUESTIONARIO ================= */
  const contEquipo = $("equipo");
  EQUIPOS.forEach((nombre) => {
    const l = crear("label");
    const i = crear("input"); i.type = "checkbox"; i.value = nombre;
    l.append(i, crear("span", "", nombre));
    contEquipo.append(l);
  });
  const radios = (nombre) => [...document.querySelectorAll(`input[name="${nombre}"]`)];
  const valorRadio = (nombre) => (radios(nombre).find((r) => r.checked) || {}).value || "";
  const marcarRadio = (nombre, valor) => radios(nombre).forEach((r) => { r.checked = r.value === String(valor); });

  radios("molestias").forEach((r) => r.addEventListener("change", () => { $("campo-molestias").hidden = valorRadio("molestias") !== "si"; }));

  function mensajeForm(texto) {
    const caja = $("mensaje-form");
    caja.textContent = texto;
    caja.className = texto ? "mensaje mensaje--visible mensaje--error" : "mensaje";
    if (texto) caja.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  function mostrarFormulario() {
    vistaPlan.hidden = true;
    vistaForm.hidden = false;
    mensajeForm("");
    $("cancelar-form").hidden = !config;
    if (config) {
      const { perfil, cuestionario: q } = config;
      $("edad").value = perfil.edad; $("peso").value = perfil.peso; $("altura").value = perfil.altura; $("sexo").value = perfil.sexo;
      $("experiencia").value = q.experiencia; $("frecuencia").value = q.frecuencia; $("lugar").value = q.lugar || "casa";
      marcarRadio("dias", q.dias); marcarRadio("duracion", q.duracion); marcarRadio("intensidad", q.intensidad);
      contEquipo.querySelectorAll("input").forEach((i) => { i.checked = (q.equipo || []).includes(i.value); });
      marcarRadio("molestias", q.molestias.hay ? "si" : "no");
      $("molestias-texto").value = q.molestias.texto || "";
      $("campo-molestias").hidden = !q.molestias.hay;
    }
  }

  $("form-rutina").addEventListener("submit", (e) => {
    e.preventDefault();
    try {
      const perfil = validarPerfil({ edad: $("edad").value, peso: $("peso").value, altura: $("altura").value, sexo: $("sexo").value });
      const experiencia = $("experiencia").value, frecuencia = $("frecuencia").value;
      const nivel = clasificarNivel({ experiencia, frecuencia, edad: perfil.edad }); // lanza error si falta responder
      const lugar = $("lugar").value;
      if (!["casa", "gimnasio"].includes(lugar)) throw new Error("Elige dónde vas a entrenar.");
      const dias = Number(valorRadio("dias")), duracion = valorRadio("duracion"), intensidad = valorRadio("intensidad");
      if (![3, 5, 7].includes(dias)) throw new Error("Elige cuántos días puedes entrenar.");
      if (!duracion) throw new Error("Elige cuánto tiempo tienes por sesión.");
      if (!intensidad) throw new Error("Elige la intensidad que prefieres.");
      const molestia = valorRadio("molestias");
      if (!molestia) throw new Error("Cuéntanos si tienes molestias o lesiones (puedes responder que no).");
      const texto = $("molestias-texto").value.trim().slice(0, 300);
      if (molestia === "si" && !texto) throw new Error("Describe brevemente tu molestia o condición.");
      const equipo = [...contEquipo.querySelectorAll("input:checked")].map((i) => i.value);

      config = {
        perfil, nivel, actualizado: new Date().toISOString(),
        cuestionario: { experiencia, frecuencia, lugar, dias, duracion, intensidad, equipo, molestias: { hay: molestia === "si", texto: molestia === "si" ? texto : "" } },
      };
      guardarConfig(config);
      mostrarPlan();
    } catch (err) {
      mensajeForm(err.message);
    }
  });
  $("cancelar-form").addEventListener("click", () => mostrarPlan());
  $("editar-datos").addEventListener("click", () => { temporizador.cerrar(); mostrarFormulario(); });

  /* ================= PLAN SEMANAL ================= */
  function semanaActual() { return inicioSemana(); }
  function sesionesDeLaSemana() {
    return leerProgreso().filter((p) => p.planId === plan.id && p.semana === semanaActual() && p.estado === "completada");
  }
  const completada = (indice) => sesionesDeLaSemana().some((p) => p.indice === indice);
  const esDescanso = (d) => d.sesion.tipo === "descanso";

  function mostrarPlan() {
    const q = config.cuestionario;
    plan = construirPlan({ nivel: "principiante", lugar: q.lugar || "casa", dias: q.dias, duracion: q.duracion, intensidad: q.intensidad, sexo: config.perfil.sexo });
    vistaForm.hidden = true;
    vistaPlan.hidden = false;
    $("plan-nombre").textContent = plan.nombre;
    $("plan-descripcion").textContent = plan.descripcion;
    const chips = $("plan-chips");
    chips.replaceChildren();
    [`Tu nivel: ${NIVELES[config.nivel]}`, `Lugar: ${plan.lugar === "gimnasio" ? "Gimnasio" : "Casa"}`, `${plan.dias} días`, RANGOS[plan.duracion].texto, `Intensidad ${INTENSIDADES[plan.intensidad].toLowerCase()}`]
      .forEach((t) => chips.append(crear("span", "rut-chip", t)));
    pintarAvisos();
    pintarSemana();
  }

  function pintarAvisos() {
    const cont = $("avisos");
    cont.replaceChildren();
    const agregar = (texto, info) => cont.append(crear("p", info ? "rut-aviso rut-aviso--info" : "rut-aviso", texto));
    if (config.nivel !== "principiante") {
      agregar(`Según tu experiencia tu nivel es ${NIVELES[config.nivel].toLowerCase()}. Por ahora solo tenemos planes de principiante (en casa y en gimnasio); te mostramos ese plan, que sirve para empezar con seguridad. Pronto habrá más.`, true);
    }
    if (config.cuestionario.molestias.hay) {
      agregar(`Indicaste una molestia o condición (“${config.cuestionario.molestias.texto}”). Consulta con un profesional de la salud antes de empezar y usa el botón “Me molesta” si algún movimiento duele.`);
    }
    if (config.perfil.edad < 18) agregar("Como eres menor de 18 años, entrena con la supervisión de un adulto o de tu profesor.");
    if (config.perfil.edad >= 60) agregar("Te recomendamos consultar a tu médico antes de empezar y avanzar con calma.");
    agregar("Estos planes son generales para principiantes. Calienta siempre, no fuerces ningún movimiento y detente si sientes dolor, mareo o falta de aire.", true);
  }

  function pintarSemana() {
    const hoy = indiceDiaHoy();
    const sesiones = plan.semana.filter((d) => !esDescanso(d));
    const hechas = sesionesDeLaSemana();
    $("resumen-semana").textContent = `Esta semana: ${hechas.length} de ${sesiones.length} sesiones completadas`;
    $("barra-semana").style.width = `${sesiones.length ? (hechas.length / sesiones.length) * 100 : 0}%`;
    const lista = $("lista-completadas");
    lista.replaceChildren();
    if (!hechas.length) lista.append(crear("li", "", "Todavía no has completado sesiones esta semana."));
    [...hechas].sort((a, b) => a.indice - b.indice).forEach((p) => {
      const f = new Date(p.fecha);
      lista.append(crear("li", "", `✓ ${p.dia} · ${p.sesion} · ${f.toLocaleDateString("es-MX", { day: "numeric", month: "short" })}`));
    });

    const cal = $("calendario");
    cal.replaceChildren();
    plan.semana.forEach((d) => {
      const b = crear("button", `rut-dia-btn rut-dia-btn--${d.sesion.tipo}${d.indice === hoy ? " rut-dia-btn--hoy" : ""}`);
      b.type = "button"; b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(d.indice === diaSel));
      b.append(crear("span", "rut-dia-btn__dia", d.dia), crear("span", "rut-dia-btn__nombre", d.sesion.nombre));
      const etiquetas = { fuerza: "Fuerza", ligera: "Actividad ligera", recuperacion: "Recuperación", descanso: "Descanso" };
      b.append(crear("span", "rut-dia-btn__tipo", etiquetas[d.sesion.tipo]));
      if (!esDescanso(d)) b.append(crear("span", "contador", `≈ ${d.sesion.minutos} min`));
      if (completada(d.indice)) b.append(crear("span", "rut-dia-btn__ok", "✓"));
      b.addEventListener("click", () => { diaSel = d.indice; pintarSemana(); });
      cal.append(b);
    });
    pintarDia();
  }

  function tinte(zona) {
    const z = zona.toLowerCase();
    if (/pecho|hombro/.test(z)) return "rosa";
    if (/muslo|columna|movilidad/.test(z)) return "morado";
    if (/core|espalda/.test(z)) return "amarillo";
    return "azul";
  }

  function tarjetaEjercicio(e) {
    const t = crear("article", "rut-ej");
    const img = crear("div", `rut-ej__img rut-ej__img--${tinte(e.zona)}`);
    if (e.imagen) { const i = crear("img"); i.src = e.imagen; i.alt = e.nombre; i.loading = "lazy"; img.append(i); }
    else img.innerHTML = figuraSVG(e.figura); // SVG fijo de rutinas-figuras.js, sin texto del usuario
    const cuerpo = crear("div", "rut-ej__cuerpo");
    cuerpo.append(crear("h4", "", e.nombre), crear("p", "", e.descripcion));
    const etiquetas = crear("div", "rut-ej__etiquetas");
    etiquetas.append(crear("span", "", `Zona: ${e.zona}`), crear("span", "", `Equipo: ${e.equipo}`));
    cuerpo.append(etiquetas);
    if (e.resistencia) cuerpo.append(crear("p", "rut-resistencia", `Resistencia: ${e.resistencia}`));

    const datos = crear("div", "rut-ej__datos");
    const dato = (v, etq) => { const d = crear("div", "rut-dato"); d.append(crear("b", "", v), crear("span", "", etq)); return d; };
    if (e.tipo === "min") datos.append(dato(String(e.valor), "minutos"));
    else {
      datos.append(dato(String(e.series), e.series === 1 ? "serie" : "series"));
      datos.append(dato(e.lado ? `${e.valor} + ${e.valor}` : String(e.valor), e.tipo === "reps" ? (e.lado ? "reps por lado" : "repeticiones") : (e.lado ? "seg. por lado" : "segundos")));
      datos.append(dato(e.descanso ? `${e.descanso} s` : "—", "descanso"));
    }
    cuerpo.append(datos);

    const det = crear("details");
    det.append(crear("summary", "", "Cómo hacerlo"));
    const ol = crear("ol");
    e.instrucciones.forEach((paso) => ol.append(crear("li", "", paso)));
    det.append(ol);
    cuerpo.append(det);

    const acc = crear("div", "rut-ej__acciones");
    if (e.descanso > 0) {
      const b = crear("button", "boton boton--auto boton--chico", `Descanso ${e.descanso} s`);
      b.type = "button";
      b.addEventListener("click", () => temporizador.abrir(e.descanso, e.nombre));
      acc.append(b);
    }
    const m = crear("button", "boton boton--auto boton--chico boton--contorno", "Me molesta");
    m.type = "button";
    m.addEventListener("click", () => abrirMolestia(e));
    acc.append(m);
    cuerpo.append(acc);
    t.append(img, cuerpo);
    return t;
  }

  function pintarDia() {
    const d = plan.semana[diaSel];
    const s = d.sesion;
    const cont = $("detalle-dia");
    cont.replaceChildren();
    cont.append(crear("h3", "", `${d.dia}: ${s.nombre}`));
    if (esDescanso(d)) {
      cont.append(crear("p", "rut-dia__meta", "Día de descanso"), crear("div", "rut-recuperacion", s.recuperacion));
      return;
    }
    cont.append(crear("p", "rut-dia__meta", `Aproximadamente ${s.minutos} minutos · ${s.ejercicios.length} ejercicios`));

    const fases = [["calentamiento", "Calentamiento"], ["principal", s.tipo === "recuperacion" ? "Movilidad" : "Sesión"], ["cardio", "Cardio ligero"], ["enfriamiento", "Vuelta a la calma"]];
    fases.forEach(([fase, titulo]) => {
      const lista = s.ejercicios.filter((e) => e.fase === fase);
      if (!lista.length) return;
      cont.append(crear("h4", "rut-fase", titulo));
      const grid = crear("div", "rut-tarjetas");
      lista.forEach((e) => grid.append(tarjetaEjercicio(e)));
      cont.append(grid);
    });
    cont.append(crear("div", "rut-recuperacion", `Recuperación: ${s.recuperacion}`));

    // marcar como completada (solo hoy o días anteriores de esta semana)
    const bloque = crear("div", "rut-completar");
    const hecho = completada(d.indice);
    const futuro = d.indice > indiceDiaHoy();
    const boton = crear("button", hecho ? "boton boton--auto boton--contorno" : "boton boton--auto", hecho ? "Desmarcar sesión" : "Marcar sesión como completada");
    boton.type = "button"; boton.id = "btn-completar";
    boton.disabled = futuro && !hecho;
    boton.addEventListener("click", () => alternarCompletada(d));
    bloque.append(boton);
    if (futuro && !hecho) bloque.append(crear("span", "contador", "Podrás marcarla cuando llegue ese día."));
    cont.append(bloque);
  }

  function alternarCompletada(d) {
    let lista = leerProgreso();
    const semana = semanaActual();
    if (completada(d.indice)) {
      lista = lista.filter((p) => !(p.planId === plan.id && p.semana === semana && p.indice === d.indice));
    } else {
      if (d.indice > indiceDiaHoy()) return;
      lista.push({
        usuario: sesionUsuario.id, planId: plan.id, semana, dia: d.dia, indice: d.indice, sesion: d.sesion.nombre,
        estado: "completada", fecha: new Date().toISOString(),
      });
    }
    guardarProgreso(lista);
    pintarSemana();
  }

  /* ----- "Me molesta" ----- */
  const dlg = $("dlg-molestia");
  dlg.querySelectorAll("[data-cerrar]").forEach((b) => b.addEventListener("click", () => dlg.close()));
  function abrirMolestia(e) {
    $("molestia-ejercicio").textContent = e.nombre;
    $("molestia-alternativa").textContent = `Alternativa más suave: ${e.alternativa}`;
    dlg.showModal();
  }
  $("molestia-detener").addEventListener("click", () => {
    dlg.close();
    temporizador.cerrar();
    diaSel = indiceDiaHoy();
    window.scrollTo({ top: 0, behavior: "smooth" });
    $("resumen-semana").focus && $("resumen-semana").focus();
  });

  config ? mostrarPlan() : mostrarFormulario();
}

if (typeof module !== "undefined" && module.exports) module.exports = { crearTemporizador };
