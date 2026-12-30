import { performance } from "perf_hooks";
import { method as dataSalud } from "../data/salud.data";
import { method as servicioTelemetria } from "./telemetria.servicio";
import type { SnapshotTelemetria } from "./telemetria.servicio";
import { obtenerEstadisticasPool } from "../utils/telemetriaMysql";
import type { EstadisticasPoolMysql } from "../utils/telemetriaMysql";
import { TipadoData } from "../tipados/tipado.data";
import { tryCatchDatos } from "../utils/tryCatchBD";

/** Contrato del diagnóstico entregado al panel administrativo. */
export interface DiagnosticoSalud {
    mysql: {
        estado: "ok" | "error";
        latenciaMs: number;
        pool: EstadisticasPoolMysql;
    };
    node: {
        uptime: number;
        memoriaMb: {
            rss: number;
            heapUsed: number;
            heapTotal: number;
        };
    };
    alertas: SnapshotTelemetria;
}

/** Convierte bytes a megabytes con dos decimales para el payload de salud. */
const convertirAMegabytes = (bytes: number): number =>
    Math.round((bytes / (1024 * 1024)) * 100) / 100;

// Un fallo del ping se reporta como estado MySQL; el resto del diagnóstico sigue disponible.
const obtenerSalud = tryCatchDatos(async (): Promise<TipadoData<DiagnosticoSalud>> => {
    const inicio = performance.now();
    let estadoMysql: "ok" | "error" = "ok";
    let latenciaMs = 0;

    try {
        const resultadoPing = await dataSalud.pingMysql();
        if (resultadoPing.error) {
            estadoMysql = "error";
        }
    } catch {
        estadoMysql = "error";
    } finally {
        latenciaMs = Math.round((performance.now() - inicio) * 100) / 100;
    }

    const resultadoAlertas = await servicioTelemetria.obtenerAlertas();
    if (!resultadoAlertas.error && resultadoAlertas.data) {
        const memoria = process.memoryUsage();

        return {
            error: false,
            message: "Diagnóstico de salud obtenido",
            code: "SALUD_OK",
            data: {
                mysql: {
                    estado: estadoMysql,
                    latenciaMs,
                    pool: obtenerEstadisticasPool(),
                },
                node: {
                    uptime: process.uptime(),
                    memoriaMb: {
                        rss: convertirAMegabytes(memoria.rss),
                        heapUsed: convertirAMegabytes(memoria.heapUsed),
                        heapTotal: convertirAMegabytes(memoria.heapTotal),
                    },
                },
                alertas: resultadoAlertas.data,
            },
        };
    }

    return {
        error: true,
        message: "No se pudo completar el diagnóstico de salud",
        code: "ERROR_SERVIDOR",
    };
});

/** Vacía los buffers del servicio de telemetría y adapta su resultado al contrato de Salud. */
const limpiarAlertas = tryCatchDatos(async (): Promise<TipadoData<void>> => {
    const resultado = await servicioTelemetria.limpiarAlertas();

    if (!resultado.error) {
        return {
            error: false,
            message: "Alertas de telemetría limpiadas",
            code: "ALERTAS_LIMPIADAS",
        };
    }

    return {
        error: true,
        message: "No se pudieron limpiar las alertas de telemetría",
        code: "ERROR_SERVIDOR",
    };
});

export const method = {
    obtenerSalud,
    limpiarAlertas,
};