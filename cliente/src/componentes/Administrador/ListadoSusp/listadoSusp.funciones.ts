/** Devuelve la clase visual correspondiente al estado de una suscripción. */
export const claseEstadoSuscripcion = (estado: string): string => {
  const normalizado = estado.toLowerCase();
  if (normalizado === "activa" || normalizado === "activo") {
    return "suscripcion_estado--activa";
  }
  if (normalizado === "vencida" || normalizado === "vencido") {
    return "suscripcion_estado--vencida";
  }
  return "suscripcion_estado--otro";
};