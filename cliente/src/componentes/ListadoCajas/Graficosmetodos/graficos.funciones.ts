export interface MetodoPagoData {
  metodo: string;
  total: number;
  color?: string;
}

/** Título por defecto del gráfico cuando no se especifica uno. */
export const TITULO_POR_DEFECTO_METODOS_PAGO = "Totales por Método de Pago";

/**
 * Genera la etiqueta accesible del gráfico con porcentajes por método.
 *
 * @param data - Datos a graficar (método y total).
 * @param titulo - Título del gráfico.
 * @returns Etiqueta accesible del gráfico.
 */
export const generarAriaLabel = (
  data: MetodoPagoData[],
  titulo: string,
): string => {
  if (!data || data.length === 0) {
    return `${titulo}: sin datos`;
  }

  const total = data.reduce(
    (suma, item) => suma + (Number(item.total) || 0),
    0,
  );
  const partes = data.map((item) => {
    const monto = Number(item.total) || 0;
    const porcentaje = total > 0 ? Math.round((monto / total) * 100) : 0;
    return `${item.metodo} ${porcentaje}%`;
  });

  return `${titulo}: ${partes.join(", ")}`;
};

/** Formatea el valor de un tooltip del gráfico como moneda argentina. */
export const formatearMontoTooltip = (valor: unknown): string =>
  `$${Number(valor).toLocaleString("es-AR")}`;