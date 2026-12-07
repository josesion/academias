import fs from "fs";
import path from "path";
import ts from "typescript";

import {
    RUTA_SRC,
    codigoSinComentarios,
    leerSrc,
    listarTs,
    modulosImportados,
    sinComentarios,
} from "./helpers";

/**
 * Un test por archivo real de cada capa. Cada test recorre las reglas de su
 * capa (`AGENTS.md` / `CONTROLADORES_SERVICIOS_DATA.md`) y, si algo no cumple,
 * falla con un mensaje en castellano que indica la línea, el motivo y cómo
 * corregirlo.
 *
 * No hay listas de archivos ni excepciones hardcodeadas: se lee el directorio
 * en tiempo de ejecución y se valida todo lo que exista.
 */

/** Un problema detectado en un archivo, con su explicación en castellano. */
type Problema = {
    /** Número de línea donde está el problema (si aplica). */
    linea?: number;
    /** Qué está mal, en una frase. */
    titulo: string;
    /** Por qué la estructura exige lo contrario. */
    motivo: string;
    /** Qué hacer para corregirlo. */
    solucion: string;
    /** La línea de código que disparó el problema (si aplica). */
    codigo?: string;
};

type Regla = {
    validar: (archivo: string) => Problema[];
};

/** Da formato legible a un problema, con numeración. */
function formatearProblema(problema: Problema, indice: number): string {
    const sangria = "   ";
    const cabecera = problema.linea
        ? `Línea ${problema.linea}: ${problema.titulo}`
        : problema.titulo;
    const partes = [
        `${indice}. ${cabecera}`,
        `${sangria}Por qué: ${problema.motivo}`,
        `${sangria}Solución: ${problema.solucion}`,
    ];

    if (problema.codigo) {
        partes.push(`${sangria}Código: ${problema.codigo}`);
    }

    return partes.join("\n");
}

/**
 * Ejecuta todas las reglas de una capa sobre un archivo y, si hay problemas,
 * lanza un error con el detalle en castellano.
 */
function verificar(archivo: string, reglas: Regla[]): void {
    const problemas = reglas.flatMap((regla) => regla.validar(archivo));

    if (problemas.length === 0) {
        return;
    }

    const detalle = problemas
        .map((problema, indice) => formatearProblema(problema, indice + 1))
        .join("\n\n");

    throw new Error(
        `El archivo "${archivo}" no cumple la estructura de su capa.\n\n${detalle}\n`,
    );
}

/** Regla que busca un patrón línea por línea (sin comentarios). */
function reglaLinea(
    patron: RegExp,
    mensaje: Omit<Problema, "linea" | "codigo">,
): Regla {
    return {
        validar: (archivo) => {
            const problemas: Problema[] = [];

            codigoSinComentarios(leerSrc(archivo))
                .split(/\r?\n/)
                .forEach((linea, indice) => {
                    if (patron.test(linea)) {
                        problemas.push({
                            ...mensaje,
                            linea: indice + 1,
                            codigo: linea.trim(),
                        });
                    }
                });

            return problemas;
        },
    };
}

/** Regla que busca un patrón en todo el archivo (para imports multilínea). */
function reglaArchivo(
    patron: RegExp,
    mensaje: Omit<Problema, "linea" | "codigo">,
): Regla {
    return {
        validar: (archivo) =>
            patron.test(sinComentarios(leerSrc(archivo))) ? [mensaje] : [],
    };
}

/** Regla: el archivo importa al menos un módulo del prefijo y todos existen. */
function reglaImportObligatorio(
    prefijo: string,
    mensajes: {
        faltante: Omit<Problema, "linea" | "codigo">;
        roto: (modulo: string) => Omit<Problema, "linea" | "codigo">;
    },
): Regla {
    return {
        validar: (archivo) => {
            const imports = modulosImportados(leerSrc(archivo)).filter((modulo) =>
                modulo.startsWith(prefijo),
            );

            if (imports.length === 0) {
                return [mensajes.faltante];
            }

            const carpeta = path.dirname(archivo);

            return imports
                .filter(
                    (modulo) =>
                        !fs.existsSync(
                            `${path.resolve(RUTA_SRC, carpeta, modulo)}.ts`,
                        ),
                )
                .map((modulo) => mensajes.roto(modulo));
        },
    };
}

/** Regla: `export const method` con el wrapper indicado. */
function reglaMethod(
    patronWrapper: RegExp,
    mensajes: {
        sinMethod: Omit<Problema, "linea" | "codigo">;
        sinWrapper: Omit<Problema, "linea" | "codigo">;
    },
): Regla {
    return {
        validar: (archivo) => {
            const codigo = leerSrc(archivo);
            const problemas: Problema[] = [];

            if (!/export\s+const\s+method/.test(codigo)) {
                problemas.push(mensajes.sinMethod);
            }

            if (!patronWrapper.test(codigo)) {
                problemas.push(mensajes.sinWrapper);
            }

            return problemas;
        },
    };
}

