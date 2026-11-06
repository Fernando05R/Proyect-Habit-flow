/* ===== Habit Flow · biblioteca de rutinas fijas, clasificación y armado del plan =====
   IMPORTANTE: las series, repeticiones y descansos de este archivo son valores generales de principiante
   (peso corporal, sin cargas). Deben ser revisados por una persona con conocimientos de actividad física
   antes de publicar la app. Para corregir un valor, edita solo este archivo.
   Estado de la revisión: */
const REVISION_PROFESIONAL = "pendiente";

const DIAS_SEMANA = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const RANGOS = {
  "20-30": { texto: "20 a 30 minutos", min: 20, max: 30, i: 0 },
  "30-45": { texto: "30 a 45 minutos", min: 30, max: 45, i: 1 },
  "45-60": { texto: "45 a 60 minutos", min: 45, max: 60, i: 2 },
};
const INTENSIDADES = { suave: "Suave", moderada: "Moderada" };
const EQUIPOS = ["Colchoneta", "Mancuernas ligeras", "Banda elástica", "Silla firme"];
const NIVELES = { principiante: "Principiante", intermedio: "Intermedio", avanzado: "Avanzado" };

/* Valores por intensidad: series, repeticiones (o segundos) y descanso en segundos */
const P = (vs, vm, ds = 60, dm = 45, ss = 2, sm = 3) => ({
  suave: { series: ss, valor: vs, descanso: ds },
  moderada: { series: sm, valor: vm, descanso: dm },
});

