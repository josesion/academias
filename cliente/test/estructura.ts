import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import {
  crearRecolector,
  type Contexto,
  type ResultadoRegla,
} from "./reglas.ts";
import {
  detectarEntidad,
  ejecutarReglasEntidad,
  type CategoriaEntidad,
  type EntidadDetectada,
} from "./entidad.ts";
import {
  EXTENSIONES_CODIGO,
  EXTENSIONES_CSS,
  estaDentro,
  leerArchivo,
  listarArchivos,
  rutaRelativa,
} from "./utilidades.ts";

/** Categorías del contrato que implican capas de datos (no solo vista). */
const CATEGORIAS_CON_DATOS: CategoriaEntidad[] = [
  "servicio",
  "tipadosTs",
  "reducers",
  "hooks",
  "hookNegocios",
];

/** Raíces de ruta que `ESTRUCTURA.md` puede documentar. */
const RAICES_DOCUMENTADAS = [
  "src/",
  "public/",
  "server/",
  "specs/",
  "test/",
  "index.html",
  "vercel.json",
  "package.json",
  "vite.config.ts",
];

/** Archivos de la raíz que `ESTRUCTURA.md` puede documentar. */
const ARCHIVOS_DOCUMENTADOS = new Set([
  "index.html",
  "vercel.json",
  "package.json",
  "vite.config.ts",
]);

/** Ámbito al que pertenece una ruta documentada. */
export type AmbitoRuta = "cliente" | "servidor" | "specs";

/** Ruta extraída de los bloques de `ESTRUCTURA.md`. */
export interface RutaDocumentada {
  /** Ruta normalizada, relativa a `cliente/` (o `server/...`). */
  ruta: string;
  /** Línea del archivo de documentación. */
  linea: number;
  /** Ámbito de la ruta. */
  ambito: AmbitoRuta;
  /** Ruta absoluta resuelta en disco. */
  absoluta: string;
  /** Indica si la ruta existe. */
  existe: boolean;
}

/** Contenido de `ESTRUCTURA.md` ya procesado. */
export interface DocumentacionEstructura {
  /** Texto completo del archivo, o `null` si no se pudo leer. */
  texto: string | null;
  /** Rutas documentadas detectadas. */
  rutas: RutaDocumentada[];
}

