export type EstadoPortadaEscuela = "cargando" | "cargada" | "error";

export type AccionPortadaEscuela =
  | { type: "CARGA_OK" }
  | { type: "CARGA_ERROR" };

/**
 * Actualiza el estado de carga de una portada de escuela.
 *
 * @param _estado - Estado actual de la imagen.
 * @param accion - Resultado de la carga de la imagen.
 * @returns El nuevo estado de carga.
 */
export const portadaEscuelaReducer = (
  _estado: EstadoPortadaEscuela,
  accion: AccionPortadaEscuela,
): EstadoPortadaEscuela => {
  switch (accion.type) {
    case "CARGA_OK":
      return "cargada";
    case "CARGA_ERROR":
      return "error";
    default:
      return _estado;
  }
};