/** Regla: si el archivo usa `listarEntidad`, su SQL debe traer COUNT(*) OVER(). */
const REGLA_LISTAR_PAGINADO: Regla = {
    validar: (archivo) => {
        const codigo = sinComentarios(leerSrc(archivo));
        const usaListarEntidad =
            /import\s*\{[^}]*\blistarEntidad\b[^}]*\}\s*from\s*["']\.\.\/hooks\/funcionListar["']/.test(
                codigo,
            );

        if (!usaListarEntidad) {
            return [];
        }

        if (/COUNT\s*\(\s*\*\s*\)\s*OVER\s*\(/i.test(codigo)) {
            return [];
        }

        return [
            {
                titulo: "Se usa `listarEntidad` sin `COUNT(*) OVER()` en la consulta.",
                motivo:
                    "El listado paginado necesita el total de registros para que el frontend sepa cuántas páginas hay.",
                solucion:
                    "Agregá `COUNT(*) OVER() AS total_registros` al SELECT que se pasa a `listarEntidad`.",
            },
        ];
    },
};

/**
 * Devuelve el índice de la llave `}` que cierra la `{` de la posición dada.
 * Devuelve `-1` si no encuentra el cierre.
 */
function cierreDeLlave(codigo: string, apertura: number): number {
    let balance = 0;

    for (let i = apertura; i < codigo.length; i += 1) {
        if (codigo[i] === "{") {
            balance += 1;
        } else if (codigo[i] === "}") {
            balance -= 1;
            if (balance === 0) {
                return i;
            }
        }
    }

    return -1;
}

/**
 * Devuelve los rangos `[inicio, fin]` del cuerpo del callback de cada
 * `iudEntidadTransaction(...)`, para saber qué `return` están dentro de una
 * transacción.
 */