/* ---------------- Ejercicios ---------------- */
const EJERCICIOS = {
  marcha: {
    nombre: "Marcha en el lugar", figura: "marcha", tipo: "seg", zona: "Cuerpo completo", equipo: "Ninguno", p: P(60, 60),
    descripcion: "Eleva el pulso poco a poco para preparar el cuerpo.",
    instrucciones: ["Párate con los pies al ancho de los hombros.", "Marcha levantando las rodillas a un ritmo cómodo y mueve los brazos.", "Respira con normalidad; debes poder hablar sin dificultad."],
    alternativa: "Haz la marcha más lenta y levanta poco las rodillas, apoyándote en una pared si lo necesitas.",
  },
  brazos: {
    nombre: "Círculos de brazos", figura: "brazos", tipo: "seg", zona: "Hombros", equipo: "Ninguno", p: P(30, 30),
    descripcion: "Moviliza los hombros antes de trabajar el tren superior.",
    instrucciones: ["Abre los brazos a los lados a la altura de los hombros.", "Haz círculos pequeños hacia adelante y, a la mitad del tiempo, hacia atrás.", "Mantén el cuello relajado."],
    alternativa: "Haz los círculos más pequeños o con los codos doblados.",
  },
  rotacion: {
    nombre: "Rotación de tronco de pie", figura: "brazos", tipo: "seg", zona: "Columna y core", equipo: "Ninguno", p: P(30, 30),
    descripcion: "Suelta la espalda con giros suaves.",
    instrucciones: ["Pies al ancho de las caderas y rodillas ligeramente flexionadas.", "Gira el tronco de lado a lado dejando que los brazos acompañen.", "Mueve solo hasta donde sea cómodo, sin forzar."],
    alternativa: "Reduce el giro o hazlo sentado en una silla firme.",
  },
  sentadilla_lenta: {
    nombre: "Sentadilla lenta de calentamiento", figura: "sentadilla", tipo: "reps", zona: "Piernas y glúteos", equipo: "Ninguno", p: P(8, 10),
    descripcion: "Una sentadilla corta y controlada para activar las piernas.",
    instrucciones: ["Pies al ancho de los hombros.", "Baja unos centímetros llevando la cadera hacia atrás.", "Sube empujando con los talones."],
    alternativa: "Baja solo un cuarto del recorrido o siéntate y levántate de una silla firme.",
  },
  rodillas: {
    nombre: "Elevación de rodillas suave", figura: "marcha", tipo: "seg", zona: "Piernas y cardio", equipo: "Ninguno", p: P(30, 30),
    descripcion: "Activa cadera y piernas con un ritmo un poco más vivo.",
    instrucciones: ["Párate derecho con el abdomen firme.", "Sube una rodilla y luego la otra a una altura cómoda.", "Apoya la planta completa del pie al bajar."],
    alternativa: "Hazlo más despacio y con menos altura.",
  },
  sentadilla: {
    nombre: "Sentadilla con peso corporal", figura: "sentadilla", tipo: "reps", zona: "Piernas y glúteos", equipo: "Ninguno", p: P(8, 12),
    descripcion: "El movimiento básico de piernas: sentarse y levantarse con control.",
    instrucciones: ["Pies al ancho de los hombros, puntas ligeramente hacia afuera.", "Lleva la cadera hacia atrás y abajo como si te sentaras, con el pecho en alto.", "Sube empujando con los talones y sin que las rodillas se vayan hacia adentro."],
    alternativa: "Siéntate y levántate de una silla firme, o baja menos.",
  },
  pared: {
    nombre: "Flexión en pared", figura: "pared", tipo: "reps", zona: "Pecho, hombros y brazos", equipo: "Una pared", p: P(8, 12),
    descripcion: "Flexión inclinada, ideal para empezar a fortalecer el tren superior.",
    instrucciones: ["Apoya las manos en la pared a la altura del pecho, un poco más abiertas que los hombros.", "Con el cuerpo en línea recta, dobla los codos y acerca el pecho a la pared.", "Empuja para volver al inicio sin arquear la espalda."],
    alternativa: "Párate más cerca de la pared para que sea más fácil, o haz solo la mitad del recorrido.",
  },
  flexion: {
    nombre: "Flexión con rodillas apoyadas", figura: "flexion", tipo: "reps", zona: "Pecho, hombros y brazos", equipo: "Colchoneta (opcional)", p: P(5, 8),
    descripcion: "Un paso más que la flexión en pared, con las rodillas en el suelo.",
    instrucciones: ["Apoya manos y rodillas, con el cuerpo en línea de la cabeza a las rodillas.", "Dobla los codos y baja el pecho hacia el suelo con control.", "Empuja para subir sin dejar caer la cadera."],
    alternativa: "Regresa a la flexión en pared.",
  },
  puente: {
    nombre: "Puente de glúteo", figura: "puente", tipo: "reps", zona: "Glúteos y parte baja de la espalda", equipo: "Colchoneta (opcional)", p: P(8, 12),
    descripcion: "Fortalece glúteos y cadera con muy poco impacto.",
    instrucciones: ["Acuéstate boca arriba con rodillas dobladas y pies apoyados.", "Aprieta los glúteos y eleva la cadera hasta formar una línea de hombros a rodillas.", "Mantén 1 o 2 segundos arriba y baja despacio."],
    alternativa: "Sube menos la cadera y haz una pausa más corta arriba.",
  },
  plancha: {
    nombre: "Plancha con rodillas apoyadas", figura: "plancha", tipo: "seg", zona: "Core", equipo: "Colchoneta (opcional)", p: P(15, 20),
    descripcion: "Mantén el abdomen firme para fortalecer el centro del cuerpo.",
    instrucciones: ["Apoya antebrazos y rodillas con los codos bajo los hombros.", "Mantén una línea recta de la cabeza a las rodillas, con el abdomen firme.", "Respira con normalidad durante todo el tiempo."],
    alternativa: "Reduce el tiempo o haz la plancha inclinada con las manos en una pared.",
  },
  birddog: {
    nombre: "Perro de caza (bird-dog)", figura: "birddog", tipo: "reps", lado: true, zona: "Core y espalda baja", equipo: "Colchoneta (opcional)", p: P(5, 8),
    descripcion: "Equilibrio en cuatro apoyos para estabilizar la espalda.",
    instrucciones: ["Colócate en cuatro apoyos, manos bajo los hombros y rodillas bajo las caderas.", "Estira un brazo hacia adelante y la pierna contraria hacia atrás.", "Vuelve despacio y cambia de lado, sin girar la cadera."],
    alternativa: "Estira solo el brazo o solo la pierna, un lado a la vez.",
  },
  deadbug: {
    nombre: "Bicho muerto (dead bug)", figura: "deadbug", tipo: "reps", lado: true, zona: "Core", equipo: "Colchoneta (opcional)", p: P(5, 8),
    descripcion: "Trabaja el abdomen manteniendo la espalda estable.",
    instrucciones: ["Acuéstate boca arriba, brazos al techo y rodillas dobladas sobre la cadera.", "Baja un brazo hacia atrás y estira la pierna contraria sin despegar la espalda baja del suelo.", "Regresa y cambia de lado."],
    alternativa: "Mueve solo las piernas, tocando el suelo con el talón, sin mover los brazos.",
  },
  gatovaca: {
    nombre: "Gato-vaca", figura: "gatovaca", tipo: "reps", zona: "Columna y movilidad", equipo: "Colchoneta (opcional)", p: P(8, 10, 45, 30),
    descripcion: "Movilidad suave de la columna, de redondear a arquear la espalda.",
    instrucciones: ["Cuatro apoyos, manos bajo los hombros.", "Redondea la espalda mirando al ombligo (gato).", "Arquea suavemente la espalda subiendo la mirada (vaca), siempre con movimiento lento."],
    alternativa: "Reduce el rango del movimiento o hazlo sentado, redondeando y estirando la espalda.",
  },
  superman: {
    nombre: "Superman", figura: "superman", tipo: "reps", zona: "Espalda baja y glúteos", equipo: "Colchoneta (opcional)", p: P(6, 10),
    descripcion: "Fortalece la parte posterior del cuerpo acostado boca abajo.",
    instrucciones: ["Acuéstate boca abajo con brazos estirados al frente.", "Eleva ligeramente brazos y piernas sin despegar demasiado del suelo.", "Mantén 1 segundo y baja con control, con el cuello neutro."],
    alternativa: "Eleva solo brazos o solo piernas, alternando.",
  },
  zancada: {
    nombre: "Zancada hacia atrás", figura: "zancada", tipo: "reps", lado: true, zona: "Piernas y glúteos", equipo: "Ninguno", p: P(5, 8),
    descripcion: "Un paso atrás que trabaja una pierna a la vez.",
    instrucciones: ["Párate derecho con las manos en la cadera.", "Da un paso atrás y baja la rodilla trasera hacia el suelo sin tocarlo.", "Empuja con la pierna de adelante para volver y cambia de lado."],
    alternativa: "Apóyate con una mano en una pared o haz un paso atrás pequeño sin bajar tanto.",
  },
  talones: {
    nombre: "Elevación de talones", figura: "talones", tipo: "reps", zona: "Pantorrillas", equipo: "Ninguno (puedes apoyarte en una pared)", p: P(10, 15),
    descripcion: "Fortalece pantorrillas y mejora el equilibrio.",
    instrucciones: ["Párate con los pies al ancho de las caderas.", "Sube los talones lo más alto que puedas y mantén un segundo.", "Baja lentamente."],
    alternativa: "Apóyate de una pared o hazlo con ambas manos sobre una silla firme.",
  },
  patada: {
    nombre: "Patada de glúteo en cuatro apoyos", figura: "patada", tipo: "reps", lado: true, zona: "Glúteos", equipo: "Colchoneta (opcional)", p: P(8, 10),
    descripcion: "Activa los glúteos con la rodilla doblada.",
    instrucciones: ["Cuatro apoyos con la espalda recta.", "Sube una pierna doblada llevando la planta del pie hacia el techo.", "Baja sin tocar el suelo y repite; cambia de lado al terminar."],
    alternativa: "Sube la pierna menos o hazlo de pie, llevando la pierna atrás con apoyo en una pared.",
  },
  lateral: {
    nombre: "Elevación lateral de pierna", figura: "lateral", tipo: "reps", lado: true, zona: "Cadera y glúteo lateral", equipo: "Colchoneta (opcional)", p: P(8, 10),
    descripcion: "Fortalece la cadera acostado de lado.",
    instrucciones: ["Acuéstate de lado con el cuerpo en línea recta.", "Eleva la pierna de arriba sin girar la cadera.", "Baja con control y cambia de lado."],
    alternativa: "Dobla la pierna de abajo para mayor estabilidad y sube menos la pierna.",
  },
  nino: {
    nombre: "Postura del niño", figura: "nino", tipo: "seg", zona: "Espalda y cadera", equipo: "Colchoneta (opcional)", p: P(40, 40, 0, 0, 1, 1),
    descripcion: "Estiramiento relajante para espalda y cadera.",
    instrucciones: ["Arrodíllate y lleva la cadera hacia los talones.", "Estira los brazos al frente y apoya la frente.", "Respira profundo y suelta la tensión."],
    alternativa: "Si te molestan las rodillas, coloca una almohada entre las pantorrillas y la cadera.",
  },
  isquios: {
    nombre: "Estiramiento de la parte trasera del muslo", figura: "isquios", tipo: "seg", lado: true, zona: "Parte trasera del muslo", equipo: "Colchoneta (opcional)", p: P(30, 30, 0, 0, 1, 1),
    descripcion: "Estira la parte trasera de la pierna sentado.",
    instrucciones: ["Siéntate con una pierna estirada y la otra doblada.", "Inclina el torso hacia el pie con la espalda larga.", "Siente el estiramiento sin dolor y cambia de pierna."],
    alternativa: "Dobla un poco la rodilla de la pierna estirada.",
  },
  cuadriceps: {
    nombre: "Estiramiento del frente del muslo", figura: "cuadriceps", tipo: "seg", lado: true, zona: "Frente del muslo", equipo: "Ninguno (puedes apoyarte en una pared)", p: P(30, 30, 0, 0, 1, 1),
    descripcion: "Estira el muslo de pie sosteniendo el pie.",
    instrucciones: ["Apóyate en una pared con una mano.", "Dobla una rodilla y sostén el pie acercándolo al glúteo.", "Mantén las rodillas juntas y cambia de pierna."],
    alternativa: "Usa una toalla alrededor del pie si no alcanzas, o hazlo con menos flexión.",
  },
};


