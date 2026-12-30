import { performance } from "perf_hooks";
import type { Pool } from "mysql2/promise";
import { registrarConsultaLenta } from "../Servicio/telemetria.servicio";

type MetodoConsulta = (this: unknown, ...args: unknown[]) => Promise<unknown>;

interface ConexionInstrumentable {
    query: MetodoConsulta;
    execute: MetodoConsulta;
}

interface PoolInstrumentable extends ConexionInstrumentable {
    getConnection: (...args: unknown[]) => Promise<ConexionInstrumentable>;
}

export interface EstadisticasPoolMysql {
    disponible: boolean;
    conexionesTotales: number | null;
    conexionesLibres: number | null;
    conexionesEnCola: number | null;
}

// WeakSet evita envolver dos veces el mismo pool o conexión si se inicializa más de una vez.
const poolsInstrumentados = new WeakSet<object>();
const conexionesInstrumentadas = new WeakSet<object>();

/** Informa los datos del pool como no disponibles cuando el driver no los expone de forma pública. */
export const obtenerEstadisticasPool = (): EstadisticasPoolMysql => ({
    disponible: false,
    conexionesTotales: null,
    conexionesLibres: null,
    conexionesEnCola: null,
});

/** Obtiene únicamente el texto SQL del primer argumento, nunca el arreglo de parámetros. */
const extraerSql = (argumento: unknown): string => {
    if (typeof argumento === "string") {
        return argumento;
    }

    if (typeof argumento === "object" && argumento !== null && "sql" in argumento) {
        const sql = (argumento as { sql?: unknown }).sql;
        return typeof sql === "string" ? sql : "";
    }

    return "";
};

/** Conserva el resultado o error original y registra la duración incluso si la consulta falla. */
const medirConsulta = async (
    metodo: MetodoConsulta,
    contexto: unknown,
    argumentos: unknown[],
    ahora: () => number,
): Promise<unknown> => {
    const inicio = ahora();

    try {
        return await metodo.apply(contexto, argumentos);
    } finally {
        registrarConsultaLenta(extraerSql(argumentos[0]), ahora() - inicio);
    }
};

/** Envuelve `query` y `execute` de una conexión adquirida por el pool una sola vez. */
const instrumentarConexion = (
    conexion: ConexionInstrumentable,
    ahora: () => number,
): void => {
    if (conexionesInstrumentadas.has(conexion)) {
        return;
    }

    for (const metodo of ["query", "execute"] as const) {
        const original = conexion[metodo];
        conexion[metodo] = function (...argumentos: unknown[]): Promise<unknown> {
            return medirConsulta(original, conexion, argumentos, ahora);
        };
    }

    conexionesInstrumentadas.add(conexion);
};

/** Instrumenta las consultas directas del pool y sus conexiones adquiridas. */
export const instrumentarPool = (
    poolSinTipar: Pool,
    ahora: () => number = () => performance.now(),
): void => {
    const pool = poolSinTipar as unknown as PoolInstrumentable;

    if (poolsInstrumentados.has(pool)) {
        return;
    }

    for (const metodo of ["query", "execute"] as const) {
        const original = pool[metodo];
        pool[metodo] = function (...argumentos: unknown[]): Promise<unknown> {
            return medirConsulta(original, pool, argumentos, ahora);
        };
    }

    const obtenerConexionOriginal = pool.getConnection;
    pool.getConnection = async function (...argumentos: unknown[]): Promise<ConexionInstrumentable> {
        const conexion = await obtenerConexionOriginal.apply(pool, argumentos);
        instrumentarConexion(conexion, ahora);
        return conexion;
    };

    poolsInstrumentados.add(pool);
};