function rangosCallbackTransaccion(codigo: string): Array<[number, number]> {
    const rangos: Array<[number, number]> = [];
    const patron = /iudEntidadTransaction\s*(?:<[^>]*>)?\s*\(/g;
    let coincidencia: RegExpExecArray | null;

    while ((coincidencia = patron.exec(codigo)) !== null) {
        const flecha = codigo.indexOf("=>", coincidencia.index);
        if (flecha === -1) {
            continue;
        }

        const llave = codigo.indexOf("{", flecha);
        if (llave === -1) {
            continue;
        }

        const fin = cierreDeLlave(codigo, llave);
        if (fin !== -1) {
            rangos.push([llave, fin]);
        }
    }

    return rangos;
}

/**
 * Regla: todo `return { ... }` dentro de un callback de `iudEntidadTransaction`
 * debe traer un `code` descriptivo (ej. `TRANSACCION_OK`), igual que
 * `modAlumnoTransaccion`.
 *
 * Los errores no se devuelven desde el callback: se lanzan con `throw` y el
 * hook los convierte en `{ error: true, code: "TRANSACCION_FALLIDA" }`.
 */
const REGLA_RETURN_TRANSACCION: Regla = {
    validar: (archivo) => {
        const codigo = sinComentarios(leerSrc(archivo));
        const rangos = rangosCallbackTransaccion(codigo);

        if (rangos.length === 0) {
            return [];
        }

        const problemas: Problema[] = [];
        const patron = /\breturn\s*\{/g;
        let coincidencia: RegExpExecArray | null;

        while ((coincidencia = patron.exec(codigo)) !== null) {
            const posicion = coincidencia.index;
            const dentroDeTransaccion = rangos.some(
                ([inicio, fin]) => posicion > inicio && posicion < fin,
            );

            if (!dentroDeTransaccion) {
                continue;
            }

            const llave = codigo.indexOf("{", posicion);
            const fin = cierreDeLlave(codigo, llave);

            if (fin === -1) {
                continue;
            }

            const objeto = codigo.slice(llave, fin + 1);
            if (/\bcode\s*:/.test(objeto)) {
                continue;
            }

            const lineas = codigo.slice(0, posicion).split(/\r?\n/);
            problemas.push({
                linea: lineas.length,
                titulo:
                    "El `return` de la transacción no incluye un `code` descriptivo.",
                motivo:
                    'Los retornos dentro de `iudEntidadTransaction` deben traer un `code` (ej. `code: "TRANSACCION_OK"`), como el resto del contrato `TipadoData`.',
                solucion:
                    'Agregá `code: "TRANSACCION_OK"` (o el código que corresponda) al objeto que devolvés. Los fallos no se devuelven: se lanzan con `throw` y el hook los convierte en `TRANSACCION_FALLIDA`.',
                codigo: lineas[lineas.length - 1].trim(),
            });
        }

        return problemas;
    },
};

/**
 * Única excepción documentada en `AGENTS.md`: el alta de usuario admin recibe
 * `id_escuela` por body. La excepción se resuelve desde la ruta real, no desde
 * un nombre de archivo hardcodeado.
 */
const RUTA_EXCEPCION_ID_ESCUELA = "/api/usuario_admin_alta";

/** Devuelve el rango de líneas (1-based) de una función con llaves balanceadas. */
function rangoFuncion(
    lineas: string[],
    inicio: number,
): { inicio: number; fin: number } | null {
    let balance = 0;
    let abierto = false;

    for (let i = inicio; i < lineas.length; i += 1) {
        for (const caracter of lineas[i]) {
            if (caracter === "{") {
                balance += 1;
                abierto = true;
            } else if (caracter === "}") {
                balance -= 1;
            }
        }

        if (abierto && balance === 0) {
            return { inicio, fin: i };
        }
    }

    return null;
}

/**
 * Resuelve, para la ruta excepcional, qué handler del controlador tiene permitido
 * leer `id_escuela` desde `req.body`. Devuelve `archivoControlador -> líneas`.
 */
function lineasPermitidasIdEscuela(): Map<string, Set<number>> {
    const permitidas = new Map<string, Set<number>>();

    for (const nombreRuta of listarTs("rutas")) {
        const archivoRuta = `rutas/${nombreRuta}`;
        const codigoRuta = sinComentarios(leerSrc(archivoRuta));
        const lineasRuta = codigoRuta.split(/\r?\n/);
        const indice = lineasRuta.findIndex(
            (linea) =>
                linea.includes(`"${RUTA_EXCEPCION_ID_ESCUELA}"`) ||
                linea.includes(`'${RUTA_EXCEPCION_ID_ESCUELA}'`),
        );

        if (indice === -1) {
            continue;
        }

        const handler = lineasRuta[indice].match(
            /([A-Za-z0-9_]+)\s*\.\s*([A-Za-z0-9_]+)\s*\)\s*;?\s*$/,
        );

        if (!handler) {
            continue;
        }

        const [, alias, metodo] = handler;
        const importacion = codigoRuta.match(
            new RegExp(
                `import\\s*\\{\\s*method\\s+as\\s+${alias}\\s*\\}\\s*from\\s*["']\\.\\.\\/controladores\\/([^"']+)["']`,
            ),
        );

        if (!importacion) {
            continue;
        }

        const archivoControlador = `controladores/${importacion[1]}.ts`;
        const lineasControlador = codigoSinComentarios(
            leerSrc(archivoControlador),
        ).split(/\r?\n/);
        const inicioFuncion = lineasControlador.findIndex((linea) =>
            new RegExp(`const\\s+${metodo}\\s*=`).test(linea),
        );

        if (inicioFuncion === -1) {
            continue;
        }

        const rango = rangoFuncion(lineasControlador, inicioFuncion);

        if (!rango) {
            continue;
        }

        const conjunto =
            permitidas.get(archivoControlador) ?? new Set<number>();
        for (let linea = rango.inicio; linea <= rango.fin; linea += 1) {
            conjunto.add(linea + 1);
        }
        permitidas.set(archivoControlador, conjunto);
    }

    return permitidas;
}

const LINEAS_PERMITIDAS_ID_ESCUELA = lineasPermitidasIdEscuela();

/** Regla multi-tenant: `id_escuela` sale de `req.usuario`, salvo la excepción documentada. */
function reglaIdEscuela(): Regla {
    return {
        validar: (archivo) => {
            const permitidas =
                LINEAS_PERMITIDAS_ID_ESCUELA.get(archivo) ?? new Set<number>();
            const problemas: Problema[] = [];
            const patron =
                /req\s*\.\s*body\s*(\.\s*id_escuela|\[\s*["']id_escuela["']\s*\])/;

            codigoSinComentarios(leerSrc(archivo))
                .split(/\r?\n/)
                .forEach((linea, indice) => {
                    const numero = indice + 1;
                    if (patron.test(linea) && !permitidas.has(numero)) {
                        problemas.push({
                            linea: numero,
                            titulo:
                                "El `id_escuela` se toma de `req.body` (lo que manda el cliente).",
                            motivo:
                                "El identificador de la escuela tiene que salir del token del usuario (`req.usuario`) para que nadie pueda operar sobre otra escuela.",
                            solucion:
                                `Usá \`req.usuario.id_escuela\` en lugar de \`req.body.id_escuela\`. La única excepción permitida es ${RUTA_EXCEPCION_ID_ESCUELA}.`,
                            codigo: linea.trim(),
                        });
                    }
                });

            return problemas;
        },
    };
}

const REGLAS_RUTAS: Regla[] = [
    reglaImportObligatorio("../controladores/", {
        faltante: {
            titulo: "La ruta no importa ningún controlador.",
            motivo:
                "Cada archivo de `rutas/` debe delegar la lógica en un controlador; la ruta solo conecta el endpoint con el handler.",
            solucion:
                'Agregá un import como `import { method as miControlador } from "../controladores/<dominio>.controlador";`.',
        },
        roto: (modulo) => ({
            titulo: `La ruta importa "${modulo}", pero ese archivo no existe.`,
            motivo:
                "Un import roto hace que el servidor no arranque o falle al cargar la ruta.",
            solucion:
                "Corregí la ruta del import o creá el controlador que falta.",
        }),
    }),
    {
        validar: (archivo) => {
            const codigo = leerSrc(archivo);
            const problemas: Problema[] = [];

            if (!/Router\s*\(\)/.test(codigo)) {
                problemas.push({
                    titulo: "La ruta no crea un `Router` de Express.",
                    motivo:
                        "Express necesita un router para agrupar los endpoints de este archivo.",
                    solucion: "Creá el router con `const rutas = Router();`.",
                });
            }

            if (!/export\s+default\s+\w+/.test(codigo)) {
                problemas.push({
                    titulo: "La ruta no exporta su router por defecto.",
                    motivo:
                        "`app.ts` monta únicamente los routers que se exportan con `export default`.",
                    solucion: "Agregá `export default rutas;` al final del archivo.",
                });
            }

            return problemas;
        },
    },
    {
        validar: (archivo) => {
            const problemas: Problema[] = [];
            const patron =
                /\b(?:get|post|put|patch|delete)\s*\(\s*["']([^"']+)["']/g;
            const codigo = sinComentarios(leerSrc(archivo));
            const lineas = codigo.split(/\r?\n/);
            let coincidencia: RegExpExecArray | null;

            while ((coincidencia = patron.exec(codigo)) !== null) {
                const endpoint = coincidencia[1];

                if (endpoint.startsWith("/api/")) {
                    continue;
                }

                const linea = lineas.findIndex((texto) =>
                    texto.includes(`"${endpoint}"`) ||
                    texto.includes(`'${endpoint}'`),
                );

                problemas.push({
                    linea: linea === -1 ? undefined : linea + 1,
                    titulo: `El endpoint "${endpoint}" no empieza con /api/.`,
                    motivo:
                        "Todas las rutas públicas del backend usan el prefijo `/api/`; sin él, el frontend no encuentra el endpoint.",
                    solucion: `Cambialo a "/api/${endpoint.replace(/^\//, "")}".`,
                });
            }

            return problemas;
        },
    },
    reglaLinea(/from\s+["']zod["']/, {
        titulo: "La ruta importa Zod.",
        motivo:
            "La validación de datos con Zod va en la capa Servicio, no en las rutas.",
        solucion:
            "Quitá el import de Zod y dejá que el servicio valide los datos.",
    }),
    reglaLinea(
        /\b(SELECT|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM)\b/i,
        {
            titulo: "La ruta contiene una consulta SQL.",
            motivo:
                "Las rutas solo conectan endpoints con controladores; el SQL vive en la capa `data/`.",
            solucion:
                "Movés esa consulta a `data/` y llamala desde el servicio.",
        },
    ),
    reglaLinea(/\bres\s*\./, {
        titulo: "La ruta responde directamente con `res`.",
        motivo:
            "La respuesta HTTP la arma el controlador, para mantener el contrato `TipadoData`.",
        solucion:
            "Quitá el uso de `res` en la ruta y dejá que el controlador responda.",
    }),
    reglaLinea(/from\s+["']\.\.\/data\//, {
        titulo: "La ruta importa la capa `data/`.",
        motivo:
            "La cadena es ruta → controlador → Servicio → data. Las rutas no hablan con data.",
        solucion:
            "Llamá al controlador y dejá que él pase por la capa Servicio.",
    }),
];

const REGLAS_CONTROLADORES: Regla[] = [
    reglaImportObligatorio("../Servicio/", {
        faltante: {
            titulo: "El controlador no importa nada de la capa `Servicio/`.",
            motivo:
                "Todo controlador debe pasar por `Servicio/`; si no, se saltea la validación y las reglas del negocio.",
            solucion:
                'Importá el servicio del dominio: `import { method as miServicio } from "../Servicio/<dominio>.servicios";`.',
        },
        roto: (modulo) => ({
            titulo: `El controlador importa "${modulo}", pero ese archivo no existe.`,
            motivo:
                "Un import roto hace que la ruta falle al cargar el controlador.",
            solucion:
                "Corregí la ruta del import o creá el servicio que falta.",
        }),
    }),
    reglaMethod(/tryCatch\s*\(/, {
        sinMethod: {
            titulo: "El controlador no exporta `method`.",
            motivo:
                "Las rutas esperan un objeto `method` con los handlers del dominio.",
            solucion:
                "Exportá `export const method = { nombreDelHandler: ... };`.",
        },
        sinWrapper: {
            titulo: "Los handlers no están envueltos en `tryCatch`.",
            motivo:
                "`tryCatch` centraliza el manejo de errores y evita que una excepción termine en un 500 sin controlar.",
            solucion:
                "Envolvé cada handler: `miHandler: tryCatch(async (req, res) => { ... })`.",
        },
    }),
    reglaLinea(/from\s+["']zod["']/, {
        titulo: "El controlador importa Zod.",
        motivo:
            "La validación con Zod va únicamente en la capa Servicio.",
        solucion:
            "Quitá el import de Zod y validá los datos en el servicio.",
    }),
    reglaLinea(/\b[A-Za-z0-9_]*[Ss]chema\s*\.\s*parse\s*\(/, {
        titulo: "Se ejecuta `.parse()` de Zod dentro del controlador.",
        motivo:
            "El controlador no valida: recibe la petición y delega en el servicio.",
        solucion:
            "Pasá los datos al servicio y validá con Zod en su primera línea.",
    }),
    reglaArchivo(
        /import\s*\{[^}]*\bmethod\b[^}]*\}\s*from\s*["']\.\.\/data\//,
        {
            titulo: "El controlador importa `method` directamente de la capa `data/`.",
            motivo:
                "Eso se saltea la capa Servicio, donde viven la validación y las reglas del negocio.",
            solucion:
                "Importá el `method` del servicio (`../Servicio/...`) en lugar del de data.",
        },
    ),
    reglaLinea(/res\s*\.\s*status\s*\([^)]*\)\s*\.\s*json\s*\(/, {
        titulo: "El controlador responde con `res.status(...).json(...)` a mano.",
        motivo:
            "La respuesta debe salir de `handleControladores`/`enviarResponse` para respetar el contrato `TipadoData` y el mapeo de códigos.",
        solucion:
            "Usá `handleControladores(res, resultado, servicio.metodo, MAPA)` o `enviarResponse`/`enviarResponseError`.",
    }),
    reglaIdEscuela(),
];

/**
 * Devuelve las declaraciones de nivel superior del archivo, indexadas por
 * nombre: `const nombre = ...` y `function nombre() { ... }`.
 */
function declaracionesDelArchivo(
    sourceFile: ts.SourceFile,
): Map<string, ts.Expression | ts.FunctionDeclaration> {
    const declaradas = new Map<string, ts.Expression | ts.FunctionDeclaration>();

    sourceFile.forEachChild((nodo) => {
        if (ts.isFunctionDeclaration(nodo) && nodo.name) {
            declaradas.set(nodo.name.text, nodo);
            return;
        }

        if (!ts.isVariableStatement(nodo)) {
            return;
        }

        for (const declaracion of nodo.declarationList.declarations) {
            if (ts.isIdentifier(declaracion.name) && declaracion.initializer) {
                declaradas.set(declaracion.name.text, declaracion.initializer);
            }
        }
    });

    return declaradas;
}

/**
 * Busca el bloque de la función que hay detrás de una expresión del `method`.
 * Cubre `fn`, `tryCatchDatos(fn)` y las funciones flecha escritas en el lugar.
 * Devuelve `null` cuando la función no está declarada en este archivo.
 */
function cuerpoDeFuncion(
    expresion: ts.Expression,
    declaradas: Map<string, ts.Expression | ts.FunctionDeclaration>,
): ts.Block | null {
    if (ts.isArrowFunction(expresion) || ts.isFunctionExpression(expresion)) {
        return ts.isBlock(expresion.body) ? expresion.body : null;
    }

    if (ts.isCallExpression(expresion)) {
        for (const argumento of expresion.arguments) {
            const cuerpo = cuerpoDeFuncion(argumento, declaradas);
            if (cuerpo) {
                return cuerpo;
            }
        }

        return null;
    }

    if (!ts.isIdentifier(expresion)) {
        return null;
    }

    const declaracion = declaradas.get(expresion.text);
    if (!declaracion) {
        return null;
    }

    if (ts.isFunctionDeclaration(declaracion)) {
        return declaracion.body ?? null;
    }

    return cuerpoDeFuncion(declaracion, declaradas);
}

/** Indica si el cuerpo devuelve un objeto con `code: "ERROR_SERVIDOR"`. */
function tieneRespaldoErrorServidor(cuerpo: ts.Block): boolean {
    let encontrado = false;

    const visitar = (nodo: ts.Node): void => {
        if (encontrado) {
            return;
        }

        if (
            ts.isReturnStatement(nodo) &&
            nodo.expression &&
            ts.isObjectLiteralExpression(nodo.expression)
        ) {
            encontrado = nodo.expression.properties.some(
                (propiedad) =>
                    ts.isPropertyAssignment(propiedad) &&
                    propiedad.name.getText() === "code" &&
                    propiedad.initializer.getText().includes("ERROR_SERVIDOR"),
            );
        }

        ts.forEachChild(nodo, visitar);
    };

    visitar(cuerpo);
    return encontrado;
}

/** Indica si una sentencia termina todos sus caminos con `return` o `throw`. */
function terminaConRespuesta(sentencia: ts.Statement | undefined): boolean {
    if (!sentencia) {
        return false;
    }

    if (ts.isReturnStatement(sentencia) || ts.isThrowStatement(sentencia)) {
        return true;
    }

    if (ts.isBlock(sentencia)) {
        return terminaConRespuesta(sentencia.statements[sentencia.statements.length - 1]);
    }

    if (ts.isIfStatement(sentencia)) {
        return Boolean(
            sentencia.elseStatement &&
            terminaConRespuesta(sentencia.thenStatement) &&
            terminaConRespuesta(sentencia.elseStatement),
        );
    }

    return false;
}

/** Indica si la función termina con el respaldo canónico y este puede alcanzarse. */
function tieneRespaldoFinalAlcanzable(cuerpo: ts.Block): boolean {
    const ultimaSentencia = cuerpo.statements[cuerpo.statements.length - 1];

    if (
        !ultimaSentencia ||
        !ts.isReturnStatement(ultimaSentencia) ||
        !ultimaSentencia.expression ||
        !ts.isObjectLiteralExpression(ultimaSentencia.expression)
    ) {
        return false;
    }

    const propiedades = ultimaSentencia.expression.properties;
    const valorPropiedad = (nombre: string): ts.Expression | undefined => {
        const propiedad = propiedades.find(
            (elemento) =>
                ts.isPropertyAssignment(elemento) &&
                elemento.name.getText() === nombre,
        );

        return propiedad && ts.isPropertyAssignment(propiedad)
            ? propiedad.initializer
            : undefined;
    };

    const error = valorPropiedad("error");
    const mensaje = valorPropiedad("message");
    const codigo = valorPropiedad("code");
    const respaldoCanonico =
        error?.getText() === "true" &&
        mensaje &&
        ts.isStringLiteral(mensaje) &&
        mensaje.text === "Error en el servidor , intentar nuevamente." &&
        codigo &&
        ts.isStringLiteral(codigo) &&
        codigo.text === "ERROR_SERVIDOR";

    const sentenciasAnteriores = cuerpo.statements.slice(0, -1);
    const respuestaAnteriorIncondicional = sentenciasAnteriores.some(terminaConRespuesta);

    return Boolean(respaldoCanonico && !respuestaAnteriorIncondicional);
}

/** Regla específica de caja: el respaldo canónico debe ser el último retorno alcanzable. */
const REGLA_RESPALDO_FINAL_CAJA: Regla = {
    validar: (archivo) => {
        if (path.basename(archivo).toLowerCase() !== "caja.servicio.ts") {
            return [];
        }

        const codigo = leerSrc(archivo);
        const sourceFile = ts.createSourceFile(
            archivo,
            codigo,
            ts.ScriptTarget.Latest,
            true,
        );
        const declaradas = declaracionesDelArchivo(sourceFile);
        const method = declaradas.get("method");

        if (!method || !ts.isObjectLiteralExpression(method)) {
            return [];
        }

        const lineas = codigo.split(/\r?\n/);
        const problemas: Problema[] = [];

        for (const propiedad of method.properties) {
            if (!ts.isPropertyAssignment(propiedad)) {
                continue;
            }

            const cuerpo = cuerpoDeFuncion(propiedad.initializer, declaradas);
            if (!cuerpo || tieneRespaldoFinalAlcanzable(cuerpo)) {
                continue;
            }

            const nombre = propiedad.name.getText(sourceFile);
            const declaracion = ts.isIdentifier(propiedad.initializer)
                ? declaradas.get(propiedad.initializer.text)
                : undefined;
            const { line } = sourceFile.getLineAndCharacterOfPosition(
                (declaracion ?? propiedad.initializer).getStart(sourceFile),
            );

            problemas.push({
                linea: line + 1,
                titulo: `La función \`${nombre}\` no termina con un respaldo canónico alcanzable.`,
                motivo:
                    "El error genérico debe ser el último retorno posible: no puede haber un retorno incondicional anterior ni un objeto con otro mensaje o código.",
                solucion:
                    'Dejá los errores de negocio al principio, el éxito después y al final: `return { error: true, message: "Error en el servidor , intentar nuevamente.", code: "ERROR_SERVIDOR" };`.',
                codigo: (lineas[line] ?? "").trim(),
            });
        }

        return problemas;
    },
};

/**
 * Regla: toda función que expone `method` en un servicio termina con el
 * respaldo `ERROR_SERVIDOR`.
 *
 * Es el último `return` de la función: si ninguna validación previa respondió,
 * el controlador recibe un `TipadoData` de error en lugar de `undefined`.
 */
const REGLA_RESPALDO_ERROR_SERVIDOR: Regla = {
    validar: (archivo) => {
        const codigo = leerSrc(archivo);
        const sourceFile = ts.createSourceFile(
            archivo,
            codigo,
            ts.ScriptTarget.Latest,
            true,
        );
        const declaradas = declaracionesDelArchivo(sourceFile);
        const method = declaradas.get("method");

        if (!method || !ts.isObjectLiteralExpression(method)) {
            return [];
        }

        const lineas = codigo.split(/\r?\n/);
        const problemas: Problema[] = [];

        for (const propiedad of method.properties) {
            if (!ts.isPropertyAssignment(propiedad)) {
                continue;
            }

            const cuerpo = cuerpoDeFuncion(propiedad.initializer, declaradas);
            if (!cuerpo || tieneRespaldoErrorServidor(cuerpo)) {
                continue;
            }

            const nombre = propiedad.name.getText(sourceFile);
            const declaracion = ts.isIdentifier(propiedad.initializer)
                ? declaradas.get(propiedad.initializer.text)
                : undefined;
            const { line } = sourceFile.getLineAndCharacterOfPosition(
                (declaracion ?? propiedad.initializer).getStart(sourceFile),
            );

            problemas.push({
                linea: line + 1,
                titulo: `La función \`${nombre}\` no incluye el respaldo \`ERROR_SERVIDOR\`.`,
                motivo:
                    "Todo servicio registrado en `method` termina con un retorno de respaldo: si ninguna validación respondió, el controlador recibe `TipadoData` y nunca `undefined`.",
                solucion:
                    'Agregá al final de la función: `return { error: true, message: "Error en el servidor , intentar nuevamente.", code: "ERROR_SERVIDOR" };`.',
                codigo: (lineas[line] ?? "").trim(),
            });
        }

        return problemas;
    },
};

const REGLAS_SERVICIO: Regla[] = [
    reglaImportObligatorio("../data/", {
        faltante: {
            titulo: "El servicio no importa nada de la capa `data/`.",
            motivo:
                "El servicio solo puede obtener datos a través de `data/`; no debe consultar la base por su cuenta.",
            solucion:
                'Importá el módulo de data del dominio: `import { method as miData } from "../data/<dominio>.data";`.',
        },
        roto: (modulo) => ({
            titulo: `El servicio importa "${modulo}", pero ese archivo no existe.`,
            motivo: "Un import roto hace fallar el servicio al cargarse.",
            solucion:
                "Corregí la ruta del import o creá el archivo de data que falta.",
        }),
    }),
    reglaMethod(/tryCatchDatos/, {
        sinMethod: {
            titulo: "El servicio no exporta `method`.",
            motivo:
                "Los controladores esperan un objeto `method` con las operaciones del dominio.",
            solucion:
                "Exportá `export const method = { nombreDeLaOperacion: ... };`.",
        },
        sinWrapper: {
            titulo: "Los métodos no están envueltos en `tryCatchDatos`.",
            motivo:
                "`tryCatchDatos` traduce los errores al contrato `TipadoData` (`error`, `message`, `code`).",
            solucion:
                "Envolvé cada método: `miMetodo: tryCatchDatos(async (datos) => { ... })`.",
        },
    }),
    reglaLinea(/from\s+["']express["']/, {
        titulo: "El servicio importa Express.",
        motivo:
            "El servicio no conoce `req`/`res`: recibe datos y devuelve `TipadoData`.",
        solucion:
            "Quitá el import de Express y pasale solo los datos que necesita.",
    }),
    reglaLinea(/from\s+["']\.\.\/(bd|hooks)(\/|["'])/, {
        titulo: "El servicio importa la conexión (`../bd`) o los hooks de `data/`.",
        motivo:
            "El servicio solo habla con `data/`; la conexión y los hooks son responsabilidad de la capa data.",
        solucion:
            "Llamá a una función de `data/` en lugar de usar `../bd` o `../hooks`.",
    }),
    reglaLinea(/\b(pool|conn)\s*\.\s*(execute|query)\s*\(/, {
        titulo: "El servicio ejecuta una consulta SQL propia.",
        motivo: "El SQL vive únicamente en la capa `data/`.",
        solucion:
            "Movés la consulta a `data/` y llamala desde el servicio.",
    }),
    REGLA_RESPALDO_ERROR_SERVIDOR,
    REGLA_RESPALDO_FINAL_CAJA,
];

const REGLAS_DATA: Regla[] = [
    reglaImportObligatorio("../hooks/", {
        faltante: {
            titulo: "La capa data no importa ningún hook genérico de `hooks/`.",
            motivo:
                "Las consultas deben usar los hooks (`iudEntidad`, `buscarExistenteEntidad`, `listarEntidad`, etc.) en lugar de SQL suelto.",
            solucion:
                "Importá el hook que corresponda desde `../hooks/...` y usalo para la consulta.",
        },
        roto: (modulo) => ({
            titulo: `La capa data importa "${modulo}", pero ese archivo no existe.`,
            motivo: "Un import roto hace fallar la consulta al cargarse.",
            solucion: "Corregí la ruta del import o creá el hook que falta.",
        }),
    }),
    reglaMethod(/tryCatchDatos/, {
        sinMethod: {
            titulo: "La capa data no exporta `method`.",
            motivo:
                "El servicio espera un objeto `method` con las consultas del dominio.",
            solucion:
                "Exportá `export const method = { nombreDeLaConsulta: ... };`.",
        },
        sinWrapper: {
            titulo: "Los métodos no están envueltos en `tryCatchDatos`.",
            motivo:
                "`tryCatchDatos` traduce los errores de MySQL al contrato `TipadoData`.",
            solucion:
                "Envolvé cada método: `miMetodo: tryCatchDatos(async (datos) => { ... })`.",
        },
    }),
    reglaLinea(/\b[A-Za-z0-9_]*[Ss]chema\s*\.\s*parse\s*\(/, {
        titulo: "La capa data ejecuta `.parse()` de Zod.",
        motivo:
            "Zod se usa solo en la capa Servicio; data recibe los datos ya validados.",
        solucion:
            "Movés la validación al servicio y quitá el `.parse()` de data.",
    }),
    reglaLinea(/\bsqlEntidad\b|\bsqlListado\b/, {
        titulo: "Se usa `sqlEntidad`/`sqlListado` en lugar de `slqEntidad`/`slqListado`.",
        motivo:
            "El nombre real del parámetro de los hooks tiene el typo intencional `slq*` (la `l` antes de la `q`).",
        solucion: "Renombrá la propiedad a `slqEntidad`/`slqListado`.",
    }),
    REGLA_RETURN_TRANSACCION,
    REGLA_LISTAR_PAGINADO,
];

describe.each(listarTs("rutas"))("ruta %s", (nombre) => {
    it("revisa la estructura de la capa rutas", () => {
        verificar(`rutas/${nombre}`, REGLAS_RUTAS);
    });
});

describe.each(listarTs("controladores"))("controlador %s", (nombre) => {
    it("revisa la estructura de la capa controladores", () => {
        verificar(`controladores/${nombre}`, REGLAS_CONTROLADORES);
    });
});

describe.each(listarTs("Servicio"))("servicio %s", (nombre) => {
    it("revisa la estructura de la capa Servicio", () => {
        verificar(`Servicio/${nombre}`, REGLAS_SERVICIO);
    });
});

describe.each(listarTs("data"))("data %s", (nombre) => {
    it("revisa la estructura de la capa data", () => {
        verificar(`data/${nombre}`, REGLAS_DATA);
    });
});

describe("Código muerto", () => {
    it("`src/data-source.ts` (TypeORM/Postgres) no lo importa nadie", () => {
        const subcarpetas = [
            "config",
            "controladores",
            "data",
            "hooks",
            "middleware",
            "respuestas",
            "rutas",
            "scripts",
            "Servicio",
            "squemas",
            "tipados",
            "utils",
        ];

        const archivos = [
            ...listarTs("."),
            ...subcarpetas.flatMap((carpeta) =>
                listarTs(carpeta).map((nombre) => `${carpeta}/${nombre}`),
            ),
        ].filter((archivo) => archivo !== "data-source.ts");

        const infractores = archivos.filter((archivo) =>
            /from\s+["'][^"']*data-source["']|require\s*\(\s*["'][^"']*data-source["']\s*\)/.test(
                sinComentarios(leerSrc(archivo)),
            ),
        );

        if (infractores.length > 0) {
            throw new Error(
                "Estos archivos importan `src/data-source.ts`, que es código muerto (TypeORM/Postgres, sin uso):\n\n" +
                    infractores
                        .map(
                            (archivo, indice) =>
                                `   ${indice + 1}. ${archivo}\n` +
                                "      Por qué: el proyecto usa `src/bd.ts` (pool de MySQL); `data-source.ts` no lo importa nadie.\n" +
                                "      Solución: quitá ese import y usá `src/bd.ts` o los hooks de `data/`.",
                        )
                        .join("\n\n") +
                    "\n",
            );
        }
    });
});
