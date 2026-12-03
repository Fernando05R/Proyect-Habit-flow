/* ===== SOPA DE LETRAS - HABIT FLOW ===== */

// Configuración de dificultades
const nivelesSopa = {
    facil: {
        n: 10,
        c: 6,
        d: [[0, 1], [1, 0]]
    },
    media: {
        n: 13,
        c: 9,
        d: [[0, 1], [1, 0], [1, 1], [1, -1]]
    },
    dificil: {
        n: 16,
        c: 12,
        d: [
            [0, 1], [1, 0], [1, 1], [1, -1],
            [0, -1], [-1, 0], [-1, -1], [-1, 1]
        ]
    }
};

// Normalizar palabras
function normalizarSopa(palabra) {
    return String(palabra)
        .toUpperCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^A-Z]/g, "");
}

// Generar tablero
function crearSopa(palabras, nivel) {

    const { n, d } = nivelesSopa[nivel];

    for (let intento = 0; intento < 100; intento++) {

        const letras = Array(n * n).fill("");
        const rutas = Object.create(null);
        let correcto = true;

        const ordenadas = [...palabras].sort(
            (a, b) => b.length - a.length
        );

        for (const palabra of ordenadas) {

            const opciones = [];

            for (let fila = 0; fila < n; fila++) {

                for (let columna = 0; columna < n; columna++) {

                    for (const [dr, dc] of d) {

                        const ruta = [];

                        for (let k = 0; k < palabra.length; k++) {

                            const y = fila + k * dr;
                            const x = columna + k * dc;
                            const i = y * n + x;

                            if (
                                y < 0 || y >= n ||
                                x < 0 || x >= n ||
                                (letras[i] &&
                                letras[i] !== palabra[k])
                            ) {
                                break;
                            }

                            ruta.push(i);
                        }

                        if (ruta.length === palabra.length) {
                            opciones.push(ruta);
                        }
                    }
                }
            }

            if (!opciones.length) {
                correcto = false;
                break;
            }

            const ruta = opciones[
                Math.floor(Math.random() * opciones.length)
            ];

            rutas[palabra] = ruta;

            ruta.forEach((i, k) => {
                letras[i] = palabra[k];
            });
        }

        if (correcto) {

            return {
                n,
                rutas,
                letras: letras.map(letra =>
                    letra || String.fromCharCode(
                        65 + Math.floor(Math.random() * 26)
                    )
                )
            };
        }
    }

    throw new Error(
        "No se pudo generar el tablero. Intenta nuevamente."
    );
}

// Inicializar método de estudio
function iniciarSopa() {

    const $ = id => document.getElementById(id);

    let datos;
    let palabras;
    let nivel;
    let inicio;
    let reloj;

    let primera = null;
    let origen = null;

    let encontradas = new Set();

    const tablero = $("tablero");
    const configuracion = $("configuracion");
    const juego = $("juego");

    // Cronómetro
    function tiempo() {

        const segundos = Math.floor(
            (Date.now() - inicio) / 1000
        );

        const minutos = String(
            Math.floor(segundos / 60)
        ).padStart(2, "0");

        const restantes = String(
            segundos % 60
        ).padStart(2, "0");

        $("tiempo").textContent =
            minutos + ":" + restantes;
    }

    // Actualizar progreso
    function progreso() {

        $("conteo").textContent =
            `${encontradas.size} / ${palabras.length} encontradas`;

        $("avance").max = palabras.length;

        $("avance").value = encontradas.size;

        if (encontradas.size === palabras.length) {

            tiempo();
            clearInterval(reloj);

            $("mensaje").textContent =
                "¡Felicidades! Completaste la sopa de letras en " +
                $("tiempo").textContent;
        }
    }

    // Crear una nueva partida
    function empezar() {

        datos = crearSopa(palabras, nivel);

        encontradas = new Set();

        primera = null;
        origen = null;

        tablero.replaceChildren();

        tablero.style.gridTemplateColumns =
            `repeat(${datos.n}, minmax(0, 1fr))`;

        datos.letras.forEach((letra, i) => {

            const boton = document.createElement("button");

            boton.type = "button";
            boton.textContent = letra;
            boton.dataset.i = i;

            boton.setAttribute(
                "aria-label",
                `${letra}, fila ${Math.floor(i / datos.n) + 1}, columna ${i % datos.n + 1}`
            );

            boton.addEventListener("click", e => {

                if (e.detail === 0) {
                    elegir(i);
                }
            });

            tablero.appendChild(boton);
        });

        $("palabras").replaceChildren();

        palabras.forEach(palabra => {

            const li = document.createElement("li");

            li.textContent = palabra;
            li.dataset.p = palabra;

            $("palabras").appendChild(li);
        });

        $("mensaje").textContent = "";

        clearInterval(reloj);

        inicio = Date.now();

        tiempo();

        reloj = setInterval(tiempo, 1000);

        progreso();
    }

    // Calcular trayectoria
    function ruta(a, b) {

        const n = datos.n;

        const dr =
            Math.floor(b / n) - Math.floor(a / n);

        const dc = b % n - a % n;

        if (
            dr && dc &&
            Math.abs(dr) !== Math.abs(dc)
        ) {
            return [];
        }

        return Array.from(
            {
                length: Math.max(
                    Math.abs(dr),
                    Math.abs(dc)
                ) + 1
            },
            (_, k) =>
                a + k * (
                    Math.sign(dr) * n +
                    Math.sign(dc)
                )
        );
    }

    // Comprobar palabra seleccionada
    function elegir(i) {

        if (encontradas.size === palabras.length) {
            return;
        }

        if (primera === null) {

            primera = i;

            tablero.children[i]
                .classList.add("elegida");

            return;
        }

        const indices = ruta(primera, i);

        tablero.children[primera]
            .classList.remove("elegida");

        primera = null;

        const texto = indices
            .map(k => datos.letras[k])
            .join("");

        const invertida = [...texto]
            .reverse()
            .join("");

        const palabra = [texto, invertida].find(
            p => palabras.includes(p) &&
            !encontradas.has(p)
        );

        if (palabra) {

            encontradas.add(palabra);

            indices.forEach(k => {

                tablero.children[k]
                    .classList.add("encontrada");

                tablero.children[k]
                    .classList.remove("pista");
            });

            [...$("palabras").children]
                .find(li => li.dataset.p === palabra)
                .classList.add("lista-ok");

            $("mensaje").textContent =
                "¡Correcto! Encontraste " + palabra;

            progreso();

        } else {

            $("mensaje").textContent =
                "Palabra incorrecta. Intenta nuevamente.";
        }
    }

    // Detectar posición del ratón o dedo
    function indice(e) {

        const boton = document
            .elementFromPoint(e.clientX, e.clientY)
            ?.closest("button[data-i]");

        return boton && tablero.contains(boton)
            ? Number(boton.dataset.i)
            : null;
    }

    // Selección con ratón y pantalla táctil
    tablero.addEventListener("pointerdown", e => {

        if (e.button !== 0) return;

        origen = indice(e);

        if (origen !== null) {

            tablero.setPointerCapture(e.pointerId);
        }
    });

    tablero.addEventListener("pointerup", e => {

        const fin = indice(e);

        if (origen !== null && fin !== null) {

            if (origen !== fin) {

                if (primera !== null) {

                    tablero.children[primera]
                        .classList.remove("elegida");
                }

                primera = null;

                elegir(origen);
                elegir(fin);

            } else {

                elegir(fin);
            }
        }

        origen = null;
    });

    tablero.addEventListener("pointercancel", () => {

        origen = null;
    });

    // Sistema de pistas
    $("pista").onclick = () => {

        const palabra = palabras.find(
            p => !encontradas.has(p)
        );

        if (!palabra) return;

        tablero.querySelectorAll(".pista")
            .forEach(boton =>
                boton.classList.remove("pista")
            );

        tablero.children[datos.rutas[palabra][0]]
            .classList.add("pista");

        $("mensaje").textContent =
            "Busca " + palabra + " desde la letra marcada.";
    };

    // Reiniciar partida
    $("reiniciar").onclick = empezar;

    // Volver a la pantalla del tema sin perder lo que ya escribiste
    $("cambiar-tema").onclick = () => {
        clearInterval(reloj);
        juego.hidden = true;
        configuracion.hidden = false;
        $("tema").focus();
    };

    // Generar sopa mediante inteligencia artificial
    $("sopa-form").onsubmit = async e => {

        e.preventDefault();

        // En el modo de prueba la IA se puede usar una vez por herramienta
        if (!puedeUsarIA("sopa")) {
            return mostrarMuroRegistro(
                "En la prueba puedes generar una sopa de letras con IA. Crea tu cuenta para usarla sin límite."
            );
        }

        $("generar").disabled = true;

        $("estado").textContent =
            "Generando sopa de letras...";

        try {

            let material = $("material").value;

            const archivo = $("archivo").files[0];

            if (archivo) {

                if (archivo.size > 12 * 1024 * 1024) {

                    throw new Error(
                        "El archivo supera los 12 MB."
                    );
                }

                const respuesta = await fetch(
                    "/api/extraer?nombre=" +
                    encodeURIComponent(archivo.name),
                    {
                        method: "POST",
                        headers: {
                            "Content-Type":
                                "application/octet-stream"
                        },
                        body: archivo
                    }
                );

                const resultado = await respuesta.json();

                if (!respuesta.ok) {

                    throw new Error(
                        resultado.error ||
                        "No se pudo leer el documento."
                    );
                }

                material += "\n" + resultado.texto;
            }

            const nuevoNivel = $("nivel").value;

            const respuesta = await fetch("/api/sopa", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    tema: $("tema").value,

                    dificultad: nuevoNivel,

                    material: material.slice(0, 15000)
                })
            });

            const resultado = await respuesta.json();

            registrarUsoIA("sopa"); // la llamada ya se hizo, se cuenta aunque falle después

            if (!respuesta.ok) {

                throw new Error(
                    resultado.error ||
                    "No se pudo generar la sopa de letras."
                );
            }

            if (!Array.isArray(resultado.palabras)) {
                throw new Error("Respuesta de IA no válida.");
            }

            const nuevasPalabras = [...new Set(
                resultado.palabras.map(normalizarSopa)
            )].filter(p =>
                p.length >= 3 &&
                p.length <= nivelesSopa[nuevoNivel].n
            );

            if (!nuevasPalabras.length) {
                throw new Error("No se recibieron palabras válidas.");
            }

            palabras = nuevasPalabras;

            nivel = nuevoNivel;

            $("titulo-juego").textContent =
                resultado.tema || $("tema").value;

            empezar();

            $("estado").textContent = "";

            configuracion.hidden = true;
            juego.hidden = false;
            window.scrollTo(0, 0);

        } catch (error) {

            $("estado").textContent = error.message;

        } finally {

            $("generar").disabled = false;
        }
    };
}