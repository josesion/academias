/** Partes de una fecha local extraídas de `fecha_creacion`. */
export interface PartesFechaMensajeChat {
  anio: number;
  mes: number;
  dia: number;
}

/**
 * Extrae la hora (`HH:mm`) de la fecha de creación de un mensaje del chat.
 * Si no encuentra una hora válida, devuelve el valor original sin alterarlo.
 */
export const horaMensajeChat = (valor: string): string => {
  const coincidencia = /(?:T|\s)(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?$/.exec(valor);
  return coincidencia?.[1] ?? valor;
};

/**
 * Extrae `{ anio, mes, dia }` de la parte inicial `YYYY-MM-DD` del valor,
 * validando que sea una fecha real. No usa `new Date("YYYY-MM-DD HH:mm:ss")`
 * para evitar corrimientos de día por zona horaria. Devuelve `null` si el
 * valor está vacío o no comienza con una fecha válida.
 */
export const partesFechaMensajeChat = (valor: string): PartesFechaMensajeChat | null => {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor.trim());
  if (!coincidencia) return null;
  const anio = Number(coincidencia[1]);
  const mes = Number(coincidencia[2]);
  const dia = Number(coincidencia[3]);
  if (anio < 100 && anio !== 0) return null;
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  const fecha = new Date(anio, mes - 1, dia);
  if (fecha.getFullYear() !== anio || fecha.getMonth() !== mes - 1 || fecha.getDate() !== dia) return null;
  return { anio, mes, dia };
};

/**
 * Devuelve la clave `YYYY-MM-DD` del día del mensaje, o `null` si el valor
 * no tiene una fecha inicial válida.
 */
export const claveDiaMensajeChat = (valor: string): string | null => {
  const partes = partesFechaMensajeChat(valor);
  if (!partes) return null;
  const mes = String(partes.mes).padStart(2, "0");
  const dia = String(partes.dia).padStart(2, "0");
  return `${String(partes.anio).padStart(4, "0")}-${mes}-${dia}`;
};

/**
 * Etiqueta legible del día del mensaje: `Hoy`, `Ayer` o fecha larga en
 * `es-AR` (con año solo si difiere del actual). Usa únicamente la fecha local
 * extraída de `YYYY-MM-DD` y devuelve cadena vacía como fallback seguro si el
 * valor no tiene una fecha válida.
 */
export const etiquetaDiaMensajeChat = (valor: string, ahora: Date = new Date()): string => {
  const partes = partesFechaMensajeChat(valor);
  if (!partes) return "";
  const clave = claveDiaMensajeChat(valor);
  if (!clave) return "";
  const claveHoy = claveDiaMensajeChat(
    `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, "0")}-${String(ahora.getDate()).padStart(2, "0")}`,
  );
  const ayer = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - 1);
  const claveAyer = claveDiaMensajeChat(
    `${ayer.getFullYear()}-${String(ayer.getMonth() + 1).padStart(2, "0")}-${String(ayer.getDate()).padStart(2, "0")}`,
  );
  if (clave === claveHoy) return "Hoy";
  if (clave === claveAyer) return "Ayer";
  const fecha = new Date(partes.anio, partes.mes - 1, partes.dia);
  const opciones: Intl.DateTimeFormatOptions = {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(partes.anio !== ahora.getFullYear() ? { year: "numeric" } : {}),
  };
  return new Intl.DateTimeFormat("es-AR", opciones).format(fecha);
};
