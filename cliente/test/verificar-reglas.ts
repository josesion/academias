import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  NO_VERIFICABLES,
  ejecutarReglasGlobales,
  ejecutarReglasLocales,
  reglasGlobalesOmitidas,
  type Hallazgo,
  type ResultadoRegla,
} from "./reglas.ts";
import {
  detectarEntidad,
  ejecutarReglasEntidad,
  reglaCarpetasGlobales,
  type EntidadDetectada,
} from "./entidad.ts";
import { crearGit, estaDentro, listarArchivos, rutaRelativa } from "./utilidades.ts";

/** Raíz del proyecto (`cliente/`), calculada desde la ubicación del script. */
const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

/** Opciones aceptadas por la línea de comandos. */
interface Opciones {
  todo: boolean;
  json: boolean;
  estricto: boolean;
  global: boolean;
  ayuda: boolean;
  objetivo: string | null;
}

const AYUDA = `
Verificador de reglas del AGENTS.md (cliente)

Uso:
  node test/verificar-reglas.ts                    Revisa todo el cliente.
  node test/verificar-reglas.ts <ruta>             Revisa un archivo, carpeta o entidad.
  node test/verificar-reglas.ts Caja               Busca la entidad por nombre.
  node test/verificar-reglas.ts --todo             Igual que sin argumentos.

Al pasar una ruta de una entidad (por ejemplo src/pagina/privado/caja) se valida
también el contrato de entidad: archivos obligatorios, rutas y nombres, flujo de
dependencias entre carpetas, límite de useState (más de 10 exige useReducer) y
componentes presentacionales.

Opciones:
  --todo, -t        Revisa toda la estructura del cliente.
  --global          Incluye las reglas globales al revisar una ruta.
  --json            Devuelve el informe en JSON.
  --estricto        Falla también cuando hay advertencias.
  --ayuda, -h       Muestra esta ayuda.

Códigos de salida:
  0  Sin errores (puede haber advertencias).
  1  Hay errores (o advertencias con --estricto).
  2  Ruta no encontrada o ambigua.
`.trim();

const COLOR = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;

/**
 * Aplica color ANSI a un texto cuando la salida es interactiva.
 * @param codigo Código ANSI.
 * @param texto Texto a colorear.
 * @returns Texto con color o sin cambios.
 */
function color(codigo: string, texto: string): string {
  return COLOR ? `\x1b[${codigo}m${texto}\x1b[0m` : texto;
}

const rojo = (texto: string): string => color("31", texto);
const amarillo = (texto: string): string => color("33", texto);
const verde = (texto: string): string => color("32", texto);
const gris = (texto: string): string => color("90", texto);
const negrita = (texto: string): string => color("1", texto);

/**
 * Lee los argumentos de la línea de comandos.
 * @param args Argumentos sin el binario ni el script.
 * @returns Opciones normalizadas.
 */
function leerArgumentos(args: string[]): Opciones {
  const opciones: Opciones = {
    todo: false,
    json: false,
    estricto: false,
    global: false,
    ayuda: false,
    objetivo: null,
  };

  for (const arg of args) {
    if (arg === "--todo" || arg === "-t") opciones.todo = true;
    else if (arg === "--json") opciones.json = true;
    else if (arg === "--estricto") opciones.estricto = true;
    else if (arg === "--global") opciones.global = true;
    else if (arg === "--ayuda" || arg === "-h") opciones.ayuda = true;
    else if (!arg.startsWith("-") && opciones.objetivo === null) opciones.objetivo = arg;
  }

  return opciones;
}

/**
 * Busca una entidad por nombre cuando no se pasa una ruta completa.
 * @param valor Nombre o ruta relativa.
 * @returns Ruta absoluta, o `null` si no hay coincidencias.
 */
function buscarPorNombre(valor: string): string | null {
  const normalizado = valor.replace(/\\/g, "/").replace(/\/$/, "").toLowerCase();
  const archivos = listarArchivos(path.join(RAIZ, "src"));

  const porArchivo = archivos.filter(
    (archivo) => path.basename(archivo).toLowerCase() === normalizado,
  );
  if (porArchivo.length === 1) return porArchivo[0];

  const carpetas = new Set<string>();
  for (const archivo of archivos) {
    const partes = rutaRelativa(RAIZ, archivo).toLowerCase().split("/");
    const indice = partes.indexOf(normalizado);
    if (indice === -1) continue;
    carpetas.add(path.join(RAIZ, ...partes.slice(0, indice + 1)));
  }

  if (carpetas.size === 1) return [...carpetas][0];

  if (carpetas.size > 1) {
    console.error(`La entidad "${valor}" es ambigua. Coincidencias:`);
    for (const carpeta of [...carpetas].sort()) {
      console.error(`  - ${rutaRelativa(RAIZ, carpeta)}`);
    }
    console.error("Pasá la ruta completa para desambiguar.");
  }

  return null;
}

