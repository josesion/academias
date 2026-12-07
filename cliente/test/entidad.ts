import { existsSync, statSync } from "node:fs";
import path from "node:path";
import {
  crearRecolector,
  type Contexto,
  type ResultadoRegla,
  type Severidad,
} from "./reglas.ts";
import {
  EXTENSIONES_CODIGO,
  estaDentro,
  leerArchivo,
  listarArchivos,
  rutaRelativa,
} from "./utilidades.ts";

/** Carpetas del contrato de entidad. */
export type CategoriaEntidad =
  | "servicio"
  | "tipadosTs"
  | "reducers"
  | "hooks"
  | "hookNegocios"
  | "pagina"
  | "componentes"
  | "contexto"
  | "utils";

/** Archivos relacionados con una entidad, agrupados por carpeta del contrato. */
export type ArchivosEntidad = Record<CategoriaEntidad, string[]>;

/** Entidad detectada a partir de una ruta del proyecto. */
export interface EntidadDetectada {
  clave: string;
  etiqueta: string;
  archivos: ArchivosEntidad;
}

/** Directorios reales del proyecto (con alias para los nombres del contrato). */
interface Directorios {
  servicio: string | null;
  tipados: string | null;
  reducers: string;
  hooks: string;
  hookNegocios: string;
  pagina: string | null;
  componentes: string;
  contexto: string;
  utils: string;
}

/** Mapa de nombres de carpeta a categoría del contrato. */
const ALIAS_CARPETA: Record<string, CategoriaEntidad> = {
  servicio: "servicio",
  fetch: "servicio",
  tipadosTs: "tipadosTs",
  tipado: "tipadosTs",
  reducers: "reducers",
  reducer: "reducers",
  hooks: "hooks",
  hookNegocios: "hookNegocios",
  pagina: "pagina",
  paginas: "pagina",
  componentes: "componentes",
  contexto: "contexto",
  utils: "utils",
};

