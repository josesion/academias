import { CodigoEstadoHTTP } from "../tipados/generico";

/** Traduce los códigos del servicio de Salud a status y mensajes HTTP públicos. */
export const MAPA_SALUD: Record<string, { status: CodigoEstadoHTTP; msg: string }> = {
    SALUD_OK: { status: CodigoEstadoHTTP.OK, msg: "Diagnóstico de salud obtenido" },
    ALERTAS_LIMPIADAS: { status: CodigoEstadoHTTP.OK, msg: "Alertas de telemetría limpiadas" },
    ERROR_SERVIDOR: { status: CodigoEstadoHTTP.ERROR_INTERNO_SERVIDOR, msg: "Error en el servidor" },
};