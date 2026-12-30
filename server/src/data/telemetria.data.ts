import { tryCatchDatos } from "../utils/tryCatchBD";
import { crearBufferRotativo } from "../hooks/telemetriaBuffer.hook";
import { TipadoData } from "../tipados/tipado.data";
import type {
    AlertaConsultaLenta,
    AlertaErrorHttp500,
    AlertaRespuestaHttp,
    SnapshotTelemetria,
} from "../Servicio/telemetria.servicio";

const MAX_REGISTROS = 100;

// Cada categoría tiene su propio límite para que una clase de alerta no desplace a las demás.
const consultasLentas = crearBufferRotativo<AlertaConsultaLenta>(MAX_REGISTROS);
const respuestasHttp = crearBufferRotativo<AlertaRespuestaHttp>(MAX_REGISTROS);
const errores500 = crearBufferRotativo<AlertaErrorHttp500>(MAX_REGISTROS);

/** Agrega una consulta lenta al buffer rotativo; no ejecuta ni persiste SQL. */
export const registrarConsulta = (alerta: AlertaConsultaLenta): void => {
    consultasLentas.agregar(alerta);
};

/** Agrega una respuesta lenta o con error HTTP al buffer correspondiente. */
export const registrarRespuesta = (alerta: AlertaRespuestaHttp): void => {
    respuestasHttp.agregar(alerta);
};

/** Agrega el resumen de un error 500 capturado por el manejador global. */
export const registrarError500 = (alerta: AlertaErrorHttp500): void => {
    errores500.agregar(alerta);
};

const obtenerGrupo = <T extends object>(buffer: ReturnType<typeof crearBufferRotativo<T>>) => ({
    cantidad: buffer.cantidad(),
    registros: buffer.obtener(),
});

/** Devuelve conteos y copias recientes de los tres buffers independientes. */
export const obtenerAlertas = (): SnapshotTelemetria => ({
    consultasLentas: obtenerGrupo(consultasLentas),
    respuestasHttp: obtenerGrupo(respuestasHttp),
    errores500: obtenerGrupo(errores500),
});

/** Elimina en memoria todos los registros de telemetría. */
export const limpiarAlertas = (): void => {
    consultasLentas.limpiar();
    respuestasHttp.limpiar();
    errores500.limpiar();
};

const consultarAlertas = tryCatchDatos(async (): Promise<TipadoData<SnapshotTelemetria>> => ({
    error: false,
    message: "Alertas de telemetría obtenidas",
    data: obtenerAlertas(),
    code: "TELEMETRIA_OK",
}));

const limpiarAlertasEnMemoria = tryCatchDatos(async (): Promise<TipadoData<void>> => {
    limpiarAlertas();

    return {
        error: false,
        message: "Alertas de telemetría limpiadas",
        code: "ALERTAS_LIMPIADAS",
    };
});

export const method = {
    obtenerAlertas: consultarAlertas,
    limpiarAlertas: limpiarAlertasEnMemoria,
};