/** Reglas de dependencia entre carpetas del flujo de una entidad. */
const DEPENDENCIAS_PROHIBIDAS: Array<{
  desde: CategoriaEntidad;
  hacia: CategoriaEntidad;
  severidad: Severidad;
  mensaje: string;
}> = [
  {
    desde: "hooks",
    hacia: "servicio",
    severidad: "error",
    mensaje: "el hook de lógica no debe importar el fetch; los servicios llegan en config",
  },
  {
    desde: "hooks",
    hacia: "hookNegocios",
    severidad: "error",
    mensaje: "el hook de lógica no debe depender del seteo de negocio",
  },
  {
    desde: "hooks",
    hacia: "pagina",
    severidad: "error",
    mensaje: "el hook de lógica no debe importar una página",
  },
  {
    desde: "hooks",
    hacia: "componentes",
    severidad: "error",
    mensaje: "el hook de lógica no debe importar componentes visuales",
  },
  {
    desde: "servicio",
    hacia: "hooks",
    severidad: "error",
    mensaje: "el fetch no debe depender de los hooks",
  },
  {
    desde: "servicio",
    hacia: "hookNegocios",
    severidad: "error",
    mensaje: "el fetch no debe depender del seteo de negocio",
  },
  {
    desde: "servicio",
    hacia: "pagina",
    severidad: "error",
    mensaje: "el fetch no debe depender de una página",
  },
  {
    desde: "servicio",
    hacia: "componentes",
    severidad: "error",
    mensaje: "el fetch no debe depender de componentes",
  },
  {
    desde: "servicio",
    hacia: "reducers",
    severidad: "advertencia",
    mensaje: "el fetch no debería conocer reducers",
  },
  {
    desde: "componentes",
    hacia: "servicio",
    severidad: "error",
    mensaje: "un componente presentacional no debe importar el fetch",
  },
  {
    desde: "componentes",
    hacia: "hookNegocios",
    severidad: "error",
    mensaje: "un componente debe recibir props, no invocar el seteo de negocio",
  },
  {
    desde: "componentes",
    hacia: "pagina",
    severidad: "error",
    mensaje: "un componente no debe importar una página",
  },
  {
    desde: "componentes",
    hacia: "hooks",
    severidad: "advertencia",
    mensaje: "componente importa un hook; confirmar que sea de UI y no lógica de negocio",
  },
  {
    desde: "componentes",
    hacia: "reducers",
    severidad: "advertencia",
    mensaje: "el reducer debería vivir en hooks/reducers, no en un componente",
  },
  {
    desde: "pagina",
    hacia: "servicio",
    severidad: "error",
    mensaje: "la página debe invocar al hook de negocio, no al fetch",
  },
  {
    desde: "pagina",
    hacia: "hooks",
    severidad: "advertencia",
    mensaje: "la página debería invocar al hook de negocio de la entidad",
  },
  {
    desde: "pagina",
    hacia: "reducers",
    severidad: "advertencia",
    mensaje: "la página no debería conocer el reducer directamente",
  },
  {
    desde: "hookNegocios",
    hacia: "pagina",
    severidad: "error",
    mensaje: "el seteo de negocio no debe importar una página",
  },
  {
    desde: "hookNegocios",
    hacia: "componentes",
    severidad: "error",
    mensaje: "el seteo de negocio no debe importar componentes",
  },
  {
    desde: "reducers",
    hacia: "servicio",
    severidad: "error",
    mensaje: "el reducer debe ser puro; no debe importar el fetch",
  },
  {
    desde: "reducers",
    hacia: "hookNegocios",
    severidad: "error",
    mensaje: "el reducer no debe depender del seteo de negocio",
  },
  {
    desde: "reducers",
    hacia: "pagina",
    severidad: "error",
    mensaje: "el reducer no debe depender de una página",
  },
  {
    desde: "reducers",
    hacia: "componentes",
    severidad: "error",
    mensaje: "el reducer no debe depender de componentes",
  },
  {
    desde: "reducers",
    hacia: "hooks",
    severidad: "advertencia",
    mensaje: "el reducer no debería depender de los hooks",
  },
  {
    desde: "tipadosTs",
    hacia: "servicio",
    severidad: "advertencia",
    mensaje: "los tipados no deberían importar el fetch",
  },
  {
    desde: "tipadosTs",
    hacia: "hooks",
    severidad: "advertencia",
    mensaje: "los tipados no deberían importar hooks",
  },
  {
    desde: "tipadosTs",
    hacia: "hookNegocios",
    severidad: "advertencia",
    mensaje: "los tipados no deberían importar el seteo de negocio",
  },
  {
    desde: "tipadosTs",
    hacia: "pagina",
    severidad: "advertencia",
    mensaje: "los tipados no deberían importar páginas",
  },
  {
    desde: "tipadosTs",
    hacia: "componentes",
    severidad: "advertencia",
    mensaje: "los tipados no deberían importar componentes",
  },
];

/**
 * Devuelve la primera carpeta existente entre varias alternativas.
 * @param raiz Raíz del proyecto.
 * @param nombres Nombres de carpeta dentro de `src`.
 * @returns Ruta absoluta o `null`.
 */
function resolverCarpeta(raiz: string, nombres: string[]): string | null {
  for (const nombre of nombres) {
    const ruta = path.join(raiz, "src", nombre);
    if (existsSync(ruta)) return ruta;
  }
  return null;
}

/**
 * Resuelve los directorios reales del proyecto.
 * @param ctx Contexto de ejecución.
 * @returns Directorios normalizados.
 */
function directorios(ctx: Contexto): Directorios {
  return {
    servicio: resolverCarpeta(ctx.raiz, ["servicio", "fetch"]),
    tipados: resolverCarpeta(ctx.raiz, ["tipadosTs", "tipado"]),
    reducers: path.join(ctx.raiz, "src", "reducers"),
    hooks: path.join(ctx.raiz, "src", "hooks"),
    hookNegocios: path.join(ctx.raiz, "src", "hookNegocios"),
    pagina: resolverCarpeta(ctx.raiz, ["pagina", "paginas"]),
    componentes: path.join(ctx.raiz, "src", "componentes"),
    contexto: path.join(ctx.raiz, "src", "contexto"),
    utils: path.join(ctx.raiz, "src", "utils"),
  };
}

