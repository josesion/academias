import type { MovimientoLibroDiario } from "../../../tipadosTs/caja.typado";

/** Formatea un monto con el locale argentino y sin decimales innecesarios. */
export const formatearMoneda = (valor: number): string =>
  valor.toLocaleString("es-AR", {
    minimumFractionDigits: 0,
  });

/** Completa el código de asiento con ceros a la izquierda hasta cuatro dígitos. */
export const codigoAsiento = (id: number): string =>
  String(id).padStart(4, "0");

/** Calcula debe, haber y el total neto de los movimientos del libro diario. */
export const calcularTotales = (movimientos: MovimientoLibroDiario[]) => {
  const debe = movimientos
    .filter((movimiento) => movimiento.tipo === "ingreso")
    .reduce((acumulado, movimiento) => acumulado + Number(movimiento.monto), 0);

  const haber = movimientos
    .filter((movimiento) => movimiento.tipo === "egreso")
    .reduce((acumulado, movimiento) => acumulado + Number(movimiento.monto), 0);

  return {
    debe,
    haber,
    total: debe - haber,
  };
};