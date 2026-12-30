import type { FilaLogEventos } from "../../../servicio/logs.fetch";

const LARGO_DETALLE = 120;

interface DatosVisualesLog {
  claseNivel: string;
  detalle: string;
  revisado: boolean;
  http: string;
}

/** Devuelve la clase visual asociada al nivel del evento. */
const claseNivel = (nivel: string): string => {
  const normalizado = nivel.toLowerCase();
  if (normalizado === "error") return "log_evento--error";
  if (normalizado === "warn" || normalizado === "warning") return "log_evento--warn";
  return "log_evento--info";
};

/** Convierte el detalle JSON del evento en una línea recortada. */
const textoDetalle = (detalle: Record<string, unknown> | null): string => {
  if (!detalle) return "";

  const plano = JSON.stringify(detalle);
  if (!plano) return "";

  return plano.length > LARGO_DETALLE
    ? `${plano.slice(0, LARGO_DETALLE)}...`
    : plano;
};

/** Arma la línea compacta de método, ruta, respuesta y duración. */
const pintarHttp = (evento: FilaLogEventos): string => {
  const partes = [
    evento.metodo_http,
    evento.ruta,
    evento.estado_http !== null ? String(evento.estado_http) : null,
    evento.duracion_ms !== null ? `${evento.duracion_ms} ms` : null,
  ].filter(Boolean);

  return partes.length > 0 ? partes.join("  ") : "—";
};

/** Prepara los valores derivados de presentación de una fila de la bitácora. */
export const prepararLogParaVista = (evento: FilaLogEventos): DatosVisualesLog => ({
  claseNivel: claseNivel(evento.nivel),
  detalle: textoDetalle(evento.detalle),
  revisado: evento.resuelto === 1,
  http: pintarHttp(evento),
});