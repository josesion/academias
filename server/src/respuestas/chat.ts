import { CodigoEstadoHTTP } from "../tipados/generico";

const errorServidor = {
    status: CodigoEstadoHTTP.ERROR_INTERNO_SERVIDOR,
    msg: "Error en el servidor, por favor intente nuevamente"
} as const;

export const MAPA_CHAT: Record<string, { status: CodigoEstadoHTTP; msg: string }> = {
    ERROR_SERVIDOR: errorServidor,
    CHAT_SALAS_LISTADAS: { status: CodigoEstadoHTTP.OK, msg: "Salas de chat de la academia." },
    CHAT_SALAS_ALUMNO: { status: CodigoEstadoHTTP.OK, msg: "Salas disponibles para el alumno." },
    CHAT_SALA_CREADA: { status: CodigoEstadoHTTP.OK, msg: "Sala creada correctamente." },
    CHAT_SALA_MODIFICADA: { status: CodigoEstadoHTTP.OK, msg: "Sala modificada correctamente." },
    CHAT_SALA_CERRADA: { status: CodigoEstadoHTTP.OK, msg: "Sala cerrada correctamente." },
    CHAT_HISTORIAL: { status: CodigoEstadoHTTP.OK, msg: "Historial de la sala." },
    PROHIBIDO: { status: CodigoEstadoHTTP.PROHIBIDO, msg: "No tienes permiso para esta operación." },
    ACADEMIA_NO_DISPONIBLE: { status: CodigoEstadoHTTP.PROHIBIDO, msg: "No se pudo identificar la academia." },
    SALA_NO_EXISTE: { status: CodigoEstadoHTTP.NO_ENCONTRADO, msg: "La sala no existe en esta academia." },
    ALUMNO_NO_AUTORIZADO: { status: CodigoEstadoHTTP.PROHIBIDO, msg: "No se verificó un alumno o vínculo activo." },
    CHAT_NO_AUTORIZADO: { status: CodigoEstadoHTTP.PROHIBIDO, msg: "No tienes acceso a esta sala." }
};