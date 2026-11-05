/* ===== Habit Flow · servidor =====
   1) Sirve las páginas (index.html, login.html, etc.)
   2) Recibe el tema del estudiante, se lo pide a Gemini y devuelve 10 flashcards.
   La clave de Gemini vive SOLO aquí (archivo .env), nunca en el navegador. */
require("dotenv").config();
const express = require("express");
const path = require("path");
const fs = require("fs");

const RAIZ = path.join(__dirname, "..");
const PUERTO = process.env.PORT || 3000;
const MODELO = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const API_KEY = process.env.GEMINI_API_KEY;
const TOTAL_TARJETAS = 10;

if (!API_KEY || API_KEY === "pega_aqui_tu_clave") {
  console.error("Falta la clave de Gemini. Crea el archivo server/.env a partir de .env.example y pega tu clave.");
  process.exit(1);
}

const app = express();
app.use(express.json({ limit: "2kb" }));

/* ---------- Páginas y archivos del sitio (lista permitida: el servidor no expone el resto) ---------- */
app.use("/css", express.static(path.join(RAIZ, "css")));
app.use("/js", express.static(path.join(RAIZ, "js")));
app.get("/", (req, res) => res.sendFile(path.join(RAIZ, "index.html")));
app.get("/:pagina.html", (req, res, next) => {
  const nombre = req.params.pagina;
  const archivo = path.join(RAIZ, `${nombre}.html`);
  if (/^[a-z]+$/.test(nombre) && fs.existsSync(archivo)) return res.sendFile(archivo);
  next();
});

/* ---------- Límite simple para no gastar la cuota gratuita: 8 solicitudes por minuto por equipo ---------- */
const visitas = new Map();
function limitar(req, res, next) {
  const ahora = Date.now();
  const recientes = (visitas.get(req.ip) || []).filter((t) => ahora - t < 60_000);
  if (recientes.length >= 8) {
    return res.status(429).json({ error: "Hiciste muchas solicitudes seguidas. Espera un minuto e inténtalo de nuevo." });
  }
  recientes.push(ahora);
  visitas.set(req.ip, recientes);
  next();
}

/* ---------- Conexión con Gemini ---------- */
const ESQUEMA = {
  type: "OBJECT",
  properties: {
    flashcards: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { pregunta: { type: "STRING" }, respuesta: { type: "STRING" } },
        required: ["pregunta", "respuesta"],
      },
    },
  },
  required: ["flashcards"],
};

async function pedirFlashcardsAGemini(tema) {
  const instrucciones =
    `Eres un tutor universitario. Crea exactamente ${TOTAL_TARJETAS} flashcards en español para estudiar el tema indicado.\n` +
    `Cada flashcard tiene una pregunta clara y una respuesta correcta, sencilla y breve (máximo 2 oraciones).\n` +
    `Las preguntas no deben repetirse y deben cubrir distintos aspectos del tema.\n` +
    `Tema: ${JSON.stringify(tema)}`;

  const respuesta = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: instrucciones }] }],
        generationConfig: { responseMimeType: "application/json", responseSchema: ESQUEMA, temperature: 0.7 },
      }),
      signal: AbortSignal.timeout(30_000), // máximo 30 segundos de espera
    }
  );

  if (!respuesta.ok) {
    const detalle = await respuesta.text();
    console.error(`Gemini respondió ${respuesta.status}:`, detalle); // el detalle se queda en tu terminal
    const error = new Error("Error de Gemini");
    error.estado = respuesta.status;
    throw error;
  }

  const datos = await respuesta.json();
  const texto = datos.candidates?.[0]?.content?.parts?.[0]?.text;
  return JSON.parse(texto);
}

/* Comprueba que lleguen exactamente 10 tarjetas completas */
function validarFlashcards(datos) {
  const lista = datos?.flashcards;
  if (!Array.isArray(lista) || lista.length !== TOTAL_TARJETAS) return null;
  const limpias = lista.map((t) => ({
    pregunta: typeof t?.pregunta === "string" ? t.pregunta.trim().slice(0, 300) : "",
    respuesta: typeof t?.respuesta === "string" ? t.respuesta.trim().slice(0, 600) : "",
  }));
  return limpias.every((t) => t.pregunta && t.respuesta) ? limpias : null;
}

app.post("/api/flashcards", limitar, async (req, res) => {
  const tema = typeof req.body?.tema === "string" ? req.body.tema.trim() : "";
  if (!tema) return res.status(400).json({ error: "Escribe un tema para generar las tarjetas." });
  if (tema.length > 100) return res.status(400).json({ error: "El tema es muy largo. Usa máximo 100 caracteres." });

  try {
    for (let intento = 1; intento <= 2; intento++) {
      let tarjetas = null;
      try {
        tarjetas = validarFlashcards(await pedirFlashcardsAGemini(tema));
      } catch (e) {
        if (e.estado) throw e; // error de conexión/cuota: no tiene caso reintentar
        // si fue un JSON mal formado, se reintenta
      }
      if (tarjetas) return res.json({ tema, flashcards: tarjetas });
    }
    res.status(502).json({ error: "La IA no devolvió las 10 tarjetas completas. Inténtalo de nuevo." });
  } catch (e) {
    if (e.name === "TimeoutError") return res.status(504).json({ error: "La IA tardó demasiado en responder. Inténtalo de nuevo." });
    if (e.estado === 429) return res.status(503).json({ error: "Se alcanzó el límite de uso de la IA por ahora. Inténtalo más tarde." });
    res.status(500).json({ error: "No se pudieron generar las tarjetas. Inténtalo de nuevo en unos minutos." });
  }
});

app.listen(PUERTO, () => console.log(`Habit Flow listo en http://localhost:${PUERTO}`));