/** Entidad (módulo de página o carpeta de componentes) a revisar. */
export interface EntidadEstructura {
  /** Clave en minúsculas. */
  clave: string;
  /** Nombre visible de la carpeta. */
  etiqueta: string;
  /** Ruta absoluta de la carpeta de la entidad. */
  carpeta: string;
  /** Tipo de entidad detectada. */
  tipo: "pagina" | "componente";
  /** Archivos dentro de la carpeta de la entidad. */
  archivos: string[];
  /** Contrato detectado por `test/entidad.ts`. */
  detectada: EntidadDetectada | null;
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
 * Normaliza una ruta documentada a la forma usada por el proyecto.
 * @param token Primer token de una línea de `ESTRUCTURA.md`.
 * @returns Ruta con separadores `/` o `null` si no es una ruta válida.
 */
function normalizarRuta(token: string): string | null {
  let ruta = token.replace(/\\/g, "/").replace(/[.,;:]+$/, "");
  while (ruta.startsWith("../")) ruta = ruta.slice(3);
  if (ruta.startsWith("./")) ruta = ruta.slice(2);
  if (ruta.startsWith("cliente/")) ruta = ruta.slice("cliente/".length);
  if (ruta.startsWith("/")) ruta = ruta.slice(1);

  if (ARCHIVOS_DOCUMENTADOS.has(ruta)) return ruta;
  if (!RAICES_DOCUMENTADAS.some((raiz) => ruta.startsWith(raiz))) return null;
  return ruta;
}

/**
 * Indica si una ruta documentada corresponde al ámbito del servidor.
 * @param ruta Ruta normalizada.
 * @returns Ámbito de la ruta.
 */
function ambitoDe(ruta: string): AmbitoRuta {
  if (ruta.startsWith("server/")) return "servidor";
  if (ruta.startsWith("specs/")) return "specs";
  return "cliente";
}

/**
 * Resuelve la ruta absoluta de una ruta documentada.
 * @param ctx Contexto de ejecución.
 * @param ruta Ruta normalizada.
 * @returns Ruta absoluta en disco.
 */
function absolutaDe(ctx: Contexto, ruta: string): string {
  if (ruta.startsWith("server/")) return path.join(ctx.raiz, "..", ...ruta.split("/"));
  return path.join(ctx.raiz, ...ruta.split("/"));
}

/**
 * Lee `ESTRUCTURA.md` y extrae las rutas documentadas.
 * @param ctx Contexto de ejecución.
 * @returns Texto y rutas detectadas.
 */
export function leerRutasDocumentadas(ctx: Contexto): DocumentacionEstructura {
  const texto = leerArchivo(path.join(ctx.raiz, "ESTRUCTURA.md"));
  if (texto === null) return { texto: null, rutas: [] };

  const rutas: RutaDocumentada[] = [];
  const vistas = new Set<string>();
  const lineas = texto.split(/\r?\n/);

  for (let i = 0; i < lineas.length; i += 1) {
    const limpia = lineas[i].trim();
    if (limpia === "" || limpia.startsWith("#") || limpia.startsWith(">")) continue;
    if (limpia.startsWith("```") || limpia.startsWith("|")) continue;

    const token = limpia.split(/\s+/)[0];
    if (/[*?<>{}$`|…]/.test(token)) continue;

    const ruta = normalizarRuta(token);
    if (ruta === null) continue;
    if (vistas.has(ruta)) continue;

    vistas.add(ruta);
    const absoluta = absolutaDe(ctx, ruta);
    rutas.push({
      ruta,
      linea: i + 1,
      ambito: ambitoDe(ruta),
      absoluta,
      existe: estaRutaEnDisco(absoluta),
    });
  }

  return { texto, rutas };
}

/**
 * Indica si una ruta existe en disco (archivo o carpeta).
 * @param absoluta Ruta absoluta.
 * @returns `true` si existe.
 */
function estaRutaEnDisco(absoluta: string): boolean {
  return existsSync(absoluta);
}

/**
 * Indica si una ruta documentada pertenece a una entidad.
 * @param entidad Entidad consultada.
 * @param ruta Ruta documentada.
 * @returns `true` si la ruta pertenece a la entidad.
 */
function rutaPerteneceA(entidad: EntidadEstructura, ruta: RutaDocumentada): boolean {
  if (ruta.ambito === "cliente" && estaDentro(entidad.carpeta, ruta.absoluta)) return true;

  const clave = compactar(entidad.clave);
  const partes = ruta.ruta.split("/").slice(0, -1);
  return partes.some((parte) => {
    const compuesta = compactar(parte);
    return compuesta === clave || (clave.length >= 4 && compuesta.includes(clave));
  });
}

/**
 * Crea una entidad a partir de una carpeta real.
 * @param ctx Contexto de ejecución.
 * @param carpeta Ruta absoluta de la carpeta.
 * @returns Entidad con sus archivos y contrato detectado.
 */
export function crearEntidadDesdeCarpeta(
  ctx: Contexto,
  carpeta: string,
): EntidadEstructura {
  const etiqueta = path.basename(carpeta);
  const dentroDePagina = estaDentro(path.join(ctx.raiz, "src", "pagina"), carpeta);

  return {
    clave: etiqueta.toLowerCase(),
    etiqueta,
    carpeta,
    tipo: dentroDePagina ? "pagina" : "componente",
    archivos: listarArchivos(carpeta),
    detectada: detectarEntidad(ctx, carpeta),
  };
}

/**
 * Descubre las entidades del proyecto (módulos bajo `src/pagina`).
 * @param ctx Contexto de ejecución.
 * @returns Entidades ordenadas por nombre.
 */
export function descubrirEntidades(ctx: Contexto): EntidadEstructura[] {
  const bases = [
    path.join(ctx.raiz, "src", "pagina", "privado"),
    path.join(ctx.raiz, "src", "pagina", "publico"),
  ];
  const entidades: EntidadEstructura[] = [];
  const firmas = new Set<string>();

  for (const base of bases) {
    const entradas = leerDirectorio(base);
    if (entradas === null) continue;
    for (const entrada of entradas) {
      const entidad = crearEntidadDesdeCarpeta(ctx, path.join(base, entrada));
      const firma =
        entidad.detectada === null
          ? `carpeta:${entidad.carpeta}`
          : Object.values(entidad.detectada.archivos)
              .flat()
              .sort()
              .join("|");
      if (firmas.has(firma)) continue;
      firmas.add(firma);
      entidades.push(entidad);
    }
  }

  return entidades.sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, "es"));
}

/**
 * Lista los nombres de carpeta de un directorio.
 * @param dir Ruta absoluta.
 * @returns Nombres de subcarpetas o `null` si no se puede leer.
 */
function leerDirectorio(dir: string): string[] | null {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((entrada) => entrada.isDirectory())
      .map((entrada) => entrada.name);
  } catch {
    return null;
  }
}

/**
 * Regla: las rutas documentadas existen en disco.
 * @param ctx Contexto de ejecución.
 * @param doc Documentación procesada.
 * @param entidad Entidad a la que se limita la revisión, o `null` para todo.
 * @returns Resultado de la regla.
 */
export function reglaDocumentacionRutas(
  ctx: Contexto,
  doc: DocumentacionEstructura,
  entidad: EntidadEstructura | null,
): ResultadoRegla {
  const rec = crearRecolector();
  const alcance = entidad === null ? doc.rutas : doc.rutas.filter((ruta) => rutaPerteneceA(entidad, ruta));

  if (doc.texto === null) {
    rec.agregar({
      severidad: "error",
      archivo: "ESTRUCTURA.md",
      mensaje: "no existe el registro de estructura del proyecto",
    });
    return rec.resultado(
      entidad ? "estructura-rutas-entidad" : "estructura-rutas",
      entidad ? `Entidad "${entidad.etiqueta}" · rutas documentadas` : "ESTRUCTURA.md · rutas documentadas",
      "AGENTS.md · Registro de estructura",
      0,
    );
  }

  const errores: RutaDocumentada[] = [];
  const avisos: RutaDocumentada[] = [];
  for (const ruta of alcance) {
    if (ruta.existe) continue;
    if (ruta.ambito === "cliente") errores.push(ruta);
    else avisos.push(ruta);
  }

  // Primero los errores: el recolector guarda un máximo de hallazgos y no
  // conviene que los avisos de specs/server desplacen a los errores reales.
  for (const ruta of [...errores, ...avisos]) {
    rec.agregar({
      severidad: ruta.ambito === "cliente" ? "error" : "advertencia",
      archivo: "ESTRUCTURA.md",
      linea: ruta.linea,
      mensaje: `ruta documentada inexistente (${ruta.ambito}): ${ruta.ruta}`,
    });
  }

  return rec.resultado(
    entidad ? "estructura-rutas-entidad" : "estructura-rutas",
    entidad ? `Entidad "${entidad.etiqueta}" · rutas documentadas` : "ESTRUCTURA.md · rutas documentadas",
    "AGENTS.md · Registro de estructura",
    alcance.length,
  );
}

/**
 * Regla: todos los archivos de código y CSS figuran en `ESTRUCTURA.md`.
 * @param ctx Contexto de ejecución.
 * @param doc Documentación procesada.
 * @param entidad Entidad a la que se limita la revisión, o `null` para todo `src/`.
 * @returns Resultado de la regla.
 */
export function reglaSrcDocumentado(
  ctx: Contexto,
  doc: DocumentacionEstructura,
  entidad: EntidadEstructura | null,
): ResultadoRegla {
  const rec = crearRecolector();
  const archivos = entidad
    ? entidad.archivos.filter((archivo) => esCodigoOCss(archivo))
    : listarArchivos(path.join(ctx.raiz, "src"), [...EXTENSIONES_CODIGO, ...EXTENSIONES_CSS]);
  const documentadas = new Set(doc.rutas.map((ruta) => ruta.ruta));
  const texto = doc.texto ?? "";

  for (const archivo of archivos) {
    const relativo = rutaRelativa(ctx.raiz, archivo);
    if (documentadas.has(relativo) || texto.includes(relativo)) continue;
    rec.agregar({
      severidad: "advertencia",
      archivo: relativo,
      mensaje: "el archivo no figura en ESTRUCTURA.md",
    });
  }

  return rec.resultado(
    entidad ? "estructura-documentado-entidad" : "estructura-documentado",
    entidad ? `Entidad "${entidad.etiqueta}" · archivos documentados` : "ESTRUCTURA.md · archivos de src documentados",
    "AGENTS.md · Registro de estructura",
    archivos.length,
  );
}

/**
 * Indica si un archivo es código o hoja de estilos revisable.
 * @param archivo Ruta absoluta.
 * @returns `true` para `.ts`, `.tsx` y `.css`.
 */
function esCodigoOCss(archivo: string): boolean {
  return [...EXTENSIONES_CODIGO, ...EXTENSIONES_CSS].some((ext) => archivo.endsWith(ext));
}

/**
 * Regla: los archivos respetan las extensiones y ubicaciones del proyecto.
 * @param ctx Contexto de ejecución.
 * @param entidad Entidad a la que se limita la revisión, o `null` para páginas y componentes.
 * @returns Resultado de la regla.
 */
export function reglaConvenciones(
  ctx: Contexto,
  entidad: EntidadEstructura | null,
): ResultadoRegla {
  const rec = crearRecolector();
  const archivos = entidad
    ? entidad.archivos
    : [
        ...listarArchivos(path.join(ctx.raiz, "src", "pagina")),
        ...listarArchivos(path.join(ctx.raiz, "src", "componentes")),
      ];

  for (const archivo of archivos) {
    const destino = rutaRelativa(ctx.raiz, archivo).replace(/\\/g, "/");

    if (/\.(js|jsx|mjs|cjs)$/i.test(destino)) {
      rec.agregar({
        severidad: "error",
        archivo: destino,
        mensaje: "archivo JavaScript; el proyecto usa .ts/.tsx por el tipado",
      });
      continue;
    }

    const enPaginaOComponente =
      destino.startsWith("src/pagina/") || destino.startsWith("src/componentes/");
    if (!enPaginaOComponente) continue;

    if (/\.fetch\.ts$/i.test(destino) || /(?:^|\/)servicio\.ts$/i.test(destino)) {
      rec.agregar({
        severidad: "error",
        archivo: destino,
        mensaje: "el fetch debe vivir en src/servicio/, no junto a la vista o el componente",
      });
    }

    if (/\.reducer\.ts$/i.test(destino) || /reducers?\.ts$/i.test(destino)) {
      rec.agregar({
        severidad: "error",
        archivo: destino,
        mensaje: "el reducer debe vivir en src/reducers/, no junto a la vista o el componente",
      });
    }
  }

  if (entidad && entidad.tipo === "pagina") {
    const componentes = entidad.archivos.filter((archivo) => archivo.endsWith(".tsx"));
    if (componentes.length === 0) {
      rec.agregar({
        severidad: "error",
        archivo: rutaRelativa(ctx.raiz, entidad.carpeta),
        mensaje: "la carpeta de la página no contiene ningún componente .tsx",
      });
    }
  }

  return rec.resultado(
    entidad ? "estructura-convenciones-entidad" : "estructura-convenciones",
    entidad ? `Entidad "${entidad.etiqueta}" · convenciones` : "Convenciones de carpetas y extensiones",
    "AGENTS.md · Forma de trabajar",
    archivos.length,
  );
}

/**
 * Regla: el contrato de la entidad (archivos, flujo, estado y componentes).
 * Delega en `test/entidad.ts` y baja todos los hallazgos a aviso: el
 * verificador de reglas (`test/verificar-reglas.ts`) es quien los bloquea.
 * @param ctx Contexto de ejecución.
 * @param entidad Entidad revisada.
 * @returns Resultado de la regla.
 */
export function reglaContrato(
  ctx: Contexto,
  entidad: EntidadEstructura,
): ResultadoRegla {
  const titulo = `Entidad "${entidad.etiqueta}" · contrato de entidad`;
  const referencia = "Contrato de entidad · Flujo de datos";
  const detectada = entidad.detectada;

  if (detectada === null) {
    const rec = crearRecolector();
    return rec.resultado(
      "estructura-contrato",
      titulo,
      referencia,
      0,
      "no se detectó una entidad con archivos relacionados suficientes",
    );
  }

  const conDatos = CATEGORIAS_CON_DATOS.some(
    (categoria) => detectada.archivos[categoria].length > 0,
  );
  const rec = crearRecolector();

  if (!conDatos) {
    return rec.resultado(
      "estructura-contrato",
      titulo,
      referencia,
      detectada.archivos.pagina.length,
      "vista estática: no tiene capas de datos (servicio, hooks, reducers ni tipados)",
    );
  }

  let revisados = 0;
  for (const resultado of ejecutarReglasEntidad(ctx, detectada)) {
    revisados += resultado.revisados;
    for (const hallazgo of resultado.hallazgos) {
      rec.agregar({ ...hallazgo, severidad: "advertencia" });
    }
  }

  return rec.resultado("estructura-contrato", titulo, referencia, revisados);
}

/**
 * Ejecuta las reglas de estructura del alcance indicado.
 * @param ctx Contexto de ejecución.
 * @param doc Documentación procesada de `ESTRUCTURA.md`.
 * @param entidad Entidad concreta, o `null` para revisar todo el proyecto.
 * @returns Resultados de las reglas.
 */
export function ejecutarReglasEstructura(
  ctx: Contexto,
  doc: DocumentacionEstructura,
  entidad: EntidadEstructura | null,
): ResultadoRegla[] {
  if (entidad !== null) {
    return [
      { ...reglaDocumentacionRutas(ctx, doc, entidad), grupo: `Entidad "${entidad.etiqueta}"` },
      { ...reglaSrcDocumentado(ctx, doc, entidad), grupo: `Entidad "${entidad.etiqueta}"` },
      { ...reglaConvenciones(ctx, entidad), grupo: `Entidad "${entidad.etiqueta}"` },
      { ...reglaContrato(ctx, entidad), grupo: `Entidad "${entidad.etiqueta}"` },
    ];
  }

  const resultados: ResultadoRegla[] = [
    { ...reglaDocumentacionRutas(ctx, doc, null), grupo: "Estructura documentada" },
    { ...reglaSrcDocumentado(ctx, doc, null), grupo: "Estructura documentada" },
    { ...reglaConvenciones(ctx, null), grupo: "Estructura documentada" },
  ];

  for (const entidadDescubierta of descubrirEntidades(ctx)) {
    const resultado = reglaContrato(ctx, entidadDescubierta);
    if (resultado.omitida) continue;
    resultados.push({ ...resultado, grupo: `Entidad "${entidadDescubierta.etiqueta}"` });
  }

  return resultados;
}
