import path from "node:path";
import {
  EXTENSIONES_CODIGO,
  EXTENSIONES_CSS,
  coincideGlob,
  estaDentro,
  extraerTokensCss,
  leerArchivo,
  lineaDe,
  listarArchivos,
  quitarComentariosCss,
  rutaRelativa,
  tieneJSDoc,
  type Git,
} from "./utilidades.ts";

/** Severidad de un hallazgo. */
export type Severidad = "error" | "advertencia";

/** Incumplimiento concreto de una regla. */
export interface Hallazgo {
  severidad: Severidad;
  archivo: string;
  linea?: number;
  mensaje: string;
}

/** Resultado de una regla del `AGENTS.md`. */
export interface ResultadoRegla {
  id: string;
  titulo: string;
  referencia: string;
  revisados: number;
  hallazgos: Hallazgo[];
  total: number;
  errores: number;
  advertencias: number;
  omitida?: string;
  grupo?: string;
}

/** Datos compartidos por todas las reglas. */
export interface Contexto {
  raiz: string;
  objetivo: string | null;
  archivosObjetivo: string[];
  git: Git;
  hoy: string;
  incluirGlobales: boolean;
}

/** Máximo de hallazgos que se conservan por regla (el total se informa aparte). */
const MAX_HALLAZGOS = 25;

/** Reglas del documento que no se pueden comprobar leyendo archivos. */
export const NO_VERIFICABLES = [
  "Idioma castellano: no se puede validar automáticamente.",
  '"Haz solo lo que se te pide": requiere comparar el diff con el pedido.',
  '"No reescribas lo que ya funciona": solo se avisa por tamaño del diff.',
  "Autorización previa para crear archivos: es un acuerdo de proceso, no de código.",
  "Base de datos y server/: fuera del alcance elegido (solo cliente).",
];

/** Reglas que solo tienen sentido sobre todo el proyecto. */
const REGLAS_GLOBALES: Array<Pick<ResultadoRegla, "id" | "titulo" | "referencia">> = [
  {
    id: "api-error",
    titulo: "Contrato de la propiedad error",
    referencia: "AGENTS.md · Regla de prioridad máxima",
  },
  {
    id: "git-ignorados",
    titulo: "Archivos internos ignorados por git",
    referencia: "AGENTS.md · Control de Versiones",
  },
  {
    id: "dependencias",
    titulo: "Dependencias autorizadas",
    referencia: "AGENTS.md · Límites",
  },
  {
    id: "documentacion",
    titulo: "Memoria y estructura actualizadas",
    referencia: "AGENTS.md · Memoria y Registro de estructura",
  },
  {
    id: "datos-sensibles",
    titulo: "Sin datos sensibles en la memoria",
    referencia: "AGENTS.md · Memoria",
  },
];

/**
 * Crea un acumulador de hallazgos con tope de memoria.
 * @returns Objeto para agregar hallazgos y construir el resultado final.
 */
export function crearRecolector() {
  const hallazgos: Hallazgo[] = [];
  let total = 0;
  let errores = 0;
  let advertencias = 0;

  return {
    agregar(hallazgo: Hallazgo): void {
      total += 1;
      if (hallazgo.severidad === "error") errores += 1;
      else advertencias += 1;
      if (hallazgos.length < MAX_HALLAZGOS) hallazgos.push(hallazgo);
    },
    resultado(
      id: string,
      titulo: string,
      referencia: string,
      revisados: number,
      omitida?: string,
    ): ResultadoRegla {
      return {
        id,
        titulo,
        referencia,
        revisados,
        hallazgos,
        total,
        errores,
        advertencias,
        omitida,
      };
    },
  };
}

/**
 * Indica si una ruta pertenece a `src/`.
 * @param ctx Contexto de ejecución.
 * @param archivo Ruta absoluta.
 * @returns `true` si está dentro de `src/`.
 */
function enSrc(ctx: Contexto, archivo: string): boolean {
  return estaDentro(path.join(ctx.raiz, "src"), archivo);
}

/**
 * Indica si un archivo es código TypeScript de la aplicación.
 * @param archivo Ruta absoluta.
 * @returns `true` para `.ts`/`.tsx` que no sean declaraciones.
 */
function esCodigo(archivo: string): boolean {
  return (
    EXTENSIONES_CODIGO.some((ext) => archivo.endsWith(ext)) && !archivo.endsWith(".d.ts")
  );
}

