---
version: 1
slug: "src-pagina-privado-chat-chatalumno-tsx"
primary_target: "src/pagina/privado/Chat/ChatAlumno.tsx"
related_targets: ["src/pagina/privado/Chat/ChatGestion.tsx"]
---

# Superficie: Chat por academia

Modo: Operate. Rutas objetivo: `ChatAlumno.tsx` y `ChatGestion.tsx`.

El titular administra salas de una academia desde una lista; alumnos con inscripción vigente y tutores validados por un vínculo activo acceden a conversaciones grupales de texto y pueden abrir hilos privados con participantes conectados de esa misma sala. La tarea principal es cambiar de sala, leer mensajes cronológicos y responder; desde presencia se puede abrir un panel privado, volver al grupo y bloquear/desbloquear a la otra persona. Los indicadores compactos de mensajes no leídos muestran cantidades por persona y sala, y se actualizan al abrir el contenido correspondiente; el historial privado queda disponible solo para sus dos participantes y el titular no puede inspeccionarlo salvo que participe. Mantener el tema y los controles actualmente servidos por ELPHIS, la autorización del servidor, el contexto `dni_alumno`, el historial paginado y la navegación protegida; no agregar medios ni reacciones.

## Direction contract

THESIS: La conversación se lee como filas claras de identidad, hora y texto, junto a una lista de salas que no desaparece en escritorio.

OWN-WORLD: Heredar el tema actual de ELPHIS desde `app.css`: fondo grafito, superficies de carbón, tinta clara y azul de selección; usar bordes completos, foco visible y los radios existentes, sin tocar el tema global.

STORY: El alumno identifica el espacio abierto, lee el hilo grupal en orden y envía texto; si participa por un menor, cada mensaje conserva al tutor como emisor y nombra al alumno representado. Desde participantes conectados puede abrir un hilo privado independiente, bloquear mensajes en ambas direcciones y volver al grupo. El titular ve primero sus salas y gestiona su estado desde allí, sin acceso administrativo al contenido privado ajeno.

FIRST VIEWPORT: En escritorio, título y selector de alumno arriba; una columna izquierda contiene salas y selección activa; la conversación ocupa el resto, con presencia compacta, autor/hora alineados en una columna, texto en otra y el compositor anclado abajo. Elegir “Chat privado” en un participante conectado cambia el área de conversación a un panel privado con nombre, estado del bloqueo y regreso al grupo. En móvil, la conversación ocupa la pantalla y el listado queda detrás de “Salas”; el panel privado conserva controles táctiles y scroll propio.

FORM: “Conversación en filas”, tercera opción de la mano; seed: seed:a3b7841600541ccf.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