/* ---- Ejercicios de gimnasio (máquinas). No se asignan cargas: solo una indicación para elegir un peso ligero. ---- */
const RESISTENCIA = "Elige un peso ligero con el que completes todas las repeticiones con buena técnica y sin dolor. Pide a un instructor del gimnasio que te ayude a ajustar la máquina a tu cuerpo.";
Object.assign(EJERCICIOS, {
  prensa: {
    nombre: "Prensa de piernas", figura: "prensa", tipo: "reps", zona: "Piernas y glúteos", equipo: "Máquina de prensa de piernas", resistencia: RESISTENCIA, p: P(10, 12, 60, 60),
    descripcion: "Empuja la plataforma con las piernas mientras la espalda queda apoyada.",
    instrucciones: ["Siéntate con la espalda y la cadera pegadas al respaldo y los pies al ancho de los hombros en la plataforma.", "Empuja con los talones hasta estirar las piernas sin bloquear las rodillas.", "Regresa despacio, sin que la cadera se despegue del asiento."],
    alternativa: "Reduce el peso y el recorrido, o haz sentadillas a una silla con peso corporal.",
  },
  pecho: {
    nombre: "Press de pecho en máquina", figura: "pecho", tipo: "reps", zona: "Pecho, hombros y brazos", equipo: "Máquina de press de pecho", resistencia: RESISTENCIA, p: P(10, 12, 60, 60),
    descripcion: "Empuja las manijas hacia adelante con la espalda apoyada.",
    instrucciones: ["Ajusta el asiento para que las manijas queden a la altura del pecho.", "Empuja hacia adelante sin separar la espalda del respaldo.", "Regresa lento hasta sentir el estiramiento del pecho, sin dejar caer el peso."],
    alternativa: "Baja el peso o cambia por flexiones en pared.",
  },
  jalon: {
    nombre: "Jalón al pecho", figura: "jalon", tipo: "reps", zona: "Espalda y bíceps", equipo: "Máquina de polea alta", resistencia: RESISTENCIA, p: P(10, 12, 60, 60),
    descripcion: "Jala la barra hacia el pecho para trabajar la espalda.",
    instrucciones: ["Siéntate y sujeta la barra un poco más abierta que los hombros.", "Baja la barra hacia la parte alta del pecho llevando los codos hacia abajo.", "Sube despacio hasta estirar los brazos sin encoger los hombros."],
    alternativa: "Baja el peso o usa un agarre más cómodo; no jales la barra detrás de la nuca.",
  },
  remo: {
    nombre: "Remo sentado en máquina", figura: "remo", tipo: "reps", zona: "Espalda", equipo: "Máquina de remo", resistencia: RESISTENCIA, p: P(10, 12, 60, 60),
    descripcion: "Jala las manijas hacia ti juntando los omóplatos.",
    instrucciones: ["Siéntate con el pecho apoyado y la espalda recta.", "Jala las manijas hacia el abdomen llevando los codos hacia atrás.", "Regresa lento sin encorvar la espalda."],
    alternativa: "Reduce el peso y haz un recorrido más corto.",
  },
  hombros: {
    nombre: "Press de hombros en máquina", figura: "hombros", tipo: "reps", zona: "Hombros y brazos", equipo: "Máquina de press de hombros", resistencia: RESISTENCIA, p: P(10, 12, 60, 60),
    descripcion: "Empuja las manijas hacia arriba con la espalda apoyada.",
    instrucciones: ["Ajusta el asiento para que las manijas queden a la altura de los hombros.", "Empuja hacia arriba sin arquear la espalda.", "Baja con control hasta la altura de los hombros."],
    alternativa: "Baja el peso o usa un rango menor; si el hombro molesta, omite este ejercicio.",
  },
  femoral: {
    nombre: "Curl de pierna sentado", figura: "femoral", tipo: "reps", zona: "Parte trasera del muslo", equipo: "Máquina de curl femoral", resistencia: RESISTENCIA, p: P(10, 12, 60, 60),
    descripcion: "Dobla las rodillas llevando los talones hacia abajo y atrás.",
    instrucciones: ["Ajusta el respaldo y la almohadilla para que quede sobre los tobillos.", "Dobla las rodillas llevando los talones hacia ti.", "Regresa lento sin soltar el peso de golpe."],
    alternativa: "Baja el peso y haz un recorrido corto.",
  },
  extension: {
    nombre: "Extensión de piernas", figura: "extension", tipo: "reps", zona: "Frente del muslo", equipo: "Máquina de extensión de piernas", resistencia: RESISTENCIA, p: P(10, 12, 60, 60),
    descripcion: "Estira las rodillas contra la almohadilla.",
    instrucciones: ["Ajusta el respaldo para que las rodillas queden alineadas con el eje de la máquina.", "Estira las piernas sin bloquear las rodillas.", "Baja despacio sin dejar caer el peso."],
    alternativa: "Baja el peso o si te duele la rodilla, cambia por elevación de talones o puente de glúteo.",
  },
  abduccion: {
    nombre: "Abducción de cadera en máquina", figura: "abduccion", tipo: "reps", zona: "Glúteos y cadera", equipo: "Máquina de abducción", resistencia: RESISTENCIA, p: P(10, 12, 60, 60),
    descripcion: "Abre las piernas contra las almohadillas.",
    instrucciones: ["Siéntate con la espalda apoyada y las almohadillas por fuera de las rodillas.", "Abre las piernas de forma controlada.", "Regresa lento sin dejar que las almohadillas golpeen."],
    alternativa: "Baja el peso o haz elevaciones laterales de pierna acostado con peso corporal.",
  },
});
const CARDIO_GYM = {
  nombre: "Caminadora o bicicleta estática", figura: "cinta", zona: "Cardio ligero", equipo: "Caminadora o bicicleta estática",
  resistencia: "Mantén un ritmo con el que puedas conversar. Usa una velocidad o resistencia baja y sube poco a poco solo si te sientes cómodo.",
  descripcion: "Cardio ligero en máquina a un ritmo cómodo.",
  instrucciones: ["Empieza despacio durante el primer minuto.", "Mantén un ritmo constante; si no puedes hablar, baja la velocidad.", "No te sujetes con fuerza de los barandales; úsalos solo para equilibrio."],
  alternativa: "Reduce la velocidad o cambia a bicicleta, que tiene menos impacto.",
};

/* Bloque de cardio ligero (se calcula en minutos) */
const CARDIO = {
  nombre: "Caminata rápida o marcha en el lugar", figura: "caminata", zona: "Cardio ligero", equipo: "Ninguno",
  descripcion: "Mantén un ritmo con el que puedas conversar.",
  instrucciones: ["Camina a paso constante o marcha en el lugar.", "Mantén la espalda recta y los brazos relajados.", "Si te falta el aire para hablar, baja el ritmo."],
  alternativa: "Reduce el ritmo o divide el tiempo en bloques cortos con pausas.",
};

const CALENTAMIENTO = ["marcha", "brazos", "sentadilla_lenta", "rotacion", "rodillas"];
const ENFRIAMIENTO = ["nino", "isquios", "cuadriceps", "gatovaca"];

/* ---------------- Sesiones ---------------- */
const RECUPERACION = {
  fuerza: "Estira suave, toma agua y descansa. Evita trabajar con intensidad los mismos músculos en los siguientes dos días.",
  ligera: "Mantén un ritmo cómodo. Esta sesión ayuda a recuperarte; no busques cansarte.",
  recuperacion: "Muévete sin forzar y respira profundo. El objetivo es soltar el cuerpo, no cansarlo.",
  descanso: "Día de descanso: hidrátate, duerme bien y, si quieres, da un paseo tranquilo. El descanso también es parte del plan.",
};
const SESIONES = {
  fa: { nombre: "Cuerpo completo A", tipo: "fuerza", calienta: true, enfria: true, llenar: true, principal: ["sentadilla", "pared", "puente", "plancha", "birddog", "talones", "deadbug", "superman"] },
  fb: { nombre: "Cuerpo completo B", tipo: "fuerza", calienta: true, enfria: true, llenar: true, principal: ["zancada", "flexion", "superman", "deadbug", "talones", "puente", "plancha", "birddog"] },
  inf: { nombre: "Pierna y glúteo", tipo: "fuerza", calienta: true, enfria: true, llenar: true, principal: ["sentadilla", "puente", "patada", "lateral", "zancada", "talones", "plancha", "birddog"] },
  sup: { nombre: "Tren superior y core", tipo: "fuerza", calienta: true, enfria: true, llenar: true, principal: ["pared", "flexion", "superman", "plancha", "deadbug", "birddog", "sentadilla", "puente"] },
  ga: { nombre: "Cuerpo completo A (máquinas)", tipo: "fuerza", calienta: true, enfria: true, llenar: true, principal: ["prensa", "pecho", "jalon", "plancha", "femoral", "hombros", "deadbug", "birddog"] },
  gb: { nombre: "Cuerpo completo B (máquinas)", tipo: "fuerza", calienta: true, enfria: true, llenar: true, principal: ["extension", "hombros", "remo", "femoral", "puente", "plancha", "pecho", "deadbug"] },
  ginf: { nombre: "Pierna y glúteo (máquinas)", tipo: "fuerza", calienta: true, enfria: true, llenar: true, principal: ["prensa", "femoral", "abduccion", "extension", "puente", "talones", "plancha", "birddog"] },
  gsup: { nombre: "Tren superior y core (máquinas)", tipo: "fuerza", calienta: true, enfria: true, llenar: true, principal: ["pecho", "jalon", "hombros", "remo", "plancha", "deadbug", "prensa", "femoral"] },
  gcardio: { nombre: "Cardio en máquina", tipo: "ligera", enfria: true, cardio: true, principal: [] },
  core: { nombre: "Core y movilidad", tipo: "ligera", calienta: true, enfria: true, ligero: true, principal: ["gatovaca", "deadbug", "birddog", "puente"] },
  caminata: { nombre: "Caminata ligera", tipo: "ligera", enfria: true, cardio: true, principal: [] },
  movilidad: { nombre: "Movilidad y recuperación", tipo: "recuperacion", ligero: true, principal: ["gatovaca", "nino", "isquios", "cuadriceps"] },
  descanso: { nombre: "Descanso", tipo: "descanso", principal: [] },
};

/* Semana tipo: 3 sesiones de fuerza como máximo y nunca dos seguidas.
   "sexo" se reemplaza por la sesión de énfasis: mujer = pierna y glúteo, hombre = tren superior y core. */
const SEMANAS = {
  3: ["fa", "descanso", "sexo", "descanso", "fb", "descanso", "descanso"],
  5: ["fa", "caminata", "sexo", "core", "fb", "descanso", "descanso"],
  7: ["fa", "caminata", "sexo", "core", "fb", "caminata", "movilidad"],
};

/* ---------------- Cálculo ---------------- */
function resolverEjercicio(id, fase, cfg) {
  const base = id === "cardio" ? (cfg.lugar === "gimnasio" ? CARDIO_GYM : CARDIO) : EJERCICIOS[id];
  const intens = cfg.intensidad;
  const sec = fase === "calentamiento" || fase === "enfriamiento";
  const par = base.p ? base.p[intens] : null;
  const ligero = !!cfg.ligero;
  const e = {
    id, fase, nombre: base.nombre, figura: base.figura, imagen: base.imagen || null, descripcion: base.descripcion, zona: base.zona,
    equipo: base.equipo, resistencia: base.resistencia || null, instrucciones: base.instrucciones, alternativa: base.alternativa,
    tipo: base.tipo || "min", lado: !!base.lado,
  };
  if (id === "cardio") { e.series = 1; e.valor = cfg.minutos; e.descanso = 0; }
  else if (sec) { e.series = 1; e.valor = par.valor; e.descanso = 0; }
  else { e.series = ligero ? Math.min(par.series, 2) : par.series; e.valor = par.valor; e.descanso = ligero && par.descanso > 0 ? Math.min(par.descanso, 30) : par.descanso; }
  e.medida = textoMedida(e);
  return e;
}
function textoMedida(e) {
  if (e.tipo === "min") return `${e.valor} minutos`;
  const unidad = e.tipo === "reps" ? "repeticiones" : "segundos";
  return e.lado ? `${e.valor} ${unidad} por lado` : `${e.valor} ${unidad}`;
}
function segundosEjercicio(e) {
  if (e.tipo === "min") return e.valor * 60;
  const lados = e.lado ? 2 : 1;
  const trabajo = e.tipo === "reps" ? e.valor * lados * 3 + 15 : e.valor * lados + 5;
  return e.series * (trabajo + e.descanso);
}