/**
 * Indica si un archivo es código TypeScript de la aplicación.
 * @param archivo Ruta absoluta.
 * @returns `true` para `.ts`/`.tsx` que no sean declaraciones.
 */
function esCodigo(archivo: string): boolean {
  return /\.(ts|tsx)$/.test(archivo) && !archivo.endsWith(".d.ts");
}

/**
 * Escapa un texto para usarlo dentro de una expresión regular.
 * @param valor Texto original.
 * @returns Texto escapado.
 */
function escaparRegex(valor: string): string {
  return valor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Capitaliza la primera letra de un texto.
 * @param valor Texto original.
 * @returns Texto con la primera letra en mayúscula.
 */
function capitalizar(valor: string): string {
  return valor.charAt(0).toUpperCase() + valor.slice(1);
}

/**
 * Normaliza el nombre de una entidad a partir de un archivo o carpeta.
 * @param valor Nombre original.
 * @returns Clave en minúsculas y etiqueta visible.
 */
function normalizarEntidad(valor: string): { clave: string; etiqueta: string } {
  let etiqueta = valor.replace(/\.(tsx?|css|json)$/i, "");
  etiqueta = etiqueta.split(".")[0];
  etiqueta = etiqueta.replace(/Reducers?$/i, "").replace(/Page$/i, "");
  if (etiqueta === "") etiqueta = valor;
  return { clave: etiqueta.toLowerCase(), etiqueta };
}

/**
 * Obtiene la categoría del contrato a la que pertenece una ruta.
 * @param ctx Contexto de ejecución.
 * @param absoluta Ruta absoluta.
 * @returns Categoría o `null` si está fuera de `src/`.
 */
function categoriaDeRuta(ctx: Contexto, absoluta: string): CategoriaEntidad | null {
  const src = path.join(ctx.raiz, "src");
  if (!estaDentro(src, absoluta)) return null;
  const partes = rutaRelativa(src, absoluta).split("/");
  return ALIAS_CARPETA[partes[0]] ?? null;
}

/** Import detectado en un archivo. */
interface ImportDetectado {
  especificador: string;
  soloTipo: boolean;
}

/**
 * Indica si la cláusula de un import solo trae tipos (`import type` o `{ type X }`).
 * @param clausula Texto entre `import` y `from`.
 * @returns `true` si no hay ningún valor importado.
 */
function esImportSoloTipo(clausula: string): boolean {
  const limpia = clausula.trim();
  if (/^type\b/.test(limpia)) return true;

  const bloque = /^\{([\s\S]*)\}$/.exec(limpia);
  if (bloque === null) return false;

  const especificadores = bloque[1]
    .split(",")
    .map((parte) => parte.trim())
    .filter(Boolean);

  if (especificadores.length === 0) return false;
  return especificadores.every((parte) => /^type\b/.test(parte));
}

/**
 * Extrae los imports de un archivo TypeScript.
 * @param archivo Ruta absoluta.
 * @returns Imports detectados.
 */
function importsDe(archivo: string): ImportDetectado[] {
  const texto = leerArchivo(archivo);
  if (texto === null) return [];

  const imports: ImportDetectado[] = [];
  const conFrom = /\bimport\s+([\s\S]*?)\s+from\s*["']([^"']+)["']/g;
  const sinFrom = /\bimport\s*["']([^"']+)["']/g;
  let coincidencia: RegExpExecArray | null;

  while ((coincidencia = conFrom.exec(texto)) !== null) {
    imports.push({
      especificador: coincidencia[2],
      soloTipo: esImportSoloTipo(coincidencia[1]),
    });
  }

  while ((coincidencia = sinFrom.exec(texto)) !== null) {
    imports.push({ especificador: coincidencia[1], soloTipo: false });
  }

  return imports;
}

/**
 * Clasifica un import según la carpeta de destino.
 * @param ctx Contexto de ejecución.
 * @param archivo Archivo que importa.
 * @param especificador Ruta del import.
 * @returns Categoría de destino o `null` si es un paquete o un archivo suelto.
 */
function categoriaImport(
  ctx: Contexto,
  archivo: string,
  especificador: string,
): CategoriaEntidad | null {
  if (!especificador.startsWith(".")) return null;
  return categoriaDeRuta(ctx, path.resolve(path.dirname(archivo), especificador));
}

/**
 * Indica si un archivo importa (en tiempo de ejecución) una categoría dada.
 * @param ctx Contexto de ejecución.
 * @param archivos Archivos a revisar.
 * @param categoria Categoría buscada.
 * @returns `true` si al menos uno importa la categoría.
 */
function importaCategoria(
  ctx: Contexto,
  archivos: string[],
  categoria: CategoriaEntidad,
): boolean {
  return archivos.some((archivo) =>
    importsDe(archivo).some(
      (imp) =>
        !imp.soloTipo && categoriaImport(ctx, archivo, imp.especificador) === categoria,
    ),
  );
}

/**
 * Divide un nombre en segmentos comparables (camelCase, puntos, guiones y barras).
 * @param valor Nombre original.
 * @returns Segmentos en minúsculas.
 */
function segmentos(valor: string): string[] {
  return valor
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((parte) => parte.toLowerCase());
}

/**
 * Indica si un nombre contiene la entidad como segmento propio (admite plural).
 * @param valor Nombre a revisar.
 * @param clave Clave de la entidad en minúsculas.
 * @returns `true` si el nombre pertenece a la entidad.
 */
function nombreCoincide(valor: string, clave: string): boolean {
  const compacta = clave.replace(/[^a-zA-Z0-9]/g, "");
  const variantes = new Set([
    clave,
    `${clave}s`,
    `${clave}es`,
    compacta,
    `${compacta}s`,
    `${compacta}es`,
  ]);

  if (segmentos(valor).some((segmento) => variantes.has(segmento))) return true;

  const compacto = valor.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  return variantes.has(compacto);
}

/**
 * Detecta la entidad a la que pertenece una ruta del proyecto.
 * @param ctx Contexto de ejecución.
 * @param objetivo Ruta absoluta indicada por el usuario.
 * @returns Entidad detectada o `null` si la ruta no identifica una entidad.
 */
export function detectarEntidad(
  ctx: Contexto,
  objetivo: string,
): EntidadDetectada | null {
  const src = path.join(ctx.raiz, "src");
  if (!estaDentro(src, objetivo)) return null;

  const partes = rutaRelativa(src, objetivo).split("/");
  if (partes.length < 2) return null;

  const modulo = partes[0];
  if (!(modulo in ALIAS_CARPETA)) return null;
  if (modulo === "contexto" || modulo === "utils") return null;

  let nombre = "";
  if (modulo === "pagina" || modulo === "paginas") {
    const indice = partes.findIndex((parte) =>
      ["privado", "privada", "publico", "publica"].includes(parte),
    );
    if (indice === -1) return null;
    nombre = partes[indice + 1] ?? "";
  } else {
    const segundo = partes[1];
    if (segundo === undefined) return null;
    const rutaSegundo = path.join(src, modulo, segundo);
    const esCarpeta = existsSync(rutaSegundo) && statSync(rutaSegundo).isDirectory();
    nombre = esCarpeta ? segundo : segundo.replace(/\.[^.]+$/, "");
  }

  if (nombre === "") return null;
  if (["generales", "privado", "privada", "publico", "publica"].includes(nombre.toLowerCase())) {
    return null;
  }

  const { clave, etiqueta } = normalizarEntidad(nombre);
  const dirs = directorios(ctx);
  const sinExtension = (archivo: string): string =>
    path.basename(archivo).replace(/\.(tsx?|css)$/, "");
  const contieneClave = (archivo: string): boolean =>
    nombreCoincide(sinExtension(archivo), clave);
  const carpetaCoincide = (raiz: string, archivo: string): boolean =>
    rutaRelativa(raiz, archivo)
      .split("/")
      .slice(0, -1)
      .some((parte) => nombreCoincide(parte, clave));

  const archivos: ArchivosEntidad = {
    servicio: dirs.servicio
      ? listarArchivos(dirs.servicio, EXTENSIONES_CODIGO).filter(contieneClave)
      : [],
    tipadosTs: dirs.tipados
      ? listarArchivos(dirs.tipados, EXTENSIONES_CODIGO).filter(contieneClave)
      : [],
    reducers: listarArchivos(dirs.reducers, EXTENSIONES_CODIGO).filter(contieneClave),
    hooks: listarArchivos(dirs.hooks, EXTENSIONES_CODIGO).filter(
      (archivo) => carpetaCoincide(dirs.hooks, archivo) || contieneClave(archivo),
    ),
    hookNegocios: listarArchivos(dirs.hookNegocios, EXTENSIONES_CODIGO).filter(
      (archivo) => carpetaCoincide(dirs.hookNegocios, archivo) || contieneClave(archivo),
    ),
    pagina: dirs.pagina
      ? listarArchivos(dirs.pagina, [".tsx", ".ts", ".css"]).filter((archivo) =>
          carpetaCoincide(dirs.pagina as string, archivo),
        )
      : [],
    componentes: listarArchivos(dirs.componentes, [".tsx", ".ts", ".css"]).filter((archivo) => {
      const partesRel = rutaRelativa(dirs.componentes, archivo).split("/");
      if (partesRel[0] === "generales") return false;
      return (
        partesRel
          .slice(0, -1)
          .some((parte) => nombreCoincide(parte, clave)) || contieneClave(archivo)
      );
    }),
    contexto: listarArchivos(dirs.contexto, EXTENSIONES_CODIGO).filter(contieneClave),
    utils: listarArchivos(dirs.utils, EXTENSIONES_CODIGO).filter(contieneClave),
  };

  const relacionados = Object.values(archivos).reduce(
    (suma, lista) => suma + lista.length,
    0,
  );
  if (relacionados < 2) return null;

  return { clave, etiqueta, archivos };
}

/**
 * Regla: la entidad tiene los archivos obligatorios del contrato.
 * @param ctx Contexto de ejecución.
 * @param entidad Entidad detectada.
 * @returns Resultado de la regla.
 */
function reglaEstructura(ctx: Contexto, entidad: EntidadDetectada): ResultadoRegla {
  const rec = crearRecolector();
  const requeridos: Array<{
    categoria: CategoriaEntidad;
    nombre: string;
    esperado: string;
  }> = [
    {
      categoria: "tipadosTs",
      nombre: "tipado",
      esperado: "src/tipadosTs/<entidad>.ts",
    },
    {
      categoria: "servicio",
      nombre: "servicio fetch",
      esperado: "src/servicio/<entidad>.fetch.ts",
    },
    {
      categoria: "hookNegocios",
      nombre: "hook de negocio (seteo)",
      esperado: "src/hookNegocios/useAbm<Entidad>/useAbm<Entidad>.ts",
    },
    {
      categoria: "hooks",
      nombre: "hook de lógica",
      esperado: "src/hooks/useAbm<Entidad>.ts",
    },
    {
      categoria: "pagina",
      nombre: "página/vista",
      esperado: "src/pagina/privado/<Entidad>/",
    },
    {
      categoria: "componentes",
      nombre: "componentes visuales",
      esperado: "src/componentes/<Entidad>/",
    },
  ];

  for (const requerido of requeridos) {
    if (entidad.archivos[requerido.categoria].length > 0) continue;
    rec.agregar({
      severidad: "error",
      archivo: requerido.esperado,
      mensaje: `falta el ${requerido.nombre} de la entidad "${entidad.clave}"`,
    });
  }

  const textoHooks = entidad.archivos.hooks
    .map((archivo) => leerArchivo(archivo) ?? "")
    .join("\n");
  const textoNegocios = entidad.archivos.hookNegocios
    .map((archivo) => leerArchivo(archivo) ?? "")
    .join("\n");
  const usaGenerico = /useAbmGenerico/.test(textoHooks + textoNegocios);
  const usaReducer = entidad.archivos.reducers.length > 0 || /useReducer\s*\(/.test(textoHooks);

  if (!usaReducer && !usaGenerico) {
    rec.agregar({
      severidad: "advertencia",
      archivo: "src/reducers/",
      mensaje: `la entidad "${entidad.clave}" no tiene reducer propio ni usa useAbmGenerico`,
    });
  }

  return rec.resultado(
    "entidad-estructura",
    `Entidad "${entidad.clave}" · archivos del contrato`,
    "Contrato de entidad · Mapa de ficheros",
    requeridos.length + 1,
  );
}

/**
 * Regla: los archivos respetan las rutas y nombres del contrato.
 * @param ctx Contexto de ejecución.
 * @param entidad Entidad detectada.
 * @returns Resultado de la regla.
 */
function reglaUbicacion(ctx: Contexto, entidad: EntidadDetectada): ResultadoRegla {
  const rec = crearRecolector();
  const etiqueta = capitalizar(entidad.etiqueta);
  const clave = escaparRegex(entidad.clave);

  if (entidad.archivos.hookNegocios.length > 0) {
    const patron = new RegExp(`(^|/)useabm${clave}/useabm${clave}\\.ts$`, "i");
    const cumple = entidad.archivos.hookNegocios.some((archivo) =>
      patron.test(rutaRelativa(ctx.raiz, archivo)),
    );
    if (!cumple) {
      rec.agregar({
        severidad: "advertencia",
        archivo: "src/hookNegocios/",
        mensaje: `el seteo no está en carpeta propia; se esperaba src/hookNegocios/useAbm${etiqueta}/useAbm${etiqueta}.ts`,
      });
    }
  }

  if (entidad.archivos.hooks.length > 0) {
    const esperado = new RegExp(`(^|/)useabm${clave}\\.ts$`, "i");
    const cumple = entidad.archivos.hooks.some((archivo) =>
      esperado.test(rutaRelativa(ctx.raiz, archivo)),
    );
    if (!cumple) {
      rec.agregar({
        severidad: "advertencia",
        archivo: "src/hooks/",
        mensaje: `la lógica no usa el nombre del contrato; se esperaba src/hooks/useAbm${etiqueta}.ts`,
      });
    }
  }

  if (entidad.archivos.pagina.length > 0) {
    const cumple = entidad.archivos.pagina.some((archivo) => /page\.tsx$/i.test(archivo));
    if (!cumple) {
      rec.agregar({
        severidad: "advertencia",
        archivo: "src/pagina/",
        mensaje: `no se encontró una vista ${etiqueta}Page.tsx`,
      });
    }
  }

  if (entidad.archivos.componentes.length > 0) {
    const cumple = entidad.archivos.componentes.some((archivo) => {
      const rel = rutaRelativa(path.join(ctx.raiz, "src", "componentes"), archivo);
      return rel.toLowerCase().split("/")[0].includes(entidad.clave);
    });
    if (!cumple) {
      rec.agregar({
        severidad: "advertencia",
        archivo: "src/componentes/",
        mensaje: `se esperaba una carpeta src/componentes/${etiqueta}/`,
      });
    }
  }

  return rec.resultado(
    "entidad-ubicacion",
    `Entidad "${entidad.clave}" · rutas y nombres`,
    "Contrato de entidad · Mapa de ficheros",
    4,
  );
}

/**
 * Regla: el flujo de dependencias respeta el contrato.
 * @param ctx Contexto de ejecución.
 * @param entidad Entidad detectada.
 * @returns Resultado de la regla.
 */
function reglaFlujo(ctx: Contexto, entidad: EntidadDetectada): ResultadoRegla {
  const rec = crearRecolector();
  const codigo = [
    ...new Set(
      Object.values(entidad.archivos)
        .flat()
        .filter(esCodigo),
    ),
  ];
  const reportados = new Set<string>();

  for (const archivo of codigo) {
    const origen = categoriaDeRuta(ctx, archivo);
    if (origen === null) continue;

    for (const imp of importsDe(archivo)) {
      if (imp.soloTipo) continue;
      const destino = categoriaImport(ctx, archivo, imp.especificador);
      if (destino === null) continue;

      const regla = DEPENDENCIAS_PROHIBIDAS.find(
        (dependencia) => dependencia.desde === origen && dependencia.hacia === destino,
      );
      if (!regla) continue;

      const claveHallazgo = `${archivo}|${destino}`;
      if (reportados.has(claveHallazgo)) continue;
      reportados.add(claveHallazgo);

      rec.agregar({
        severidad: regla.severidad,
        archivo: rutaRelativa(ctx.raiz, archivo),
        mensaje: `importa ${destino}: ${regla.mensaje}`,
      });
    }
  }

  const negocios = entidad.archivos.hookNegocios;
  if (negocios.length > 0 && !importaCategoria(ctx, negocios, "servicio")) {
    rec.agregar({
      severidad: "error",
      archivo: "src/hookNegocios/",
      mensaje: "el seteo no importa el servicio fetch de la entidad",
    });
  }

  if (negocios.length > 0 && !importaCategoria(ctx, negocios, "hooks")) {
    rec.agregar({
      severidad: "error",
      archivo: "src/hookNegocios/",
      mensaje: "el seteo no delega la lógica en src/hooks/",
    });
  }

  const paginas = entidad.archivos.pagina.filter(esCodigo);
  if (paginas.length > 0 && !importaCategoria(ctx, paginas, "hookNegocios")) {
    rec.agregar({
      severidad: "error",
      archivo: "src/pagina/",
      mensaje: "la página no invoca al hook de negocio de la entidad",
    });
  }

  return rec.resultado(
    "entidad-flujo",
    `Entidad "${entidad.clave}" · flujo de dependencias`,
    "Contrato de entidad · Flujo de datos",
    codigo.length,
  );
}

/**
 * Regla: más de 10 estados exigen `useReducer`.
 * @param ctx Contexto de ejecución.
 * @param entidad Entidad detectada.
 * @returns Resultado de la regla.
 */
function reglaUseState(ctx: Contexto, entidad: EntidadDetectada): ResultadoRegla {
  const rec = crearRecolector();
  const codigo = [...new Set(Object.values(entidad.archivos).flat().filter(esCodigo))];
  let revisados = 0;

  for (const archivo of codigo) {
    const texto = leerArchivo(archivo);
    if (texto === null) continue;

    const cantidad = (texto.match(/\buseState\s*[<(]/g) ?? []).length;
    if (cantidad === 0) continue;
    revisados += 1;

    if (cantidad <= 10) continue;
    rec.agregar({
      severidad: "error",
      archivo: rutaRelativa(ctx.raiz, archivo),
      mensaje: `${cantidad} useState en el archivo; con más de 10 estados usar useReducer`,
    });
  }

  return rec.resultado(
    "entidad-usestate",
    `Entidad "${entidad.clave}" · límite de useState`,
    "Contrato de entidad · Regla de estado",
    revisados,
  );
}

/**
 * Regla: los componentes visuales no contienen lógica pesada.
 * @param ctx Contexto de ejecución.
 * @param entidad Entidad detectada.
 * @returns Resultado de la regla.
 */
function reglaComponentes(ctx: Contexto, entidad: EntidadDetectada): ResultadoRegla {
  const rec = crearRecolector();
  const componentes = entidad.archivos.componentes.filter((archivo) =>
    archivo.endsWith(".tsx"),
  );

  for (const archivo of componentes) {
    const texto = leerArchivo(archivo);
    if (texto === null) continue;
    const relativo = rutaRelativa(ctx.raiz, archivo);

    if (/\buseReducer\s*\(/.test(texto)) {
      rec.agregar({
        severidad: "advertencia",
        archivo: relativo,
        mensaje: "componente con useReducer; el reducer debería vivir en hooks/reducers",
      });
    }

    if (/\b(fetch|axios)\s*[.(]/.test(texto)) {
      rec.agregar({
        severidad: "error",
        archivo: relativo,
        mensaje: "componente con llamada directa a la API; debe recibir los datos por props",
      });
    }

    const lineas = texto.split(/\r?\n/).length;
    if (lineas > 250) {
      rec.agregar({
        severidad: "advertencia",
        archivo: relativo,
        mensaje: `componente de ${lineas} líneas; revisar si la lógica debería ir al hook`,
      });
    }
  }

  return rec.resultado(
    "entidad-componentes",
    `Entidad "${entidad.clave}" · componentes presentacionales`,
    "Contrato de entidad · Regla de oro",
    componentes.length,
  );
}

/**
 * Ejecuta las reglas del contrato de entidad.
 * @param ctx Contexto de ejecución.
 * @param entidad Entidad detectada.
 * @returns Resultados de las reglas, marcados con el grupo `entidad`.
 */
export function ejecutarReglasEntidad(
  ctx: Contexto,
  entidad: EntidadDetectada,
): ResultadoRegla[] {
  return [
    reglaEstructura(ctx, entidad),
    reglaUbicacion(ctx, entidad),
    reglaFlujo(ctx, entidad),
    reglaUseState(ctx, entidad),
    reglaComponentes(ctx, entidad),
  ].map((resultado) => ({ ...resultado, grupo: "entidad" }));
}

/**
 * Regla: las carpetas globales mantienen su responsabilidad.
 * @param ctx Contexto de ejecución.
 * @returns Resultado de la regla.
 */
export function reglaCarpetasGlobales(ctx: Contexto): ResultadoRegla {
  const rec = crearRecolector();
  const contexto = listarArchivos(path.join(ctx.raiz, "src", "contexto"), EXTENSIONES_CODIGO);
  const utils = listarArchivos(path.join(ctx.raiz, "src", "utils"), EXTENSIONES_CODIGO);

  for (const archivo of contexto) {
    const texto = leerArchivo(archivo) ?? "";
    const relativo = rutaRelativa(ctx.raiz, archivo);

    if (!/createContext/.test(texto)) {
      rec.agregar({
        severidad: "advertencia",
        archivo: relativo,
        mensaje: "no crea un contexto; confirmar si el estado global se administra con useContext",
      });
    }

    if (
      importsDe(archivo).some(
        (imp) => !imp.soloTipo && /\.fetch(\.ts)?$/.test(imp.especificador),
      )
    ) {
      rec.agregar({
        severidad: "advertencia",
        archivo: relativo,
        mensaje: "el contexto importa un fetch; el estado global no debería llamar a la API",
      });
    }
  }

  for (const archivo of utils) {
    const relativo = rutaRelativa(ctx.raiz, archivo);

    for (const imp of importsDe(archivo)) {
      if (imp.soloTipo) continue;
      if (!/\/(hookNegocios|pagina|componentes|reducers)\//.test(imp.especificador)) continue;
      rec.agregar({
        severidad: "advertencia",
        archivo: relativo,
        mensaje: `utils debe ser genérico; importa ${imp.especificador}`,
      });
      break;
    }
  }

  return rec.resultado(
    "carpetas-globales",
    "Carpetas globales (contexto/utils)",
    "Contrato de entidad · Carpetas 2 y 9",
    contexto.length + utils.length,
  );
}
