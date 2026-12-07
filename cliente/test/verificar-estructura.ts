import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Contexto, ResultadoRegla } from "./reglas.ts";
import {
  crearEntidadDesdeCarpeta,
  descubrirEntidades,
  ejecutarReglasEstructura,
  leerRutasDocumentadas,
  type EntidadEstructura,
} from "./estructura.ts";
import { crearGit, estaDentro, rutaRelativa } from "./utilidades.ts";

/** Raíz del proyecto (`cliente/`), calculada desde la ubicación del script. */
const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

/** Opciones aceptadas por la línea de comandos. */
interface Opciones {
  todo: boolean;
  json: boolean;
  estricto: boolean;
  ayuda: boolean;
  objetivo: string | null;
}

/** Reglas que no se pueden comprobar leyendo archivos. */
const NO_VERIFICABLES = [
  "Correspondencia semántica entre una sección de ESTRUCTURA.md y una entidad.",
  "Calidad del nombre (idioma, claridad): solo se valida la existencia y la extensión.",
  "Archivos que no sean .ts/.tsx/.css (imágenes, videos, binarios) fuera de las rutas documentadas.",
];

const AYUDA = `
Verificador de estructura · ESTRUCTURA.md (cliente)

Uso:
  node test/verificar-estructura.ts                 Revisa todo (documentación + entidades).
  node test/verificar-estructura.ts <ruta|entidad>  Revisa una entidad, carpeta o archivo.
  node test/verificar-estructura.ts caja            Busca la entidad por nombre.

Qué valida:
  1. Documentación: cada ruta listada en ESTRUCTURA.md existe en disco y cada
     archivo de src/ figura en el registro.
  2. Convenciones: extensiones .ts/.tsx y ubicación de fetch/reducers.
  3. Contrato por entidad: archivos obligatorios, rutas, nombres, flujo de
     dependencias, límite de useState y componentes presentacionales.

Opciones:
  --todo, -t     Revisa todo el proyecto (igual que sin argumentos).
  --json         Devuelve el informe en JSON.
  --estricto     Falla también cuando hay advertencias.
  --ayuda, -h    Muestra esta ayuda.

Códigos de salida:
  0  Sin errores (puede haber advertencias).
  1  Hay errores (o advertencias con --estricto).
  2  Entidad o ruta no encontrada.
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
    ayuda: false,
    objetivo: null,
  };

  for (const arg of args) {
    if (arg === "--todo" || arg === "-t") opciones.todo = true;
    else if (arg === "--json") opciones.json = true;
    else if (arg === "--estricto") opciones.estricto = true;
    else if (arg === "--ayuda" || arg === "-h") opciones.ayuda = true;
    else if (!arg.startsWith("-") && opciones.objetivo === null) opciones.objetivo = arg;
  }

  return opciones;
}

/**
 * Quita separadores y pasa a minúsculas para comparar nombres.
 * @param valor Texto original.
 * @returns Texto compacto.
 */
function compactar(valor: string): string {
  return valor.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

/**
 * Busca una entidad por nombre entre las descubiertas.
 * @param valor Nombre o ruta relativa.
 * @param entidades Entidades disponibles.
 * @returns Entidad encontrada o `null`.
 */
function buscarPorNombre(
  valor: string,
  entidades: EntidadEstructura[],
): EntidadEstructura | null {
  const clave = compactar(valor);
  const exactas = entidades.filter((entidad) => compactar(entidad.etiqueta) === clave);
  if (exactas.length === 1) return exactas[0];
  if (exactas.length > 1) return exactas[0];

  const parciales = entidades.filter((entidad) =>
    compactar(entidad.etiqueta).includes(clave),
  );
  return parciales.length === 1 ? parciales[0] : null;
}

/**
 * Resuelve la entidad o carpeta indicada por el usuario.
 * @param ctx Contexto de ejecución.
 * @param valor Argumento posicional.
 * @param entidades Entidades descubiertas.
 * @returns Entidad resuelta o `null`.
 */
function resolverEntidad(
  ctx: Contexto,
  valor: string,
  entidades: EntidadEstructura[],
): EntidadEstructura | null {
  const candidatos = [path.resolve(process.cwd(), valor), path.resolve(RAIZ, valor)];
  const encontrada = candidatos.find((candidato) => existsSync(candidato));

  if (encontrada === undefined) return buscarPorNombre(valor, entidades);

  const datos = statSync(encontrada);
  const carpeta = datos.isDirectory() ? encontrada : path.dirname(encontrada);

  const conocida = entidades.find(
    (entidad) =>
      entidad.carpeta === carpeta ||
      (datos.isFile() && estaDentro(entidad.carpeta, encontrada)),
  );
  if (conocida) return conocida;

  if (!estaDentro(path.join(RAIZ, "src"), carpeta)) return null;
  return crearEntidadDesdeCarpeta(ctx, carpeta);
}

/**
 * Crea el contexto compartido por las reglas.
 * @param entidad Entidad revisada, si la hay.
 * @returns Contexto de ejecución.
 */
function crearContexto(entidad: EntidadEstructura | null): Contexto {
  const fecha = new Date();
  const hoy = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(fecha.getDate()).padStart(2, "0")}`;

  return {
    raiz: RAIZ,
    objetivo: entidad?.carpeta ?? null,
    archivosObjetivo: entidad?.archivos ?? [],
    git: crearGit(RAIZ),
    hoy,
    incluirGlobales: true,
  };
}

/**
 * Imprime el detalle de un hallazgo.
 * @param hallazgo Hallazgo a mostrar.
 * @returns Línea formateada.
 */
function formatearHallazgo(hallazgo: ResultadoRegla["hallazgos"][number]): string {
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
  contexto: { alcance: string; entidades: number },
  opciones: Opciones,
): void {
  console.log(negrita("Verificador de estructura · ESTRUCTURA.md (cliente)"));
  console.log(`${gris("Raíz:")}    ${RAIZ}`);
  console.log(`${gris("Alcance:")} ${contexto.alcance}`);

  let grupoActual = "";
  for (const resultado of resultados) {
    if (resultado.grupo && resultado.grupo !== grupoActual) {
      grupoActual = resultado.grupo;
      console.log("");
      console.log(negrita(grupoActual));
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
      `${verde(`${ok} regla(s) OK`)} · ${gris(`${omitidas} omitida(s)`)} · ` +
      `${contexto.entidades} entidad(es)`,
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
 * Punto de entrada del verificador de estructura.
 */
function principal(): void {
  const opciones = leerArgumentos(process.argv.slice(2));

  if (opciones.ayuda) {
    console.log(AYUDA);
    return;
  }

  const ctxBase = crearContexto(null);
  const entidades = descubrirEntidades(ctxBase);

  let entidad: EntidadEstructura | null = null;
  if (!opciones.todo && opciones.objetivo !== null) {
    entidad = resolverEntidad(ctxBase, opciones.objetivo, entidades);
    if (entidad === null) {
      console.error(`No se encontró la entidad o ruta "${opciones.objetivo}".`);
      process.exitCode = 2;
      return;
    }
  }

  const ctx = crearContexto(entidad);
  const doc = leerRutasDocumentadas(ctx);
  const resultados = ejecutarReglasEstructura(ctx, doc, entidad);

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
          alcance: entidad ? rutaRelativa(RAIZ, entidad.carpeta) : "todo el cliente",
          fecha: new Date().toISOString(),
          entidad: entidad
            ? {
                clave: entidad.clave,
                etiqueta: entidad.etiqueta,
                tipo: entidad.tipo,
                carpeta: rutaRelativa(RAIZ, entidad.carpeta),
                archivos: entidad.archivos.map((archivo) => rutaRelativa(RAIZ, archivo)),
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
            entidades: entidades.length,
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
        alcance: entidad
          ? `${rutaRelativa(RAIZ, entidad.carpeta)} · entidad "${entidad.etiqueta}"`
          : `todo el cliente · ${entidades.length} entidad(es)`,
        entidades: entidades.length,
      },
      opciones,
    );
  }

  if (errores > 0 || (opciones.estricto && advertencias > 0)) {
    process.exitCode = 1;
  }
}

principal();
