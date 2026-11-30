import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import type { Dirent } from "node:fs";
import path from "node:path";

/** Carpetas que el verificador nunca recorre. */
export const CARPETAS_IGNORADAS = new Set([
  "node_modules",
  "dist",
  "dist-ssr",
  "build",
  ".git",
  "coverage",
  ".vite",
  ".playwright-mcp",
  ".opencode",
  ".agents",
  ".junie",
  "public",
]);

/** Extensiones que se consideran código del frontend. */
export const EXTENSIONES_CODIGO = [".ts", ".tsx"];

/** Extensión de hojas de estilo. */
export const EXTENSIONES_CSS = [".css"];

/**
 * Recorre un directorio y devuelve las rutas absolutas de los archivos que
 * cumplen el filtro de extensión.
 * @param dir Directorio de inicio.
 * @param extensiones Sufijos aceptados; si se omite, devuelve todos los archivos.
 * @returns Rutas absolutas ordenadas alfabéticamente.
 */
export function listarArchivos(dir: string, extensiones?: string[]): string[] {
  if (!existsSync(dir)) return [];
  const salida: string[] = [];
  const pendientes: string[] = [dir];

  while (pendientes.length > 0) {
    const actual = pendientes.pop() as string;
    let entradas: Dirent[];
    try {
      entradas = readdirSync(actual, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entrada of entradas) {
      const ruta = path.join(actual, entrada.name);
      if (entrada.isDirectory()) {
        if (!CARPETAS_IGNORADAS.has(entrada.name)) pendientes.push(ruta);
        continue;
      }
      if (!entrada.isFile()) continue;
      if (!extensiones || extensiones.some((ext) => entrada.name.endsWith(ext))) {
        salida.push(ruta);
      }
    }
  }

  return salida.sort((a, b) => a.localeCompare(b, "es"));
}

/**
 * Lee un archivo de texto sin lanzar excepciones.
 * @param archivo Ruta absoluta del archivo.
 * @returns Contenido del archivo o `null` si no se puede leer.
 */
export function leerArchivo(archivo: string): string | null {
  try {
    return readFileSync(archivo, "utf8");
  } catch {
    return null;
  }
}

/**
 * Calcula el número de línea (base 1) de una posición dentro de un texto.
 * @param texto Texto completo.
 * @param indice Posición del carácter.
 * @returns Número de línea.
 */
export function lineaDe(texto: string, indice: number): number {
  return texto.slice(0, indice).split("\n").length;
}

/**
 * Convierte una ruta absoluta en una ruta relativa con separadores `/`.
 * @param raiz Directorio base.
 * @param absoluta Ruta absoluta.
 * @returns Ruta relativa normalizada.
 */
export function rutaRelativa(raiz: string, absoluta: string): string {
  return path.relative(raiz, absoluta).split(path.sep).join("/");
}

/**
 * Indica si una ruta está dentro de otra (o es la misma).
 * @param base Ruta contenedora.
 * @param ruta Ruta a comprobar.
 * @returns `true` si `ruta` está dentro de `base`.
 */
export function estaDentro(base: string, ruta: string): boolean {
  const relativa = path.relative(base, ruta);
  return relativa === "" || (!relativa.startsWith("..") && !path.isAbsolute(relativa));
}

/**
 * Compara un nombre contra un patrón simple de `.gitignore` (`*` y `?`).
 * @param patron Patrón sin anclas.
 * @param nombre Nombre o ruta relativa a comprobar.
 * @returns `true` si coincide.
 */
export function coincideGlob(patron: string, nombre: string): boolean {
  const escapado = patron
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*")
    .replace(/\?/g, ".");
  return new RegExp(`^${escapado}$`).test(nombre);
}

/**
 * Sustituye los comentarios CSS por espacios, conservando los saltos de línea
 * para que los números de línea sigan siendo válidos.
 * @param texto Contenido de la hoja de estilos.
 * @returns Texto sin comentarios.
 */
export function quitarComentariosCss(texto: string): string {
  return texto.replace(/\/\*[\s\S]*?\*\//g, (bloque) => bloque.replace(/[^\n]/g, " "));
}

/**
 * Extrae las variables CSS declaradas en `app.css`.
 * @param texto Contenido de `app.css`.
 * @returns Mapa `nombre -> valor` (sin el prefijo `--`).
 */
export function extraerTokensCss(texto: string): Map<string, string> {
  const tokens = new Map<string, string>();
  const patron = /--([a-zA-Z0-9-]+)\s*:\s*([^;]+);/g;
  let coincidencia: RegExpExecArray | null;

  while ((coincidencia = patron.exec(texto)) !== null) {
    tokens.set(coincidencia[1], coincidencia[2].trim());
  }

  return tokens;
}

/**
 * Comprueba si la declaración de la línea indicada está precedida por un bloque
 * JSDoc (`/** ... *\/`).
 * @param lineas Líneas del archivo.
 * @param indice Índice (base 0) de la línea de la declaración.
 * @returns `true` si existe JSDoc inmediatamente arriba.
 */
export function tieneJSDoc(lineas: string[], indice: number): boolean {
  let i = indice - 1;

  while (i >= 0 && lineas[i].trim() === "") i -= 1;
  if (i < 0 || !lineas[i].trim().endsWith("*/")) return false;

  for (let j = i; j >= 0 && i - j < 120; j -= 1) {
    const linea = lineas[j].trim();
    if (linea.startsWith("/**")) return true;
    if (linea.startsWith("/*") && !linea.startsWith("/**")) return false;
    if (linea.startsWith("//")) return false;
    if (j !== i && linea.endsWith("*/")) return false;
  }

  return false;
}

/** Cambio de líneas detectado por `git diff --numstat`. */
export interface CambioGit {
  archivo: string;
  agregadas: number;
  borradas: number;
}

/** Acceso de solo lectura al estado de git del repositorio. */
export interface Git {
  /** Raíz del repositorio git, o `null` si no hay git. */
  raizGit: string | null;
  /** Prefijo del proyecto dentro del repositorio (por ejemplo `cliente`). */
  prefijo: string;
  /** Indica si git está disponible. */
  disponible: boolean;
  /** Archivos nuevos (git + sin seguimiento) dentro del objetivo. */
  nuevos(objetivo: string | null): string[];
  /** Archivos modificados dentro del objetivo. */
  modificados(objetivo: string | null): string[];
  /** Estadísticas de cambios de los archivos modificados. */
  cambios(objetivo: string | null): CambioGit[];
  /** Contenido de un archivo en `HEAD`, relativo a la raíz del repositorio. */
  mostrar(archivoRelativo: string): string | null;
  /** Indica si un archivo está versionado. */
  estaVersionado(archivo: string): boolean;
  /** Rama actual, o `null` si no se puede resolver. */
  rama(): string | null;
}

/**
 * Crea un acceso de solo lectura a git para el proyecto indicado.
 * @param raiz Raíz del proyecto (carpeta `cliente`).
 * @returns Objeto con las consultas usadas por las reglas.
 */
export function crearGit(raiz: string): Git {
  const ejecutarEn = (directorio: string, args: string[]): string | null => {
    try {
      return execFileSync("git", args, {
        cwd: directorio,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
    } catch {
      return null;
    }
  };

  const raizGit = ejecutarEn(raiz, ["rev-parse", "--show-toplevel"]);
  const cwdGit = raizGit ?? raiz;
  const ejecutarSeguro = (args: string[]): string | null => ejecutarEn(cwdGit, args);
  const disponible = raizGit !== null;
  const prefijo = raizGit ? rutaRelativa(raizGit, raiz) : "";
  const rutaGit = raizGit ? (prefijo === "" ? "." : prefijo) : ".";

  const absoluto = (rutaRelativaGit: string): string =>
    raizGit ? path.join(raizGit, ...rutaRelativaGit.split("/")) : path.resolve(raiz, rutaRelativaGit);

  const filtrar = (archivos: string[], objetivo: string | null): string[] => {
    const unicos = [...new Set(archivos)];
    if (!objetivo) return unicos;
    return unicos.filter((archivo) => estaDentro(objetivo, archivo));
  };

  return {
    raizGit,
    prefijo,
    disponible,

    nuevos(objetivo) {
      if (!disponible) return [];
      const encontrados: string[] = [];
      const agregados = ejecutarSeguro([
        "diff",
        "--name-status",
        "--diff-filter=A",
        "HEAD",
        "--",
        rutaGit,
      ]);

      if (agregados) {
        for (const linea of agregados.split(/\r?\n/)) {
          const partes = linea.split("\t");
          if (partes.length >= 2 && partes[0].startsWith("A")) {
            encontrados.push(absoluto(partes[partes.length - 1]));
          }
        }
      }

      const sinSeguimiento = ejecutarSeguro([
        "ls-files",
        "--others",
        "--exclude-standard",
        "--",
        rutaGit,
      ]);

      if (sinSeguimiento) {
        for (const linea of sinSeguimiento.split(/\r?\n/)) {
          if (linea.trim() !== "") encontrados.push(absoluto(linea.trim()));
        }
      }

      return filtrar(encontrados, objetivo);
    },

    modificados(objetivo) {
      if (!disponible) return [];
      const salida = ejecutarSeguro(["diff", "--name-only", "HEAD", "--", rutaGit]);
      if (!salida) return [];
      const archivos = salida
        .split(/\r?\n/)
        .filter((linea) => linea.trim() !== "")
        .map((linea) => absoluto(linea.trim()));
      return filtrar(archivos, objetivo);
    },

    cambios(objetivo) {
      if (!disponible) return [];
      const salida = ejecutarSeguro(["diff", "--numstat", "HEAD", "--", rutaGit]);
      if (!salida) return [];

      const cambios: CambioGit[] = [];
      for (const linea of salida.split(/\r?\n/)) {
        const partes = linea.split("\t");
        if (partes.length < 3) continue;
        const agregadas = Number.parseInt(partes[0], 10);
        const borradas = Number.parseInt(partes[1], 10);
        if (Number.isNaN(agregadas) || Number.isNaN(borradas)) continue;
        cambios.push({
          archivo: absoluto(partes[2]),
          agregadas,
          borradas,
        });
      }

      return cambios.filter((cambio) => !objetivo || estaDentro(objetivo, cambio.archivo));
    },

    mostrar(archivoRelativo) {
      if (!disponible) return null;
      try {
        return execFileSync("git", ["show", `HEAD:${archivoRelativo}`], {
          cwd: raizGit as string,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        });
      } catch {
        return null;
      }
    },

    estaVersionado(archivo) {
      if (!disponible || !raizGit) return false;
      const relativo = rutaRelativa(raizGit, archivo);
      try {
        execFileSync("git", ["ls-files", "--error-unmatch", "--", relativo], {
          cwd: raizGit,
          stdio: ["ignore", "pipe", "ignore"],
        });
        return true;
      } catch {
        return false;
      }
    },

    rama() {
      if (!disponible) return null;
      return ejecutarSeguro(["rev-parse", "--abbrev-ref", "HEAD"]);
    },
  };
}