function armarSesion(clave, cfg, sexo) {
  const def = SESIONES[clave];
  const rango = RANGOS[cfg.duracion];
  const contexto = { intensidad: cfg.intensidad, ligero: !!def.ligero, minutos: 0, lugar: cfg.lugar };
  const calienta = def.calienta ? CALENTAMIENTO.slice(0, [3, 4, 5][rango.i]).map((id) => resolverEjercicio(id, "calentamiento", contexto)) : [];
  const enfria = def.enfria ? ENFRIAMIENTO.slice(0, [2, 3, 4][rango.i]).map((id) => resolverEjercicio(id, "enfriamiento", contexto)) : [];
  let total = [...calienta, ...enfria].reduce((s, e) => s + segundosEjercicio(e), 0);
  const principal = [];

  if (def.cardio) {
    const minutos = [20, 30, 40][rango.i];
    principal.push(resolverEjercicio("cardio", "principal", { ...contexto, minutos }));
  } else if (def.tipo === "recuperacion") {
    def.principal.forEach((id) => principal.push(resolverEjercicio(id, "principal", contexto)));
  } else {
    for (const id of def.principal) {
      const e = resolverEjercicio(id, "principal", contexto);
      if (total + segundosEjercicio(e) > rango.max * 60) break;
      principal.push(e);
      total += segundosEjercicio(e);
    }
    if (def.llenar && total < rango.min * 60) {
      const hueco = rango.min * 60 - total;
      let minutos = Math.min(15, Math.max(5, Math.ceil(hueco / 60)));
      if (total + minutos * 60 > rango.max * 60) minutos = Math.floor((rango.max * 60 - total) / 60);
      if (minutos >= 3) principal.push(resolverEjercicio("cardio", "cardio", { ...contexto, minutos }));
    }
  }
  const ejercicios = [...calienta, ...principal, ...enfria];
  const seg = ejercicios.reduce((s, e) => s + segundosEjercicio(e), 0);
  return {
    clave, nombre: def.nombre, tipo: def.tipo, ejercicios,
    minutos: Math.ceil(seg / 60), recuperacion: RECUPERACION[def.tipo],
  };
}

