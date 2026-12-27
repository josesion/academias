# Superficie: Chat por academia

Modo: Operate. Rutas objetivo: `ChatAlumno.tsx` y `ChatGestion.tsx`.

El titular administra salas de una academia desde una lista y puede abrir sus conversaciones para consultar el historial y los mensajes en vivo; alumnos con inscripción vigente y tutores validados por un vínculo activo acceden a conversaciones grupales de texto. La tarea principal del alumno es cambiar de sala, leer mensajes cronológicos y responder; la conversación también permite consultar quiénes están conectados a esa sala. El titular crea, edita y cierra salas sin salir del listado. Mantener el tema y los controles actualmente servidos por ELPHIS, la autorización del servidor, el contexto `dni_alumno`, el historial paginado y la navegación protegida. No agregar mensajes privados, medios, reacciones ni señales de lectura/escritura.

## Direction contract

THESIS: La conversación se lee como filas claras de identidad, hora y texto, junto a una lista de salas que no desaparece en escritorio.

OWN-WORLD: Heredar el tema actual de ELPHIS desde `app.css`: fondo grafito, superficies de carbón, tinta clara y azul de selección; usar bordes completos, foco visible y los radios existentes, sin tocar el tema global.

STORY: El alumno identifica el espacio abierto, lee el hilo en orden y envía texto; si participa por un menor, cada mensaje conserva al tutor como emisor y nombra al alumno representado. El titular ve primero sus salas y gestiona su estado desde allí.

FIRST VIEWPORT: En escritorio, título y selector de alumno arriba; una columna izquierda contiene salas y selección activa; la conversación ocupa el resto, con autor/hora alineados en una columna, texto en otra, acceso compacto a los participantes en línea y el compositor anclado abajo. En móvil, la conversación ocupa la pantalla y el listado queda detrás de “Salas”. La gestión abre con el listado y el botón “Crear sala”; cada sala abierta ofrece “Ver conversación”.

FORM: “Conversación en filas”, tercera opción de la mano; seed: seed:a3b7841600541ccf.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance