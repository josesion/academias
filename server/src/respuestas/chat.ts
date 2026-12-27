import { CodigoEstadoHTTP } from "../tipados/generico";

const errorServidor = {
    status: CodigoEstadoHTTP.ERROR_INTERNO_SERVIDOR,
    msg: "Error en el servidor, por favor intente nuevamente"
} as const;

export const MAPA_CHAT: Record<string, { status: CodigoEstadoHTTP; msg: string }> = {
    ERROR_SERVIDOR: errorServidor,
    CHAT_SALAS_LISTADAS: { status: CodigoEstadoHTTP.OK, msg: "Salas de chat de la academia." },
    CHAT_SALAS_ALUMNO: { status: CodigoEstadoHTTP.OK, msg: "Salas disponibles para el alumno." },
    CHAT_CATEGORIAS_LISTADAS: { status: CodigoEstadoHTTP.OK, msg: "Categorías y canales disponibles." },
    CHAT_CATEGORIA_CREADA: { status: CodigoEstadoHTTP.CREADO, msg: "Categoría creada." },
    CHAT_CATEGORIA_MODIFICADA: { status: CodigoEstadoHTTP.OK, msg: "Categoría modificada." },
    CHAT_CATEGORIA_DESACTIVADA: { status: CodigoEstadoHTTP.OK, msg: "Categoría desactivada." },
    CHAT_SALA_CREADA: { status: CodigoEstadoHTTP.CREADO, msg: "Sala creada correctamente." },
    CHAT_SALA_MODIFICADA: { status: CodigoEstadoHTTP.OK, msg: "Sala modificada correctamente." },
    CHAT_SALA_CERRADA: { status: CodigoEstadoHTTP.OK, msg: "Sala cerrada correctamente." },
    CHAT_SALA_ELIMINADA: { status: CodigoEstadoHTTP.OK, msg: "Sala eliminada correctamente." },
    CHAT_HISTORIAL: { status: CodigoEstadoHTTP.OK, msg: "Historial de la sala." },
    CHAT_MENSAJE_CREADO: { status: CodigoEstadoHTTP.CREADO, msg: "Mensaje enviado." },
    CHAT_HILO_LISTADO: { status: CodigoEstadoHTTP.OK, msg: "Respuestas del hilo." },
    CHAT_FIJADOS_LISTADOS: { status: CodigoEstadoHTTP.OK, msg: "Mensajes fijados." },
    CHAT_FIJADO_ACTUALIZADO: { status: CodigoEstadoHTTP.OK, msg: "Estado de fijado actualizado." },
    CHAT_MENSAJE_ELIMINADO: { status: CodigoEstadoHTTP.OK, msg: "Mensaje eliminado." },
    CHAT_REACCION_ACTUALIZADA: { status: CodigoEstadoHTTP.OK, msg: "Reacción actualizada." },
    CHAT_SILENCIOS_LISTADOS: { status: CodigoEstadoHTTP.OK, msg: "Alumnos silenciados en el canal." },
    CHAT_SILENCIO_ACTUALIZADO: { status: CodigoEstadoHTTP.OK, msg: "Silencio actualizado." },
    PROHIBIDO: { status: CodigoEstadoHTTP.PROHIBIDO, msg: "No tienes permiso para esta operación." },
    ACADEMIA_NO_DISPONIBLE: { status: CodigoEstadoHTTP.PROHIBIDO, msg: "No se pudo identificar la academia." },
    SALA_NO_EXISTE: { status: CodigoEstadoHTTP.NO_ENCONTRADO, msg: "La sala no existe en esta academia." },
    CHAT_CATEGORIA_NO_EXISTE: { status: CodigoEstadoHTTP.NO_ENCONTRADO, msg: "La categoría no existe en esta escuela." },
    CHAT_CATEGORIA_CON_SALAS: { status: CodigoEstadoHTTP.CONFLICTO, msg: "La categoría todavía tiene canales activos." },
    CHAT_SOLO_LECTURA: { status: CodigoEstadoHTTP.CONFLICTO, msg: "Este canal es de solo lectura." },
    CHAT_USUARIO_SILENCIADO: { status: CodigoEstadoHTTP.PROHIBIDO, msg: "No puedes escribir en este canal." },
    CHAT_MENSAJE_NO_EXISTE: { status: CodigoEstadoHTTP.NO_ENCONTRADO, msg: "El mensaje no existe en este canal." },
    CONTEXTO_ALUMNO_NO_PERMITIDO: { status: CodigoEstadoHTTP.PROHIBIDO, msg: "El contexto de alumno no está permitido para esta cuenta." },
    ALUMNO_NO_AUTORIZADO: { status: CodigoEstadoHTTP.PROHIBIDO, msg: "No se verificó un alumno o vínculo activo." },
    CHAT_NO_AUTORIZADO: { status: CodigoEstadoHTTP.PROHIBIDO, msg: "No tienes acceso a esta sala." }
};