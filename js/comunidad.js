/* HABIT FLOW - COMUNIDAD
   Publicaciones, Me gusta, comentarios,
   edición y eliminación por autor.
*/

(() => {
  "use strict";

  const CLAVE = "hf_comunidad_v1";
  const sesion = obtenerSesion();

  if (!sesion || !sesion.id) return;

  const feed = document.getElementById("feed");
  const form = document.getElementById("form-publicacion");
  const textarea = document.getElementById("texto-publicacion");
  const contador = document.getElementById("contador-publicacion");
  const mensaje = document.getElementById("mensaje-comunidad");
  const total = document.getElementById("total-publicaciones");

  let publicaciones = [];
  let publicacionEnEdicion = null;
  const comentariosAbiertos = new Set();

  try {
    const datos = JSON.parse(
      localStorage.getItem(CLAVE) || "[]"
    );
    publicaciones = Array.isArray(datos) ? datos : [];
  } catch {
    mensaje.textContent =
      "No se pudieron recuperar las publicaciones.";
  }

  function guardar(nuevasPublicaciones) {
    try {
      localStorage.setItem(
        CLAVE,
        JSON.stringify(nuevasPublicaciones)
      );
      publicaciones = nuevasPublicaciones;
      mensaje.textContent = "";
      return true;
    } catch {
      mensaje.textContent =
        "No se pudieron guardar los cambios.";
      return false;
    }
  }

  function crearElemento(etiqueta, clase = "", texto) {
    const elemento = document.createElement(etiqueta);

    if (clase) elemento.className = clase;
    if (texto !== undefined) {
      elemento.textContent = texto;
    }

    return elemento;
  }

  function fecha(valor) {
    return new Date(valor).toLocaleString("es-MX", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  }

  function crearBoton(texto, accion, clase = "") {
    const boton = crearElemento(
      "button",
      `comunidad__accion ${clase}`.trim(),
      texto
    );

    boton.type = "button";
    boton.addEventListener("click", accion);

    return boton;
  }

  // Verificar quién creó la publicación
  function esAutor(publicacion) {
    return publicacion.autorId === sesion.id;
  }

  function modificarPublicacion(id, crearVersion) {
    const anterior = publicaciones.find(
      p => p.id === id
    );

    if (!anterior) return false;

    const nuevas = publicaciones.map(p =>
      p.id === id ? crearVersion(p) : p
    );

    return guardar(nuevas);
  }

  // EDITAR PUBLICACIÓN
  function iniciarEdicion(id) {
    const publicacion = publicaciones.find(
      p => p.id === id
    );

    if (!publicacion || !esAutor(publicacion)) {
      return;
    }

    publicacionEnEdicion = id;
    renderizar();

    const campo = document.querySelector(
      ".comunidad__editar-textarea"
    );

    if (campo) campo.focus();
  }

  // ELIMINAR PUBLICACIÓN
  function eliminarPublicacion(id) {
    const publicacion = publicaciones.find(
      p => p.id === id
    );

    if (!publicacion || !esAutor(publicacion)) {
      return;
    }

    const confirmar = window.confirm(
      "¿Seguro que deseas eliminar esta publicación? " +
      "También se eliminarán sus comentarios y Me gusta."
    );

    if (!confirmar) return;

    const nuevas = publicaciones.filter(
      p => p.id !== id
    );

    if (guardar(nuevas)) {
      comentariosAbiertos.delete(id);
      publicacionEnEdicion = null;
      renderizar();
    }
  }

  // FORMULARIO PARA EDITAR
  function agregarEditor(publicacion, tarjeta) {
    const editor = crearElemento(
      "form",
      "comunidad__editor"
    );

    const campo = crearElemento(
      "textarea",
      "comunidad__editar-textarea"
    );

    campo.value = publicacion.texto;
    campo.maxLength = 1000;
    campo.rows = 4;
    campo.required = true;

    const acciones = crearElemento(
      "div",
      "comunidad__editor-acciones"
    );

    const cancelar = crearBoton(
      "Cancelar",
      () => {
        publicacionEnEdicion = null;
        renderizar();
      }
    );

    const guardarCambios = crearElemento(
      "button",
      "comunidad__boton",
      "Guardar cambios"
    );

    guardarCambios.type = "submit";

    acciones.append(cancelar, guardarCambios);
    editor.append(campo, acciones);

    editor.addEventListener("submit", evento => {
      evento.preventDefault();

      const texto = campo.value.trim();

      if (!texto) {
        mensaje.textContent =
          "La publicación no puede estar vacía.";
        return;
      }

      const actual = publicaciones.find(
        p => p.id === publicacion.id
      );

      if (!actual || !esAutor(actual)) {
        return;
      }

      const correcto = modificarPublicacion(
        publicacion.id,
        p => ({
          ...p,
          texto,
          editado: Date.now()
        })
      );

      if (correcto) {
        publicacionEnEdicion = null;
        renderizar();
      }
    });

    tarjeta.append(editor);
  }

  // MOSTRAR PUBLICACIONES
  function renderizar() {
    feed.replaceChildren();

    total.textContent =
      `${publicaciones.length} ` +
      (publicaciones.length === 1
        ? "publicación"
        : "publicaciones");

    if (!publicaciones.length) {
      feed.append(
        crearElemento(
          "div",
          "comunidad__vacio",
          "Todavía no hay publicaciones. ¡Inicia la conversación!"
        )
      );
      return;
    }

    const ordenadas = [...publicaciones].sort(
      (a, b) => b.creado - a.creado
    );

    ordenadas.forEach(publicacion => {
      const tarjeta = crearElemento(
        "article",
        "comunidad__post"
      );

      const cabecera = crearElemento(
        "div",
        "comunidad__post-cabecera"
      );

      const autor = crearElemento(
        "div",
        "comunidad__autor"
      );

      const avatar = crearElemento(
        "div",
        "comunidad__avatar",
        (publicacion.autorNombre || "?")
          .slice(0, 1)
          .toUpperCase()
      );

      const informacion = crearElemento("div");

      informacion.append(
        crearElemento(
          "strong",
          "",
          publicacion.autorNombre || "Estudiante"
        ),
        crearElemento(
          "span",
          "comunidad__fecha",
          fecha(publicacion.creado) +
          (publicacion.editado ? " · Editada" : "")
        )
      );

      autor.append(avatar, informacion);
      cabecera.append(autor);

      // SOLO EL AUTOR VE EDITAR Y ELIMINAR
      if (esAutor(publicacion)) {
        const opciones = crearElemento(
          "div",
          "comunidad__opciones-autor"
        );

        const editar = crearBoton(
          "Editar",
          () => iniciarEdicion(publicacion.id),
          "comunidad__accion--editar"
        );

        const eliminar = crearBoton(
          "Eliminar",
          () => eliminarPublicacion(publicacion.id),
          "comunidad__accion--eliminar"
        );

        opciones.append(editar, eliminar);
        cabecera.append(opciones);
      }

      tarjeta.append(cabecera);

      if (
        publicacionEnEdicion === publicacion.id &&
        esAutor(publicacion)
      ) {
        agregarEditor(publicacion, tarjeta);
      } else {
        tarjeta.append(
          crearElemento(
            "p",
            "comunidad__texto",
            publicacion.texto
          )
        );
      }

      // ME GUSTA
      const acciones = crearElemento(
        "div",
        "comunidad__post-acciones"
      );

      const likes = Array.isArray(publicacion.likes)
        ? publicacion.likes
        : [];

      const dioLike = likes.includes(sesion.id);

      const meGusta = crearBoton(
        `${dioLike ? "♥" : "♡"} Me gusta · ${likes.length}`,
        () => {
          const correcto = modificarPublicacion(
            publicacion.id,
            p => {
              const actuales = Array.isArray(p.likes)
                ? p.likes
                : [];

              return {
                ...p,
                likes: actuales.includes(sesion.id)
                  ? actuales.filter(
                      id => id !== sesion.id
                    )
                  : [...actuales, sesion.id]
              };
            }
          );

          if (correcto) renderizar();
        }
      );

      meGusta.setAttribute(
        "aria-pressed",
        String(dioLike)
      );

      // COMENTARIOS
      const comentarios = Array.isArray(
        publicacion.comentarios
      )
        ? publicacion.comentarios
        : [];

      const verComentarios = crearBoton(
        `Comentarios · ${comentarios.length}`,
        () => {
          if (comentariosAbiertos.has(publicacion.id)) {
            comentariosAbiertos.delete(publicacion.id);
          } else {
            comentariosAbiertos.add(publicacion.id);
          }
          renderizar();
        }
      );

      acciones.append(meGusta, verComentarios);
      tarjeta.append(acciones);

      const seccionComentarios = crearElemento(
        "div",
        "comunidad__comentarios"
      );

      seccionComentarios.hidden =
        !comentariosAbiertos.has(publicacion.id);

      if (!comentarios.length) {
        seccionComentarios.append(
          crearElemento(
            "p",
            "comunidad__fecha",
            "Todavía no hay comentarios."
          )
        );
      }

      comentarios.forEach(comentario => {
        const bloque = crearElemento(
          "div",
          "comunidad__comentario"
        );

        bloque.append(
          crearElemento(
            "strong",
            "",
            comentario.autorNombre || "Estudiante"
          ),
          crearElemento(
            "span",
            "comunidad__fecha",
            fecha(comentario.creado)
          ),
          crearElemento(
            "p",
            "",
            comentario.texto
          )
        );

        seccionComentarios.append(bloque);
      });

      const formComentario = crearElemento(
        "form",
        "comunidad__comentario-form"
      );

      const entrada = crearElemento("input");
      entrada.type = "text";
      entrada.maxLength = 500;
      entrada.required = true;
      entrada.placeholder = "Escribe un comentario...";

      const enviar = crearElemento(
        "button",
        "",
        "Enviar"
      );

      enviar.type = "submit";

      formComentario.append(entrada, enviar);

      formComentario.addEventListener(
        "submit",
        evento => {
          evento.preventDefault();

          const texto = entrada.value.trim();
          if (!texto) return;

          const correcto = modificarPublicacion(
            publicacion.id,
            p => ({
              ...p,
              comentarios: [
                ...(Array.isArray(p.comentarios)
                  ? p.comentarios
                  : []),
                {
                  id: crypto.randomUUID(),
                  autorId: sesion.id,
                  autorNombre: sesion.nombre,
                  texto,
                  creado: Date.now()
                }
              ]
            })
          );

          if (correcto) {
            comentariosAbiertos.add(publicacion.id);
            renderizar();
          }
        }
      );

      seccionComentarios.append(formComentario);
      tarjeta.append(seccionComentarios);
      feed.append(tarjeta);
    });
  }

  // CONTADOR DE CARACTERES
  textarea.addEventListener("input", () => {
    contador.textContent =
      `${textarea.value.length} / 1000`;
  });

  // CREAR PUBLICACIÓN
  form.addEventListener("submit", evento => {
    evento.preventDefault();

    const texto = textarea.value.trim();

    if (!texto) {
      mensaje.textContent =
        "Escribe algo antes de publicar.";
      return;
    }

    const publicacion = {
      id: crypto.randomUUID(),
      autorId: sesion.id,
      autorNombre: sesion.nombre,
      texto,
      creado: Date.now(),
      likes: [],
      comentarios: []
    };

    const correcto = guardar([
      ...publicaciones,
      publicacion
    ]);

    if (correcto) {
      textarea.value = "";
      contador.textContent = "0 / 1000";
      renderizar();
    }
  });

  renderizar();
})();

/*
  NOTA:
  Esta versión utiliza localStorage.
  La comprobación del autor funciona para el
  prototipo, pero no es seguridad real.
  Al integrar el backend, también deberá
  verificarse la autoría en el servidor.
*/