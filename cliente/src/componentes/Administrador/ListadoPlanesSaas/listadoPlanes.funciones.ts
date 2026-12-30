export interface CaracteristicaPlanItemVista {
  clave?: string;
  valor: string;
  disponible?: boolean;
}

export type CaracteristicasPlanVista =
  | { tipo: "vacio" }
  | { tipo: "lista"; items: CaracteristicaPlanItemVista[] }
  | { tipo: "secciones"; titulo?: string; items: CaracteristicaPlanItemVista[] }
  | { tipo: "objeto"; items: CaracteristicaPlanItemVista[] };

/** Formatea el precio de un plan con la convención regional del panel. */
export const formatearPrecioPlan = (precio: number): string =>
  Number(precio).toLocaleString("es-AR");

/** Presenta el tipo de plan con mayúsculas en su distintivo. */
export const etiquetaTipoPlan = (tipo: string): string => tipo.toUpperCase();

/** Comprueba si un valor JSON puede leerse como un objeto clave-valor. */
const esRegistro = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);

/** Convierte un valor de característica a texto legible. */
const textoDeValor = (valor: unknown): string => {
  if (typeof valor === "object") {
    return JSON.stringify(valor) ?? String(valor);
  }
  return String(valor);
};

/**
 * Normaliza los formatos históricos de características de un plan para la UI.
 * Admite arreglos, secciones con `items` y objetos clave-valor; una cadena JSON
 * puede venir serializada una o dos veces.
 */
export const normalizarCaracteristicasPlan = (
  caracteristicas: unknown,
): CaracteristicasPlanVista => {
  let valor = caracteristicas;

  if (typeof valor === "string") {
    try {
      valor = JSON.parse(valor) as unknown;
      if (typeof valor === "string") valor = JSON.parse(valor) as unknown;
    } catch {
      return { tipo: "vacio" };
    }
  }

  if (Array.isArray(valor)) {
    return {
      tipo: "lista",
      items: valor.map((item) => {
        if (!esRegistro(item)) return { valor: String(item) };

        const clave = item.clave || item.titulo || item.texto || "Detalle";
        const detalle = item.valor || item.descripcion || "";
        return { clave: String(clave), valor: String(detalle) };
      }),
    };
  }

  if (!esRegistro(valor)) return { tipo: "vacio" };

  if (Array.isArray(valor.items)) {
    return {
      tipo: "secciones",
      titulo: valor.titulo ? String(valor.titulo) : undefined,
      items: valor.items.map((item) => ({
        valor: esRegistro(item) && item.texto ? String(item.texto) : String(item),
        disponible: esRegistro(item) ? item.disponible !== false : true,
      })),
    };
  }

  return {
    tipo: "objeto",
    items: Object.entries(valor).map(([clave, detalle]) => ({
      clave,
      valor: textoDeValor(detalle),
    })),
  };
};