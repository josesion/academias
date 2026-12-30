import type { DiagnosticoSalud } from "../../../../servicio/salud.fetch";

export interface PuntoTemporalSalud {
  fechaMs: number;
  consultasLentas: number | null;
  respuestasHttp: number | null;
}

export interface DatosGraficoSalud {
  puntos: PuntoTemporalSalud[];
  rangoMs: number;
  limiteVertical: number;
  cantidadAlertas: number;
}

type SerieTemporalSalud = "consultasLentas" | "respuestasHttp";

/** Incorpora una duración al punto temporal de una de las series del gráfico. */
const agregarPuntoTemporal = (
  puntos: Map<number, PuntoTemporalSalud>,
  fecha: string,
  serie: SerieTemporalSalud,
  duracionMs: number,
): void => {
  const fechaMs = new Date(fecha).getTime();
  if (!Number.isFinite(fechaMs) || !Number.isFinite(duracionMs)) return;

  const punto = puntos.get(fechaMs) ?? {
    fechaMs,
    consultasLentas: null,
    respuestasHttp: null,
  };
  punto[serie] = Math.max(punto[serie] ?? 0, duracionMs);
  puntos.set(fechaMs, punto);
};

/** Prepara los registros de SQL y HTTP retenidos para el gráfico temporal. */
export const prepararDatosGraficoSalud = (diagnostico: DiagnosticoSalud): DatosGraficoSalud => {
  const puntosPorFecha = new Map<number, PuntoTemporalSalud>();

  diagnostico.alertas.consultasLentas.registros.forEach((alerta) => {
    agregarPuntoTemporal(puntosPorFecha, alerta.fecha, "consultasLentas", alerta.duracionMs);
  });
  diagnostico.alertas.respuestasHttp.registros.forEach((alerta) => {
    agregarPuntoTemporal(puntosPorFecha, alerta.fecha, "respuestasHttp", alerta.duracionMs);
  });

  const puntos = [...puntosPorFecha.values()].sort((a, b) => a.fechaMs - b.fechaMs);
  const inicioMs = puntos[0]?.fechaMs ?? 0;
  const finMs = puntos[puntos.length - 1]?.fechaMs ?? inicioMs;
  const duracionMaxima = puntos.reduce(
    (maxima, punto) => Math.max(maxima, punto.consultasLentas ?? 0, punto.respuestasHttp ?? 0),
    0,
  );

  return {
    puntos,
    rangoMs: finMs - inicioMs,
    limiteVertical: Math.max(1_000, Math.ceil(duracionMaxima / 500) * 500),
    cantidadAlertas:
      diagnostico.alertas.consultasLentas.registros.length +
      diagnostico.alertas.respuestasHttp.registros.length,
  };
};

/** Formatea una marca temporal según el rango visible del gráfico. */
export const formatearEtiquetaTemporal = (valor: number, rangoMs: number): string => {
  const fecha = new Date(valor);
  const hora = fecha.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });

  if (rangoMs < 86_400_000) return hora;
  return `${fecha.toLocaleDateString("es-AR", { day: "2-digit", month: "short" })} ${hora}`;
};

/** Crea el formateador de ticks para el rango actual del gráfico. */
export const crearFormateadorEtiquetaTemporal = (rangoMs: number): ((valor: number) => string) => {
  /** Formatea un tick del eje horizontal con el rango capturado. */
  const formatearTick = (valor: number): string => formatearEtiquetaTemporal(valor, rangoMs);
  return formatearTick;
};

/** Convierte una fecha de alerta en texto legible o indica que no es válida. */
export const formatearFecha = (fecha: string): string => {
  const valor = new Date(fecha);
  return Number.isNaN(valor.getTime())
    ? "Fecha no disponible"
    : valor.toLocaleString("es-AR", { dateStyle: "medium", timeStyle: "short" });
};

/** Convierte una fecha válida al formato ISO requerido por `time`. */
export const fechaComoAtributo = (fecha: string): string | undefined => {
  const valor = new Date(fecha);
  return Number.isNaN(valor.getTime()) ? undefined : valor.toISOString();
};

/** Resume el uptime en días, horas, minutos y segundos. */
export const formatearUptime = (segundos: number): string => {
  const total = Math.max(0, Math.floor(segundos));
  const dias = Math.floor(total / 86_400);
  const horas = Math.floor((total % 86_400) / 3_600);
  const minutos = Math.floor((total % 3_600) / 60);
  const resto = total % 60;

  if (dias > 0) return `${dias} d ${horas} h ${minutos} min`;
  if (horas > 0) return `${horas} h ${minutos} min`;
  if (minutos > 0) return `${minutos} min ${resto} s`;
  return `${resto} s`;
};

/** Formatea una duración de telemetría en milisegundos. */
export const formatearDuracion = (duracionMs: number): string =>
  `${Number(duracionMs.toFixed(1))} ms`;

/** Presenta el valor de una estadística del pool o su falta de disponibilidad. */
export const formatearValorPool = (valor: number | null): string =>
  valor === null ? "No disponible" : String(valor);

/** Formatea una medida de memoria con dos decimales y su unidad. */
export const formatearMemoria = (valorMb: number): string => `${valorMb.toFixed(2)} MB`;

/** Describe cuándo se actualizó el diagnóstico y el intervalo automático. */
export const formatearActualizacion = (fecha: Date | null): string =>
  fecha
    ? `Actualizado ${fecha.toLocaleTimeString("es-AR", { timeStyle: "short" })} · refresco automático cada 30 s`
    : "El snapshot se actualiza automáticamente cada 30 segundos.";

/** Convierte el valor del eje vertical a texto sin alterar su magnitud. */
export const formatearValorEje = (valor: unknown): string => String(valor);

/** Formatea la fecha completa mostrada en el tooltip del gráfico. */
export const formatearEtiquetaTooltip = (valor: unknown): string =>
  new Date(Number(valor)).toLocaleString("es-AR", { dateStyle: "medium", timeStyle: "short" });

/** Formatea el valor y nombre de una serie dentro del tooltip. */
export const formatearValorTooltip = (valor: unknown, nombre: unknown): [string, string] => [
  formatearDuracion(Number(valor)),
  String(nombre),
];