/**
 * Indica si un archivo es una hoja de estilos.
 * @param archivo Ruta absoluta.
 * @returns `true` para `.css`.
 */
function esCss(archivo: string): boolean {
  return EXTENSIONES_CSS.some((ext) => archivo.endsWith(ext));
}

/**
 * Devuelve los archivos de código a revisar según el alcance.
 * @param ctx Contexto de ejecución.
 * @returns Rutas absolutas.
 */
function archivosCodigo(ctx: Contexto): string[] {
  const base = ctx.objetivo ? ctx.archivosObjetivo : listarArchivos(path.join(ctx.raiz, "src"));
  return base.filter(esCodigo);
}

/**
 * Regla: los archivos del proyecto son `.ts`/`.tsx` por defecto.
 * @param ctx Contexto de ejecución.
 * @returns Resultado de la regla.
 */
function reglaArchivosTs(ctx: Contexto): ResultadoRegla {
  const archivos = ctx.objetivo
    ? ctx.archivosObjetivo
    : listarArchivos(path.join(ctx.raiz, "src"));
  const rec = crearRecolector();

  for (const archivo of archivos) {
    if (/\.(js|jsx|mjs|cjs)$/i.test(archivo)) {
      rec.agregar({
        severidad: "error",
        archivo: rutaRelativa(ctx.raiz, archivo),
        mensaje: "archivo JavaScript; el proyecto usa .ts/.tsx por el tipado",
      });
    }
  }

  return rec.resultado(
    "archivos-ts",
    "Archivos .ts/.tsx",
    "AGENTS.md · Forma de trabajar",
    archivos.length,
  );
}

/**
 * Regla: las funciones exportadas deben tener JSDoc.
 * @param ctx Contexto de ejecución.
 * @returns Resultado de la regla.
 */
