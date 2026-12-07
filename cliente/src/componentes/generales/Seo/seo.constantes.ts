/**
 * Constantes de la capa SEO (spec 058).
 *
 * El host canónico se toma de `VITE_SITE_URL` para poder cambiarlo entre
 * previews y producción sin tocar el resto del código. Si no está definido,
 * se usa el dominio oficial.
 */

const SITIO_POR_DEFECTO = "https://elphis.lat";

/** Quita espacios y barras finales para no duplicar separadores. */
const normalizarSitio = (valor: string | undefined): string => {
  const limpio = (valor ?? "").trim().replace(/\/+$/, "");
  return limpio || SITIO_POR_DEFECTO;
};

/** URL base del sitio, siempre sin barra final. */
export const SITE_URL = normalizarSitio(import.meta.env.VITE_SITE_URL);

/** Nombre público de la marca. */
export const MARCA = "ELPHIS";

/** Imagen social absoluta (1200×630). */
export const OG_IMAGE = `${SITE_URL}/og-image.png`;

/** Texto alternativo de la imagen social. */
export const OG_IMAGE_ALT =
  "ELPHIS, software de gestión para academias de baile y gimnasios";

/** Dimensiones de la imagen social. */
export const OG_IMAGE_ANCHO = 1200;
export const OG_IMAGE_ALTO = 630;

/** Perfiles sociales verificados de la marca. */
export const PERFILES_SOCIALES = [
  "https://www.instagram.com/siontech.software",
];

/** Teléfono de contacto en formato internacional. */
export const TELEFONO_CONTACTO = "+54-387-545-0396";

/** Convierte una ruta interna en URL absoluta canónica. */
export const urlCanonica = (ruta: string): string =>
  `${SITE_URL}${ruta === "/" ? "/" : ruta}`;

/**
 * Normaliza la ruta activa: quita query, hash y barras finales.
 * La home conserva su `/` final.
 */
export const normalizarRuta = (pathname: string): string => {
  const sinExtras = pathname.split("?")[0].split("#")[0];
  if (!sinExtras || sinExtras === "/") return "/";
  const sinBarras = sinExtras.replace(/\/+$/, "");
  return sinBarras || "/";
};
