const ETIQUETAS_CONTACTO: Record<string, string> = {
  whatsapp: "WhatsApp",
  facebook: "Facebook",
  instagram: "Instagram",
};

/** Devuelve la etiqueta visible del tipo de contacto. */
export const etiquetaContactoEmpresa = (tipoContacto: string): string =>
  ETIQUETAS_CONTACTO[tipoContacto] ?? tipoContacto;

/** Presenta la fecha de publicación en el formato que ya entrega la API. */
export const fechaAnuncioEmpresaTexto = (fecha: string | Date): string =>
  typeof fecha === "string" ? fecha.slice(0, 10) : fecha.toLocaleDateString("es-AR");