/**
 * Resuelve el objetivo indicado por el usuario.
 * @param valor Argumento posicional.
 * @returns Ruta absoluta existente, o `null` si no se encuentra.
 */
function resolverObjetivo(valor: string): string | null {
  const candidatos = [path.resolve(process.cwd(), valor), path.resolve(RAIZ, valor)];
  for (const candidato of candidatos) {
    if (existsSync(candidato)) return candidato;
  }

  const enSrc = path.join(RAIZ, "src", valor);
  if (existsSync(enSrc)) return enSrc;

  return buscarPorNombre(valor);
}

/**
 * Obtiene los archivos que abarca el objetivo.
 * @param objetivo Ruta absoluta del archivo o carpeta.
 * @returns Lista de archivos absolutos.
 */
function archivosDelObjetivo(objetivo: string): string[] {
  return statSync(objetivo).isDirectory() ? listarArchivos(objetivo) : [objetivo];
}

/**
 * Imprime el detalle de un hallazgo.
 * @param hallazgo Hallazgo a mostrar.
 * @returns Línea formateada.
 */
function formatearHallazgo(hallazgo: Hallazgo): string {
  const ubicacion = hallazgo.linea
    ? `${hallazgo.archivo}:${hallazgo.linea}`
    : hallazgo.archivo;
  const marca = hallazgo.severidad === "error" ? rojo("error") : amarillo("aviso");
  return `        ${gris(ubicacion)}  ${marca}  ${hallazgo.mensaje}`;
}

/**
 * Imprime el informe legible en consola.
 * @param resultados Resultados de las reglas.
 * @param contexto Datos del alcance ejecutado.
 * @param opciones Opciones de ejecución.
 */
function imprimirInforme(
  resultados: ResultadoRegla[],
  contexto: {
    objetivo: string | null;
    archivos: number;
    gitRaiz: string | null;
    rama: string | null;
    entidad: EntidadDetectada | null;
  },
  opciones: Opciones,
): void {
  console.log(negrita("Verificador de reglas · AGENTS.md (cliente)"));
  console.log(`${gris("Raíz:")}    ${RAIZ}`);
  console.log(
    `${gris("Alcance:")} ${
      contexto.objetivo ? rutaRelativa(RAIZ, contexto.objetivo) : "todo el cliente (src/)"
    } · ${contexto.archivos} archivo(s)`,
  );
  if (contexto.entidad) {
    const relacionados = Object.values(contexto.entidad.archivos).reduce(
      (suma, lista) => suma + lista.length,
      0,
    );
    console.log(
      `${gris("Entidad:")}  ${contexto.entidad.etiqueta} (${relacionados} archivo(s) relacionado(s))`,
    );
  }
  console.log(
    `${gris("Git:")}     ${contexto.gitRaiz ?? "no disponible"}${
      contexto.rama ? ` · rama ${contexto.rama}` : ""
    }`,
  );
  console.log("");

  let grupoActual = "";
  for (const resultado of resultados) {
    if (resultado.grupo && resultado.grupo !== grupoActual) {
      grupoActual = resultado.grupo;
      console.log("");
      console.log(
        negrita(`Contrato de entidad: ${contexto.entidad?.etiqueta ?? resultado.grupo}`),
      );
    }

    if (resultado.omitida) {
      console.log(
        `${gris("[-]")} ${resultado.titulo} ${gris(`— omitida: ${resultado.omitida}`)}`,
      );
      continue;
    }

    if (resultado.total === 0) {
      console.log(
        `${verde("[OK]")} ${resultado.titulo} ${gris(
          `— ${resultado.revisados} revisado(s)`,
        )}`,
      );
      continue;
    }

    const marca = resultado.errores > 0 ? rojo("[ERROR]") : amarillo("[AVISO]");
    const detalle = [
      resultado.errores > 0 ? `${resultado.errores} error(es)` : null,
      resultado.advertencias > 0 ? `${resultado.advertencias} aviso(s)` : null,
    ]
      .filter(Boolean)
      .join(", ");

    console.log(`${marca} ${resultado.titulo} ${gris(`— ${detalle}`)}`);

    for (const hallazgo of resultado.hallazgos.slice(0, 12)) {
      console.log(formatearHallazgo(hallazgo));
    }

    if (resultado.total > 12) {
      console.log(gris(`        ... y ${resultado.total - 12} hallazgo(s) más`));
    }
  }

  const errores = resultados.reduce((suma, resultado) => suma + resultado.errores, 0);
  const advertencias = resultados.reduce(
    (suma, resultado) => suma + resultado.advertencias,
    0,
  );
  const ok = resultados.filter(
    (resultado) => !resultado.omitida && resultado.total === 0,
  ).length;
  const omitidas = resultados.filter((resultado) => resultado.omitida).length;

  console.log("");
  console.log(
    `${negrita("Resumen:")} ${errores > 0 ? rojo(`${errores} error(es)`) : verde("0 errores")} · ` +
      `${advertencias > 0 ? amarillo(`${advertencias} aviso(s)`) : "0 avisos"} · ` +
      `${verde(`${ok} regla(s) OK`)} · ${gris(`${omitidas} omitida(s)`)}`,
  );

  console.log("");
  console.log(gris("No verificable automáticamente:"));
  for (const nota of NO_VERIFICABLES) {
    console.log(gris(`  · ${nota}`));
  }

  if (opciones.estricto && advertencias > 0) {
    console.log("");
    console.log(amarillo("Modo estricto: las advertencias cuentan como fallo."));
  }
}