function validarConfig(cfg) {
  if (!cfg || typeof cfg !== "object") throw new Error("Falta la configuración.");
  if (!NIVELES[cfg.nivel]) throw new Error("El nivel no es válido.");
  if (!["casa", "gimnasio"].includes(cfg.lugar)) throw new Error("El lugar de entrenamiento no es válido.");
  if (![3, 5, 7].includes(Number(cfg.dias))) throw new Error("Elige 3, 5 o 7 días.");
  if (!RANGOS[cfg.duracion]) throw new Error("La duración no es válida.");
  if (!INTENSIDADES[cfg.intensidad]) throw new Error("La intensidad no es válida.");
  if (!["mujer", "hombre"].includes(cfg.sexo)) throw new Error("Indica si eres mujer u hombre.");
}

/* La biblioteca solo tiene planes de principiante (casa y gimnasio).
   Si el nivel es otro, se entrega el plan de principiante y se avisa (ver rutinas.js). */
function claveSesion(clave, cfg) {
  const gym = cfg.lugar === "gimnasio";
  if (clave === "sexo") return (gym ? "g" : "") + (cfg.sexo === "mujer" ? "inf" : "sup");
  if (!gym) return clave;
  return { fa: "ga", fb: "gb", caminata: "gcardio" }[clave] || clave;
}
function construirPlan(cfg) {
  validarConfig(cfg);
  const dias = Number(cfg.dias);
  const gym = cfg.lugar === "gimnasio";
  const semana = SEMANAS[dias].map((c, i) => ({ dia: DIAS_SEMANA[i], indice: i, sesion: armarSesion(claveSesion(c, cfg), cfg, cfg.sexo) }));
  return {
    id: `principiante-${cfg.lugar}-${dias}d-${cfg.duracion}-${cfg.intensidad}-${cfg.sexo}`,
    nombre: `Principiante en ${gym ? "gimnasio" : "casa"} · ${dias} días · ${INTENSIDADES[cfg.intensidad]}`,
    nivel: "principiante", lugar: cfg.lugar, dias, duracion: cfg.duracion, intensidad: cfg.intensidad,
    descripcion: `Plan de ${dias} días con sesiones de ${RANGOS[cfg.duracion].texto}, ${gym ? "con máquinas del gimnasio y peso corporal" : "con peso corporal"}, calentamiento y vuelta a la calma. ` +
      `Incluye actividad ligera y días de recuperación; nunca hay dos sesiones fuertes seguidas.`,
    semana,
  };
}

