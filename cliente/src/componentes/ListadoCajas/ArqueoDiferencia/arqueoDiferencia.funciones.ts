import type { ArqueoCajaResumen } from "../../../servicio/historial.cajas.fetch";

interface FilaArqueoVista {
  id_cuenta: number;
  nombre_cuenta: string;
  sistema: number;
  real: number;
  diferencia: number;
}

interface ArqueoVista {
  filas: FilaArqueoVista[];
  sumaDesglose: number;
  diferenciaTotal: number;
  hayDesajuste: boolean;
}

/**
 * Formatea un monto con el formato `es-AR` (punto para miles, coma para
 * decimales), igual que el resto de la pantalla.
 *
 * @param valor - Monto a formatear.
 * @returns El monto formateado (sin símbolo de moneda).
 */
export const formatearMonto = (valor: number): string =>
  Number(valor || 0).toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/**
 * Formatea una diferencia con el signo delante del símbolo y sin `+$0`
 * cuando es exactamente cero.
 *
 * @param diferencia - Diferencia a formatear.
 * @returns La diferencia formateada con signo explícito.
 */
export const formatearDiferencia = (diferencia: number): string => {
  if (diferencia > 0) {
    return `+$${formatearMonto(diferencia)}`;
  }

  if (diferencia < 0) {
    return `-$${formatearMonto(Math.abs(diferencia))}`;
  }

  return `$${formatearMonto(0)}`;
};

/** Devuelve el texto que acompaña al color de la diferencia. */
export const textoDiferencia = (
  diferencia: number,
): "Sobrante" | "Faltante" | "Exacto" => {
  if (diferencia > 0) return "Sobrante";
  if (diferencia < 0) return "Faltante";
  return "Exacto";
};

/** Devuelve la variante visual del badge de la diferencia. */
export const varianteDiferencia = (
  diferencia: number,
): "positivo" | "negativo" | "ok" => {
  if (diferencia > 0) return "positivo";
  if (diferencia < 0) return "negativo";
  return "ok";
};

/** Prepara filas, suma del desglose y estado de consistencia del arqueo. */
export const prepararArqueoVista = (
  data: ArqueoCajaResumen | null,
): ArqueoVista | null => {
  const detalle = data?.detalle ?? [];

  if (!data || detalle.length === 0) {
    return null;
  }

  const filas = detalle.map((item) => {
    const sistema = Number(item.sistema) || 0;
    const real = Number(item.real) || 0;

    return {
      id_cuenta: item.id_cuenta,
      nombre_cuenta: item.nombre_cuenta,
      sistema,
      real,
      diferencia: real - sistema,
    };
  });
  const sumaDesglose = filas.reduce(
    (acumulado, fila) => acumulado + fila.diferencia,
    0,
  );
  const diferenciaTotal = Number(data.diferencia_total) || 0;

  return {
    filas,
    sumaDesglose,
    diferenciaTotal,
    hayDesajuste: Math.abs(sumaDesglose - diferenciaTotal) > 0.01,
  };
};