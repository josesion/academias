import { useEffect } from "react";

import {
  MARCA,
  OG_IMAGE,
  OG_IMAGE_ALTO,
  OG_IMAGE_ALT,
  OG_IMAGE_ANCHO,
  urlCanonica,
} from "./seo.constantes";
import type { SeoRuta } from "./seo.rutas";

type AtributoMeta = "name" | "property";

/** Crea o actualiza una etiqueta `meta`, sin dejar duplicados. */
const upsertMeta = (
  atributo: AtributoMeta,
  clave: string,
  contenido: string,
): void => {
  const existentes = document.head.querySelectorAll<HTMLMetaElement>(
    `meta[${atributo}="${clave}"]`,
  );
  const etiqueta = existentes[0] ?? document.createElement("meta");

  if (existentes.length === 0) {
    etiqueta.setAttribute(atributo, clave);
    document.head.appendChild(etiqueta);
  }

  etiqueta.setAttribute("content", contenido);
  existentes.forEach((extra, indice) => {
    if (indice > 0) extra.remove();
  });
};

/** Crea o actualiza el canonical; con `null` lo elimina. */
const upsertCanonical = (href: string | null): void => {
  const enlaces = document.head.querySelectorAll<HTMLLinkElement>(
    'link[rel="canonical"]',
  );

  if (!href) {
    enlaces.forEach((enlace) => enlace.remove());
    return;
  }

  const enlace = enlaces[0] ?? document.createElement("link");
  if (enlaces.length === 0) {
    enlace.setAttribute("rel", "canonical");
    document.head.appendChild(enlace);
  }

  enlace.setAttribute("href", href);
  enlaces.forEach((extra, indice) => {
    if (indice > 0) extra.remove();
  });
};

/** Inserta o reemplaza un bloque JSON-LD identificado por `id`. */
export const upsertJsonLd = (id: string, datos: unknown): void => {
  let script = document.getElementById(id) as HTMLScriptElement | null;

  if (!script) {
    script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = id;
    document.head.appendChild(script);
  }

  script.textContent = JSON.stringify(datos).replace(/</g, "\\u003c");
};

/** Elimina un bloque JSON-LD identificado por `id`. */
export const quitarJsonLd = (id: string): void => {
  document.getElementById(id)?.remove();
};

/**
 * Aplica los metadatos de la vista activa al `<head>`.
 *
 * Actualiza en sitio las etiquetas que ya existen en `index.html` y crea las
 * que falten. Así se conserva el fallback estático de la home para los bots
 * sociales y nunca quedan dos `description`, `robots` o `canonical`.
 */
export const useSeoPagina = (seo: SeoRuta): void => {
  useEffect(() => {
    document.title = seo.titulo;

    upsertMeta("name", "description", seo.descripcion);
    upsertMeta(
      "name",
      "robots",
      seo.indexable
        ? "index, follow, max-image-preview:large"
        : "noindex, nofollow",
    );

    upsertMeta("property", "og:type", "website");
    upsertMeta("property", "og:site_name", MARCA);
    upsertMeta("property", "og:locale", "es_AR");
    upsertMeta("property", "og:title", seo.titulo);
    upsertMeta("property", "og:description", seo.descripcion);
    upsertMeta("property", "og:url", seo.canonical ?? urlCanonica("/"));
    upsertMeta("property", "og:image", OG_IMAGE);
    upsertMeta("property", "og:image:width", String(OG_IMAGE_ANCHO));
    upsertMeta("property", "og:image:height", String(OG_IMAGE_ALTO));
    upsertMeta("property", "og:image:alt", OG_IMAGE_ALT);

    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", seo.titulo);
    upsertMeta("name", "twitter:description", seo.descripcion);
    upsertMeta("name", "twitter:image", OG_IMAGE);
    upsertMeta("name", "twitter:image:alt", OG_IMAGE_ALT);

    upsertCanonical(seo.canonical ?? null);
  }, [seo]);
};
