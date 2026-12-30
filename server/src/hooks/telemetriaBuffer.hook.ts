/** Operaciones de un historial acotado que conserva primero los registros recientes. */
export interface BufferRotativo<T extends object> {
    /** Agrega un registro y descarta el más antiguo si se supera la capacidad. */
    agregar(registro: T): void;
    /** Devuelve una copia de los registros, del más reciente al más antiguo. */
    obtener(): T[];
    /** Informa cuántos registros están retenidos actualmente. */
    cantidad(): number;
    /** Vacía el historial sin reemplazar la instancia del buffer. */
    limpiar(): void;
}

/** Crea un buffer en memoria con capacidad fija para evitar crecimiento ilimitado. */
export const crearBufferRotativo = <T extends object>(capacidad: number): BufferRotativo<T> => {
    const registros: T[] = [];

    return {
        agregar: (registro) => {
            registros.push(registro);

            if (registros.length > capacidad) {
                registros.shift();
            }
        },
        obtener: () => registros.slice().reverse().map((registro) => ({ ...registro })),
        cantidad: () => registros.length,
        limpiar: () => {
            registros.length = 0;
        },
    };
};