function reglaJsdoc(ctx: Contexto): ResultadoRegla {
  const rec = crearRecolector();
  const archivos = archivosCodigo(ctx);
  let revisadas = 0;

  for (const archivo of archivos) {
    const texto = leerArchivo(archivo);
    if (texto === null) continue;

    const lineas = texto.split(/\r?\n/);
    for (let i = 0; i < lineas.length; i += 1) {
      const linea = lineas[i];
      const funcion = /^\s*export\s+(?:default\s+)?(?:async\s+)?function\s+([A-Za-z0-9_$]+)/.exec(
        linea,
      );
      const constante = /^\s*export\s+const\s+([A-Za-z0-9_$]+)/.exec(linea);
      if (!funcion && !constante) continue;

      if (!funcion && constante) {
        const bloque = lineas.slice(i, i + 6).join("\n");
        if (!/=>|\bfunction\b/.test(bloque)) continue;
        if (/\b(useCallback|useMemo|useReducer|useRef|useState|createContext|forwardRef|memo|z)\s*[.(]/.test(bloque)) {
          continue;
        }
      }

      revisadas += 1;
      if (tieneJSDoc(lineas, i)) continue;

      const nombre = (funcion?.[1] ?? constante?.[1]) as string;
      rec.agregar({
        severidad: "advertencia",
        archivo: rutaRelativa(ctx.raiz, archivo),
        linea: i + 1,
        mensaje: `la función exportada "${nombre}" no tiene JSDoc`,
      });
    }
  }

  return rec.resultado(
    "jsdoc-funciones",
    "JSDoc en funciones exportadas",
    "AGENTS.md · Forma de trabajar",
    revisadas,
  );
}

/**
 * Regla: los componentes nuevos se crean en `src/componentes/generales/`.
 * @param ctx Contexto de ejecución.
 * @returns Resultado de la regla.
 */
function reglaComponentesGenerales(ctx: Contexto): ResultadoRegla {
  const rec = crearRecolector();
  if (!ctx.git.disponible) {
    return rec.resultado(
      "componentes-generales",
      "Componentes nuevos en generales",
      "AGENTS.md · Estilado de los componentes",
      0,
      "git no disponible",
    );
  }

  const nuevos = ctx.git.nuevos(ctx.objetivo).filter((archivo) => archivo.endsWith(".tsx"));
  const permitidos = [
    /^src\/componentes\/generales\//,
    /^src\/pagina\//,
    /^src\/App\.tsx$/,
    /^src\/main\.tsx$/,
  ];

  for (const archivo of nuevos) {
    const relativo = rutaRelativa(ctx.raiz, archivo);
    if (permitidos.some((patron) => patron.test(relativo))) continue;

    const texto = leerArchivo(archivo);
    if (texto === null) continue;
    const pareceComponente =
      /export\s+(?:default\s+)?(?:function\s+)?[A-Z][A-Za-z0-9_$]*/.test(texto) ||
      /export\s+default\s+[A-Z]/.test(texto);
    if (!pareceComponente) continue;

    rec.agregar({
      severidad: "advertencia",
      archivo: relativo,
      mensaje:
        "componente nuevo fuera de src/componentes/generales/; confirmar si es reutilizable o propio del módulo",
    });
  }

  return rec.resultado(
    "componentes-generales",
    "Componentes nuevos en generales",
    "AGENTS.md · Estilado de los componentes",
    nuevos.length,
  );
}

/**
 * Regla: el CSS nuevo o modificado usa los tokens de `src/app.css`.
 * @param ctx Contexto de ejecución.
 * @returns Resultado de la regla.
 */
function reglaTokensCss(ctx: Contexto): ResultadoRegla {
  const rec = crearRecolector();
  const appCss = path.join(ctx.raiz, "src", "app.css");
  const tokens = extraerTokensCss(leerArchivo(appCss) ?? "");

  let candidatos: string[];
  if (ctx.objetivo) {
    candidatos = ctx.archivosObjetivo.filter(esCss);
  } else if (ctx.git.disponible) {
    candidatos = [...ctx.git.nuevos(null), ...ctx.git.modificados(null)].filter(esCss);
  } else {
    return rec.resultado(
      "css-tokens",
      "CSS con tokens de app.css",
      "AGENTS.md · Estilado de los componentes",
      0,
      "git no disponible",
    );
  }

  const archivos = [...new Set(candidatos)].filter(
    (archivo) => path.basename(archivo) !== "app.css",
  );

  if (archivos.length === 0) {
    return rec.resultado(
      "css-tokens",
      "CSS con tokens de app.css",
      "AGENTS.md · Estilado de los componentes",
      0,
      "sin hojas de estilo nuevas o modificadas",
    );
  }

  for (const archivo of archivos) {
    const texto = leerArchivo(archivo);
    if (texto === null) continue;
    const lineas = quitarComentariosCss(texto).split(/\r?\n/);

    for (let i = 0; i < lineas.length; i += 1) {
      const coincidencias = lineas[i].match(/#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(/g);
      if (!coincidencias) continue;

      for (const literal of coincidencias) {
        const valor = literal.toLowerCase();
        const sugerencia = [...tokens.entries()].find(
          ([, definicion]) => definicion.toLowerCase() === valor,
        )?.[0];
        rec.agregar({
          severidad: "advertencia",
          archivo: rutaRelativa(ctx.raiz, archivo),
          linea: i + 1,
          mensaje: `color literal "${literal}"; usar una variable de app.css${
            sugerencia ? ` (var(--${sugerencia}))` : ""
          }`,
        });
      }
    }
  }

  return rec.resultado(
    "css-tokens",
    "CSS con tokens de app.css",
    "AGENTS.md · Estilado de los componentes",
    archivos.length,
  );
}

/**
 * Regla: el contrato de la propiedad `error` de la API no se modifica.
 * @param ctx Contexto de ejecución.
 * @returns Resultado de la regla.
 */
function reglaContratoError(ctx: Contexto): ResultadoRegla {
  const rec = crearRecolector();
  const hook = path.join(ctx.raiz, "src", "hooks", "useAbmGenerico.ts");
  const textoHook = leerArchivo(hook);

  if (textoHook === null) {
    rec.agregar({
      severidad: "error",
      archivo: "src/hooks/useAbmGenerico.ts",
      mensaje: "no se encontró el hook base que evalúa la propiedad error",
    });
  } else {
    const condicion = /if\s*\(\s*![\w.$]+\.error\s*&&\s*[\w.$]+\.data\s*&&\s*[\w.$]+\.paginacion\s*\)/;
    if (!condicion.test(textoHook)) {
      rec.agregar({
        severidad: "error",
        archivo: "src/hooks/useAbmGenerico.ts",
        mensaje:
          "no se encontró la condición canónica: if (!listado.error && listado.data && listado.paginacion)",
      });
    }

    if (!/setDataListado\s*\(\s*\[\s*\]\s*\)/.test(textoHook)) {
      rec.agregar({
        severidad: "error",
        archivo: "src/hooks/useAbmGenerico.ts",
        mensaje: "no se limpia el listado con setDataListado([]) en la rama de error",
      });
    }
  }

  const hooks = [
    ...listarArchivos(path.join(ctx.raiz, "src", "hooks"), EXTENSIONES_CODIGO),
    ...listarArchivos(path.join(ctx.raiz, "src", "hookNegocios"), EXTENSIONES_CODIGO),
  ];

  for (const archivo of hooks) {
    const texto = leerArchivo(archivo);
    if (texto === null) continue;

    const indice = texto.indexOf("NO_ACTIVE_");
    if (indice === -1) continue;

    const ventana = texto.slice(indice, indice + 500);
    if (!/\[\s*\]/.test(ventana)) {
      rec.agregar({
        severidad: "advertencia",
        archivo: rutaRelativa(ctx.raiz, archivo),
        linea: lineaDe(texto, indice),
        mensaje:
          "trata códigos NO_ACTIVE_* pero no asigna una lista vacía cerca; revisar que se muestre \"No se encontraron registros\"",
      });
    }
  }

  return rec.resultado(
    "api-error",
    "Contrato de la propiedad error",
    "AGENTS.md · Regla de prioridad máxima",
    hooks.length + 1,
  );
}

/**
 * Regla: los archivos internos de agentes y la configuración MCP están ignorados.
 * @param ctx Contexto de ejecución.
 * @returns Resultado de la regla.
 */
function reglaGitIgnorados(ctx: Contexto): ResultadoRegla {
  const rec = crearRecolector();
  const requeridos = ["AGENTS.md", "MEMORY.md", "ESTRUCTURA.md", "opencode.json"];
  const gitignore = leerArchivo(path.join(ctx.raiz, ".gitignore")) ?? "";
  const patrones = gitignore
    .split(/\r?\n/)
    .map((linea) => linea.trim())
    .filter((linea) => linea !== "" && !linea.startsWith("#"));

  for (const requerido of requeridos) {
    const ignorado = patrones.some((patron) =>
      coincideGlob(patron.replace(/^\//, ""), requerido),
    );

    if (!ignorado) {
      rec.agregar({
        severidad: "error",
        archivo: ".gitignore",
        mensaje: `no incluye "${requerido}"`,
      });
      continue;
    }

    if (ctx.git.disponible && ctx.git.estaVersionado(path.join(ctx.raiz, requerido))) {
      rec.agregar({
        severidad: "error",
        archivo: ".gitignore",
        mensaje: `"${requerido}" está ignorado pero sigue versionado en git`,
      });
    }
  }

  const mdRaiz = listarArchivos(ctx.raiz).filter(
    (archivo) => path.dirname(archivo) === ctx.raiz && archivo.endsWith(".md"),
  );
  const oficiales = new Set([
    ...requeridos,
    "README.md",
    "CHANGELOG.md",
    "LICENSE.md",
    "CONTRIBUTING.md",
  ]);

  for (const archivo of mdRaiz) {
    const nombre = path.basename(archivo);
    if (oficiales.has(nombre)) continue;
    const ignorado = patrones.some((patron) => coincideGlob(patron, nombre));
    if (ignorado) continue;

    rec.agregar({
      severidad: "advertencia",
      archivo: nombre,
      mensaje: "documento en la raíz sin regla en .gitignore; confirmar si es interno",
    });
  }

  return rec.resultado(
    "git-ignorados",
    "Archivos internos ignorados por git",
    "AGENTS.md · Control de Versiones",
    requeridos.length,
  );
}

/**
 * Regla: las dependencias nuevas deben estar autorizadas.
 * @param ctx Contexto de ejecución.
 * @returns Resultado de la regla.
 */
function reglaDependencias(ctx: Contexto): ResultadoRegla {
  const rec = crearRecolector();
  if (!ctx.git.disponible) {
    return rec.resultado(
      "dependencias",
      "Dependencias autorizadas",
      "AGENTS.md · Límites",
      0,
      "git no disponible",
    );
  }

  const rutaPackage = path.join(ctx.raiz, "package.json");
  const actual = leerArchivo(rutaPackage);
  const relativo = ctx.git.prefijo === "" ? "package.json" : `${ctx.git.prefijo}/package.json`;
  const anterior = ctx.git.mostrar(relativo);

  if (actual === null || anterior === null) {
    return rec.resultado(
      "dependencias",
      "Dependencias autorizadas",
      "AGENTS.md · Límites",
      0,
      "sin versión de package.json en HEAD",
    );
  }

  let dependenciasActuales: Record<string, Record<string, string>>;
  let dependenciasAnteriores: Record<string, Record<string, string>>;
  try {
    dependenciasActuales = JSON.parse(actual) as Record<string, Record<string, string>>;
    dependenciasAnteriores = JSON.parse(anterior) as Record<string, Record<string, string>>;
  } catch {
    return rec.resultado(
      "dependencias",
      "Dependencias autorizadas",
      "AGENTS.md · Límites",
      0,
      "package.json ilegible",
    );
  }

  let revisadas = 0;
  for (const seccion of ["dependencies", "devDependencies"]) {
    const ahora = dependenciasActuales[seccion] ?? {};
    const antes = dependenciasAnteriores[seccion] ?? {};
    revisadas += Object.keys(ahora).length;

    for (const nombre of Object.keys(ahora)) {
      if (nombre in antes) continue;
      rec.agregar({
        severidad: "advertencia",
        archivo: "package.json",
        mensaje: `dependencia nueva "${nombre}" en ${seccion}; confirmar que fue pedida`,
      });
    }
  }

  return rec.resultado(
    "dependencias",
    "Dependencias autorizadas",
    "AGENTS.md · Límites",
    revisadas,
  );
}

/**
 * Regla: `MEMORY.md` y `ESTRUCTURA.md` se actualizan al terminar una tarea.
 * @param ctx Contexto de ejecución.
 * @returns Resultado de la regla.
 */
function reglaDocumentacion(ctx: Contexto): ResultadoRegla {
  const rec = crearRecolector();
  const memoria = path.join(ctx.raiz, "MEMORY.md");
  const estructura = path.join(ctx.raiz, "ESTRUCTURA.md");
  const textoMemoria = leerArchivo(memoria);
  const textoEstructura = leerArchivo(estructura);

  if (textoMemoria === null) {
    rec.agregar({
      severidad: "error",
      archivo: "MEMORY.md",
      mensaje: "no existe el archivo de memoria del proyecto",
    });
  } else if (ctx.git.disponible) {
    const cambios = [...ctx.git.nuevos(null), ...ctx.git.modificados(null)].filter(
      (archivo) => enSrc(ctx, archivo) && esCodigo(archivo),
    );
    if (cambios.length > 0 && !textoMemoria.includes(ctx.hoy)) {
      rec.agregar({
        severidad: "advertencia",
        archivo: "MEMORY.md",
        mensaje: `hay ${cambios.length} archivo(s) de src con cambios y no figura una entrada [${ctx.hoy}]`,
      });
    }
  }

  if (textoEstructura === null) {
    rec.agregar({
      severidad: "error",
      archivo: "ESTRUCTURA.md",
      mensaje: "no existe el registro de estructura del proyecto",
    });
  } else if (ctx.git.disponible) {
    const nuevos = ctx.git.nuevos(ctx.objetivo).filter((archivo) => enSrc(ctx, archivo));
    for (const archivo of nuevos) {
      const relativo = rutaRelativa(ctx.raiz, archivo);
      if (textoEstructura.includes(relativo)) continue;
      rec.agregar({
        severidad: "advertencia",
        archivo: "ESTRUCTURA.md",
        mensaje: `${relativo} no figura en el registro de estructura`,
      });
    }
  }

  return rec.resultado(
    "documentacion",
    "Memoria y estructura actualizadas",
    "AGENTS.md · Memoria y Registro de estructura",
    2,
  );
}

/**
 * Regla: no se guardan credenciales ni datos sensibles en la memoria.
 * @param ctx Contexto de ejecución.
 * @returns Resultado de la regla.
 */
function reglaDatosSensibles(ctx: Contexto): ResultadoRegla {
  const rec = crearRecolector();
  const archivo = path.join(ctx.raiz, "MEMORY.md");
  const texto = leerArchivo(archivo);

  if (texto === null) {
    return rec.resultado(
      "datos-sensibles",
      "Sin datos sensibles en la memoria",
      "AGENTS.md · Memoria",
      0,
      "MEMORY.md no existe",
    );
  }

  const patrones = [
    {
      expresion: /\b(password|passwd|contrase[ñn]a|token|api[_-]?key|secret|clave)\s*[:=]\s*["'`]?[A-Za-z0-9._-]{8,}/gi,
      etiqueta: "posible credencial",
    },
    {
      expresion: /\b(sk-[A-Za-z0-9]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})\b/g,
      etiqueta: "clave de API",
    },
    {
      expresion: /(?:mysql|postgres(?:ql)?):\/\/[^\s:]+:[^\s@]+@/gi,
      etiqueta: "URL con credenciales",
    },
  ];

  for (const patron of patrones) {
    let coincidencia: RegExpExecArray | null;
    while ((coincidencia = patron.expresion.exec(texto)) !== null) {
      rec.agregar({
        severidad: "error",
        archivo: "MEMORY.md",
        linea: lineaDe(texto, coincidencia.index),
        mensaje: `${patron.etiqueta}: "${coincidencia[0].slice(0, 40)}"`,
      });
    }
  }

  return rec.resultado(
    "datos-sensibles",
    "Sin datos sensibles en la memoria",
    "AGENTS.md · Memoria",
    1,
  );
}

/**
 * Regla: los cambios son chicos y enfocados, no reescrituras completas.
 * @param ctx Contexto de ejecución.
 * @returns Resultado de la regla.
 */
function reglaCambiosEnfocados(ctx: Contexto): ResultadoRegla {
  const rec = crearRecolector();
  if (!ctx.git.disponible) {
    return rec.resultado(
      "cambios-enfocados",
      "Cambios chicos y enfocados",
      "AGENTS.md · Forma de trabajar",
      0,
      "git no disponible",
    );
  }

  const nuevos = new Set(ctx.git.nuevos(ctx.objetivo));
  const cambios = ctx.git.cambios(ctx.objetivo).filter(
    (cambio) => !nuevos.has(cambio.archivo) && esCodigo(cambio.archivo),
  );

  for (const cambio of cambios) {
    const texto = leerArchivo(cambio.archivo);
    if (texto === null) continue;

    const lineas = texto.split(/\r?\n/).length;
    const modificadas = cambio.agregadas + cambio.borradas;
    if (lineas <= 80 || modificadas <= lineas * 0.6) continue;

    rec.agregar({
      severidad: "advertencia",
      archivo: rutaRelativa(ctx.raiz, cambio.archivo),
      mensaje: `${modificadas} líneas tocadas sobre ${lineas} (${Math.round(
        (modificadas / lineas) * 100,
      )}%): revisar que no sea una reescritura`,
    });
  }

  return rec.resultado(
    "cambios-enfocados",
    "Cambios chicos y enfocados",
    "AGENTS.md · Forma de trabajar",
    cambios.length,
  );
}

/**
 * Ejecuta las reglas locales (las que dependen del alcance indicado).
 * @param ctx Contexto de ejecución.
 * @returns Resultados de las reglas locales.
 */
export function ejecutarReglasLocales(ctx: Contexto): ResultadoRegla[] {
  return [
    reglaArchivosTs(ctx),
    reglaJsdoc(ctx),
    reglaComponentesGenerales(ctx),
    reglaTokensCss(ctx),
    reglaCambiosEnfocados(ctx),
  ];
}

/**
 * Ejecuta las reglas globales del `AGENTS.md`.
 * @param ctx Contexto de ejecución.
 * @returns Resultados de las reglas globales.
 */
export function ejecutarReglasGlobales(ctx: Contexto): ResultadoRegla[] {
  return [
    reglaContratoError(ctx),
    reglaGitIgnorados(ctx),
    reglaDependencias(ctx),
    reglaDocumentacion(ctx),
    reglaDatosSensibles(ctx),
  ];
}

/**
 * Construye los resultados omitidos de las reglas globales.
 * @returns Resultados con el motivo de la omisión.
 */
export function reglasGlobalesOmitidas(): ResultadoRegla[] {
  return REGLAS_GLOBALES.map((regla) => ({
    ...regla,
    revisados: 0,
    hallazgos: [],
    total: 0,
    errores: 0,
    advertencias: 0,
    omitida: "se ejecuta en modo --todo o con --global",
  }));
}

/**
 * Ejecuta todas las reglas verificables del `AGENTS.md` sobre el contexto dado.
 * @param ctx Contexto de ejecución.
 * @returns Resultados en el orden en que se informan.
 */
export function ejecutarReglas(ctx: Contexto): ResultadoRegla[] {
  return [
    ...ejecutarReglasLocales(ctx),
    ...(ctx.incluirGlobales ? ejecutarReglasGlobales(ctx) : reglasGlobalesOmitidas()),
  ];
}

