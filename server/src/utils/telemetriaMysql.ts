import { performance } from "perf_hooks";
import type { Pool } from "mysql2/promise";
import { registrarConsultaLenta } from "../Servicio/telemetria.servicio";

type MetodoConsulta = (this: unknown, ...args: unknown[]) => Promise<unknown>;

interface ConsultasInstrumentables {
    query: MetodoConsulta;
    execute: MetodoConsulta;
}

interface ConexionInstrumentable extends ConsultasInstrumentables {
    release: (...args: unknown[]) => unknown;
}

interface PoolInstrumentable extends ConsultasInstrumentables {
    getConnection: (...args: unknown[]) => Promise<ConexionInstrumentable>;
}

export interface EstadisticasPoolMysql {
    disponible: boolean;
    conexionesTotales: number | null;
    conexionesLibres: number | null;
    conexionesEnCola: number | null;
}

// WeakSet/WeakMap evitan envolver dos veces el mismo pool o conexión.
const poolsInstrumentados = new WeakSet<object>();
const conexionesInstrumentadas = new WeakMap<object, () => void>();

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
    incrementarPrestadas: () => void,
    decrementarPrestadas: () => void,
): void => {
    const marcarPrestada = conexionesInstrumentadas.get(conexion);
    if (marcarPrestada) {
        marcarPrestada();
        return;
    }

    let prestada = false;
    const marcarComoPrestada = (): void => {
        if (prestada) return;
        prestada = true;
        incrementarPrestadas();
    };

    for (const metodo of ["query", "execute"] as const) {
        const original = conexion[metodo];
        conexion[metodo] = function (...argumentos: unknown[]): Promise<unknown> {
            return medirConsulta(original, conexion, argumentos, ahora);
        };
    }

    const releaseOriginal = conexion.release;
    conexion.release = function (...argumentos: unknown[]): unknown {
        try {
            return releaseOriginal.apply(conexion, argumentos);
        } finally {
            if (prestada) {
                prestada = false;
                decrementarPrestadas();
            }
        }
    };

    conexionesInstrumentadas.set(conexion, marcarComoPrestada);
    marcarComoPrestada();
};

/** Instrumenta las consultas directas del pool y sus conexiones adquiridas. */
export const instrumentarPool = (
    poolSinTipar: Pool,
    ahora: () => number = () => performance.now(),
): void => {
    const pool = poolSinTipar as unknown as PoolInstrumentable;
    let conexionesPrestadasAprox = 0;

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
        const inicioEspera = ahora();
        try {
            const conexion = await obtenerConexionOriginal.apply(pool, argumentos);
            instrumentarConexion(
                conexion,
                ahora,
                () => { conexionesPrestadasAprox++; },
                () => { conexionesPrestadasAprox = Math.max(0, conexionesPrestadasAprox - 1); },
            );
            return conexion;
        } finally {
            const esperaMs = ahora() - inicioEspera;
            if (esperaMs > 200) {
                console.warn(
                    `[MYSQL_POOL_ESPERA] getConnection tardó ${esperaMs.toFixed(1)} ms | conexiones prestadas aprox: ${conexionesPrestadasAprox}`,
                );
            }
        }
    };

    poolsInstrumentados.add(pool);
};