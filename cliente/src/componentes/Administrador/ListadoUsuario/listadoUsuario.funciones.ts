/** Devuelve la clase visual correspondiente al estado de una cuenta. */
export const claseEstadoUsuario = (estado: string): string => {
  const normalizado = estado.toLowerCase();
  if (["activo", "activa", "activos", "activas"].includes(normalizado)) {
    return "usuario_estado--activo";
  }
  if (["inactivo", "inactiva", "inactivos", "inactivas"].includes(normalizado)) {
    return "usuario_estado--inactivo";
  }
  return "usuario_estado--otro";
};

/** Presenta la fecha de alta conservando el texto que ya envía la API. */
export const fechaAltaTexto = (fecha: string | Date): string =>
  typeof fecha === "string" ? fecha : fecha.toLocaleDateString("es-AR");