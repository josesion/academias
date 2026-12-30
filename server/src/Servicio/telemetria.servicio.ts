import {
    method as dataTelemetria,
    limpiarAlertas as limpiarEnData,
    obtenerAlertas as obtenerDesdeData,
    registrarConsulta,
    registrarError500,
    registrarRespuesta,
} from "../data/telemetria.data";
import { tryCatchDatos } from "../utils/tryCatchBD";
import { TipadoData } from "../tipados/tipado.data";

/** Datos mínimos de una consulta SQL que superó el umbral de telemetría. */
export interface AlertaConsultaLenta {
    sql: string;
    duracionMs: number;
    fecha: string;
    nivel: "advertencia" | "critico";
}

/** Datos de una respuesta HTTP lenta o con un status de error. */
export interface AlertaRespuestaHttp {
    metodo: string;
    ruta: string;
    statusCode: number;
    duracionMs: number;
    fecha: string;
    id_escuela?: number | string;
}

/** Resumen seguro de un error 500, sin guardar el objeto Error completo. */
export interface AlertaErrorHttp500 {
    metodo?: string;
    ruta?: string;
    statusCode: 500;
    mensaje: string;
    fecha: string;
}

/** Conteo y registros retenidos para una categoría de alertas. */
export interface GrupoAlertas<T> {
    cantidad: number;
    registros: T[];
}

/** Snapshot de las categorías de telemetría disponibles en memoria. */
export interface SnapshotTelemetria {
    consultasLentas: GrupoAlertas<AlertaConsultaLenta>;
    respuestasHttp: GrupoAlertas<AlertaRespuestaHttp>;
    errores500: GrupoAlertas<AlertaErrorHttp500>;
}

/** Registra consultas de al menos 300 ms, truncando el SQL y omitiendo parámetros. */
export const registrarConsultaLenta = (sql: string, duracionMs: number): void => {
    if (!Number.isFinite(duracionMs) || duracionMs < 300) {
        return;
    }

    registrarConsulta({
        sql: sql.slice(0, 200),
        duracionMs,
        fecha: new Date().toISOString(),
        nivel: duracionMs >= 1000 ? "critico" : "advertencia",
    });
};

/** Guarda respuestas de al menos 500 ms o con status HTTP 500 o superior. */
export const registrarRespuestaHttp = (
    alerta: Omit<AlertaRespuestaHttp, "fecha">,
): void => {
    if (alerta.duracionMs < 500 && alerta.statusCode < 500) {
        return;
    }

    registrarRespuesta({
        ...alerta,
        fecha: new Date().toISOString(),
    });
};

/** Guarda un resumen del error global sin modificar la respuesta HTTP. */
export const registrarErrorHttp500 = (
    alerta: Omit<AlertaErrorHttp500, "fecha" | "statusCode">,
): void => {
    registrarError500({
        ...alerta,
        statusCode: 500,
        fecha: new Date().toISOString(),
    });
};

/** Lee el snapshot síncrono que consumen los adaptadores de captura. */
export const obtenerAlertasTelemetria = (): SnapshotTelemetria => obtenerDesdeData();

/** Vacía inmediatamente los buffers en memoria de todas las categorías. */
export const limpiarAlertasTelemetria = (): void => {
    limpiarEnData();
};

const obtenerAlertas = tryCatchDatos(async (): Promise<TipadoData<SnapshotTelemetria>> => {
    const resultado = await dataTelemetria.obtenerAlertas();

    if (!resultado.error && resultado.data) {
        return {
            error: false,
            message: "Alertas de telemetría obtenidas",
            data: resultado.data,
            code: "TELEMETRIA_OK",
        };
    }

    return {
        error: true,
        message: "No se pudieron obtener las alertas de telemetría",
        code: "ERROR_SERVIDOR",
    };
});

const limpiarAlertas = tryCatchDatos(async (): Promise<TipadoData<void>> => {
    const resultado = await dataTelemetria.limpiarAlertas();

    if (!resultado.error) {
        return {
            error: false,
            message: "Alertas de telemetría limpiadas",
            code: "TELEMETRIA_LIMPIADA",
        };
    }

    return {
        error: true,
        message: "No se pudieron limpiar las alertas de telemetría",
        code: "ERROR_SERVIDOR",
    };
});

export const method = {
    obtenerAlertas,
    limpiarAlertas,
};