/* ---------------- Clasificación por experiencia ----------------
   El nivel depende de la experiencia y la frecuencia. Peso, altura y sexo NO se usan. */
function clasificarNivel({ experiencia, frecuencia, edad }) {
  const exp = { nunca: 0, poco: 1, constante: 2, mucha: 3 }[experiencia];
  const fre = { "0": 0, "1-2": 1, "3-4": 2, "5+": 3 }[frecuencia];
  if (exp === undefined || fre === undefined) throw new Error("Responde las preguntas de experiencia.");
  let nivel = "principiante";
  if (exp >= 2 && fre >= 1) nivel = "intermedio";
  if (exp === 3 && fre >= 3) nivel = "avanzado";
  // por seguridad, menores de 18 y mayores de 60 no pasan de intermedio sin supervisión
  if (nivel === "avanzado" && (edad < 18 || edad >= 60)) nivel = "intermedio";
  return nivel;
}

function validarPerfil(p) {
  const edad = Number(p.edad), peso = Number(p.peso), altura = Number(p.altura);
  if (!Number.isInteger(edad) || edad < 14 || edad > 90) throw new Error("La edad debe estar entre 14 y 90 años.");
  if (!Number.isFinite(peso) || peso < 30 || peso > 300) throw new Error("El peso debe estar entre 30 y 300 kg.");
  if (!Number.isFinite(altura) || altura < 100 || altura > 230) throw new Error("La estatura debe estar entre 100 y 230 cm.");
  if (!["mujer", "hombre"].includes(p.sexo)) throw new Error("Indica si eres mujer u hombre.");
  return { edad, peso, altura, sexo: p.sexo };
}

/* ---------------- Fechas de la semana ---------------- */
function claveFecha(f) {
  const m = String(f.getMonth() + 1).padStart(2, "0"), d = String(f.getDate()).padStart(2, "0");
  return `${f.getFullYear()}-${m}-${d}`;
}
function inicioSemana(fecha = new Date()) {
  const f = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  f.setDate(f.getDate() - ((f.getDay() + 6) % 7)); // lunes
  return claveFecha(f);
}
function indiceDiaHoy(fecha = new Date()) { return (fecha.getDay() + 6) % 7; }

if (typeof module !== "undefined" && module.exports) {
  const figuras = require("./rutinas-figuras.js");
  module.exports = {
    EJERCICIOS, SESIONES, SEMANAS, RANGOS, DIAS_SEMANA, construirPlan, clasificarNivel, validarPerfil, inicioSemana, indiceDiaHoy,
    segundosEjercicio, CARDIO_GYM, FIGURAS: figuras.FIGURAS, figuraSVG: figuras.figuraSVG, CARDIO,
  };
}
