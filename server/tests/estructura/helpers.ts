import fs from "fs";
import path from "path";

/**
 * Utilidades de lectura para los tests de estructura.
 *
 * Los tests viven en `server/tests/estructura/`, así que la raíz del proyecto
 * (`server/`) queda dos niveles arriba. Todas las rutas se resuelven desde ahí
 * para que los tests funcionen sin importar el CWD con el que se ejecute Jest.
 */
export const RAIZ_SERVER = path.resolve(__dirname, "../..");
export const RUTA_SRC = path.join(RAIZ_SERVER, "src");

/** Indica si existe una ruta relativa a la raíz de `server/`. */
export function existeRuta(relativa: string): boolean {
    return fs.existsSync(path.join(RAIZ_SERVER, relativa));
}

/** Lista los archivos `.ts` de una carpeta de `src/`, ordenados alfabéticamente. */
export function listarTs(carpeta: string): string[] {
    return fs
        .readdirSync(path.join(RUTA_SRC, carpeta))
        .filter((archivo) => archivo.endsWith(".ts"))
        .sort();
}

/** Lee un archivo de `src/`. `relativa` puede incluir la carpeta (`rutas/x.ts`). */
export function leerSrc(relativa: string): string {
    return fs.readFileSync(path.join(RUTA_SRC, relativa), "utf8");
}

/** Lee un archivo relativo a la raíz de `server/` (ej: `tsconfig.json`). */
export function leerRaiz(relativa: string): string {
    return fs.readFileSync(path.join(RAIZ_SERVER, relativa), "utf8");
}

/**
 * Quita comentarios de línea y de bloque **conservando el número de línea**.
 *
 * Es necesario para las reglas de "prohibido X" porque la documentación de los
 * archivos menciona cosas como `.parse()` o `req.body` sin que eso sea código.
 * Los comentarios de bloque se reemplazan por espacios (manteniendo los saltos
 * de línea) y los de línea se eliminan dejando el prefijo. Se respeta `://`
 * para no romper URLs dentro de strings.
 */
export function codigoSinComentarios(codigo: string): string {
    const sinBloque = codigo.replace(/\/\*[\s\S]*?\*\//g, (bloque) =>
        bloque.replace(/[^\n]/g, " "),
    );

    return sinBloque.replace(
        /(^|[^:])\/\/.*$/gm,
        (_linea, prefijo: string) => prefijo,
    );
}

/** Alias corto de `codigoSinComentarios` para chequeos a nivel archivo. */
export function sinComentarios(codigo: string): string {
    return codigoSinComentarios(codigo);
}

/**
 * Devuelve los archivos de una carpeta de `src/` cuyo código (sin comentarios)
 * coincide con el patrón indicado.
 *
 * El patrón NO debe llevar la flag `g` (el estado de `lastIndex` haría que el
 * resultado dependa del archivo anterior).
 */
export function archivosQueCoinciden(
    carpeta: string,
    patron: RegExp,
): string[] {
    return listarTs(carpeta).filter((nombre) =>
        patron.test(sinComentarios(leerSrc(`${carpeta}/${nombre}`))),
    );
}

/**
 * Recorre línea por línea todos los archivos `.ts` de una carpeta de `src/` y
 * devuelve las coincidencias con el formato `carpeta/archivo.ts:linea → detalle | código`.
 *
 * Es la base de las reglas de "prohibido X": el test falla mostrando exactamente
 * qué archivo y qué línea rompe la estructura. El patrón NO debe llevar `g`.
 */
export function violacionesPorLinea(
    carpeta: string,
    patron: RegExp,
    detalle: string,
): string[] {
    const salida: string[] = [];

    for (const nombre of listarTs(carpeta)) {
        const lineas = codigoSinComentarios(
            leerSrc(`${carpeta}/${nombre}`),
        ).split(/\r?\n/);

        lineas.forEach((linea, indice) => {
            if (patron.test(linea)) {
                salida.push(
                    `${carpeta}/${nombre}:${indice + 1} → ${detalle} | ${linea.trim()}`,
                );
            }
        });
    }

    return salida;
}

/** Extrae todos los módulos de los `import ... from "..."` de un archivo. */
export function modulosImportados(codigo: string): string[] {
    const modulos: string[] = [];
    const patron = /from\s+["']([^"']+)["']/g;
    let coincidencia: RegExpExecArray | null;

    while ((coincidencia = patron.exec(codigo)) !== null) {
        modulos.push(coincidencia[1]);
    }

    return modulos;
}

/** Lista recursivamente archivos de una ruta relativa a `server/` (con `/`). */
export function listarRecursivo(relativa: string): string[] {
    const base = path.join(RAIZ_SERVER, relativa);
    const salida: string[] = [];

    const recorrer = (actual: string): void => {
        for (const entrada of fs.readdirSync(actual, { withFileTypes: true })) {
            const completo = path.join(actual, entrada.name);
            if (entrada.isDirectory()) {
                recorrer(completo);
            } else {
                salida.push(
                    path.relative(base, completo).split(path.sep).join("/"),
                );
            }
        }
    };

    recorrer(base);
    return salida.sort();
}