/**
 * Punto de entrada del verificador.
 */
function principal(): void {
  const opciones = leerArgumentos(process.argv.slice(2));

  if (opciones.ayuda) {
    console.log(AYUDA);
    return;
  }

  let objetivo: string | null = null;
  if (!opciones.todo && opciones.objetivo !== null) {
    objetivo = resolverObjetivo(opciones.objetivo);
    if (objetivo === null) {
      console.error(`No se encontró la ruta o entidad "${opciones.objetivo}".`);
      process.exitCode = 2;
      return;
    }
  }

  if (objetivo !== null && !estaDentro(RAIZ, objetivo)) {
    console.error("La ruta indicada está fuera de la carpeta cliente/.");
    process.exitCode = 2;
    return;
  }

  const archivosObjetivo = objetivo === null ? [] : archivosDelObjetivo(objetivo);
  const totalArchivos =
    objetivo === null
      ? listarArchivos(path.join(RAIZ, "src")).length
      : archivosObjetivo.length;
  const git = crearGit(RAIZ);
  const fecha = new Date();
  const hoy = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(fecha.getDate()).padStart(2, "0")}`;

  const contexto = {
    raiz: RAIZ,
    objetivo,
    archivosObjetivo,
    git,
    hoy,
    incluirGlobales: opciones.todo || opciones.global || objetivo === null,
  };

  const entidad = objetivo === null ? null : detectarEntidad(contexto, objetivo);
  const objetivoEsCarpeta =
    objetivo !== null && existsSync(objetivo) && statSync(objetivo).isDirectory();
  const tocaCarpetasGlobales =
    objetivo === null ||
    (objetivoEsCarpeta &&
      (estaDentro(path.join(RAIZ, "src", "contexto"), objetivo as string) ||
        estaDentro(path.join(RAIZ, "src", "utils"), objetivo as string)));

  const resultados = [
    ...ejecutarReglasLocales(contexto),
    ...(entidad ? ejecutarReglasEntidad(contexto, entidad) : []),
    ...(tocaCarpetasGlobales ? [reglaCarpetasGlobales(contexto)] : []),
    ...(contexto.incluirGlobales
      ? ejecutarReglasGlobales(contexto)
      : reglasGlobalesOmitidas()),
  ];

  const errores = resultados.reduce((suma, resultado) => suma + resultado.errores, 0);
  const advertencias = resultados.reduce(
    (suma, resultado) => suma + resultado.advertencias,
    0,
  );

  if (opciones.json) {
    console.log(
      JSON.stringify(
        {
          raiz: RAIZ,
          alcance: objetivo === null ? "todo el cliente" : rutaRelativa(RAIZ, objetivo),
          fecha: fecha.toISOString(),
          git: { raiz: git.raizGit, rama: git.rama() },
          entidad: entidad
            ? {
                clave: entidad.clave,
                etiqueta: entidad.etiqueta,
                archivos: Object.fromEntries(
                  Object.entries(entidad.archivos).map(([categoria, lista]) => [
                    categoria,
                    lista.map((archivo) => rutaRelativa(RAIZ, archivo)),
                  ]),
                ),
              }
            : null,
          reglas: resultados,
          resumen: {
            errores,
            advertencias,
            ok: resultados.filter(
              (resultado) => !resultado.omitida && resultado.total === 0,
            ).length,
            omitidas: resultados.filter((resultado) => resultado.omitida).length,
          },
          noVerificables: NO_VERIFICABLES,
        },
        null,
        2,
      ),
    );
  } else {
    imprimirInforme(
      resultados,
      {
        objetivo,
        archivos: totalArchivos,
        gitRaiz: git.raizGit,
        rama: git.rama(),
        entidad,
      },
      opciones,
    );
  }

  if (errores > 0 || (opciones.estricto && advertencias > 0)) {
    process.exitCode = 1;
  }
}

principal();
