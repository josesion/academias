import type { CajasServicioResponse } from "../../../servicio/historial.cajas.fetch";

export type DetalleCajaItem = NonNullable<
  CajasServicioResponse["dataDetalle"]
>[number];

type EstadoArqueo = "faltante" | "sobrante" | "exacta";

interface CajaVista extends DetalleCajaItem {
  estado: EstadoArqueo;
  idSello: string;
  idMontos: string;
  sistema: string;
  real: string;
  usuarioApertura: string;
  usuarioCierre: string;
  diferenciaTexto: string;
  textoSello: string;
  textoLabelDiferencia: string;
}

const TEXTO_SELLO: Record<EstadoArqueo, string> = {
  faltante: "Faltante",
  sobrante: "Sobrante",
  exacta: "Caja OK",
};

const TEXTO_LABEL_DIFERENCIA: Record<EstadoArqueo, string> = {
  faltante: "Faltante",
  sobrante: "Sobrante",
  exacta: "Diferencia",
};

const USUARIO_POR_DEFECTO = "Sin usuario";

/** Determina si el arqueo de una caja quedó faltante, sobrante o exacto. */
const calcularEstado = (montoFaltante: number): EstadoArqueo => {
  if (montoFaltante < 0) return "faltante";
  if (montoFaltante > 0) return "sobrante";
  return "exacta";
};

/** Devuelve un nombre de usuario legible o el fallback para valores vacíos. */
const nombreUsuario = (usuario: string | null | undefined): string => {
  const texto = (usuario ?? "").trim();
  return texto !== "" ? texto : USUARIO_POR_DEFECTO;
};

/** Formatea un monto en moneda ARS sin decimales. */
const formatoMoneda = (valor: number): string =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(valor);

/** Prepara los valores visibles y accesibles de las tarjetas de caja. */
const prepararCajasVista = (datos: DetalleCajaItem[]): CajaVista[] =>
  datos.map((detalle) => {
    const estado = calcularEstado(detalle.monto_faltante);

    return {
      ...detalle,
      estado,
      idSello: `sello-${detalle.id_caja}`,
      idMontos: `montos-${detalle.id_caja}`,
      sistema: formatoMoneda(detalle.monto_sistema),
      real: formatoMoneda(detalle.monto_real),
      usuarioApertura: nombreUsuario(detalle.usuario_apertura),
      usuarioCierre: nombreUsuario(detalle.usuario_cierre),
      diferenciaTexto:
        estado === "exacta"
          ? "Sin diferencia"
          : `${estado === "sobrante" ? "+" : "-"}${formatoMoneda(
              Math.abs(detalle.monto_faltante),
            )}`,
      textoSello: TEXTO_SELLO[estado],
      textoLabelDiferencia: TEXTO_LABEL_DIFERENCIA[estado],
    };
  });

/** Prepara las tarjetas y el texto accesible del listado de cajas. */
export const prepararListadoCajasVista = (datos: DetalleCajaItem[]) => ({
  totalCajas: datos.length,
  ariaLabel: `Histórico de cajas cerradas (${datos.length} cajas)`,
  cajas: prepararCajasVista(datos),
});

/** Genera y descarga un archivo CSV con el listado de cajas. */
export const exportarCSV = (datos: DetalleCajaItem[]): void => {
  const encabezados = [
    "ID Caja",
    "Fecha apertura",
    "Fecha cierre",
    "Hora apertura",
    "Hora cierre",
    "Monto sistema",
    "Monto real",
    "Diferencia",
    "Estado",
    "Usuario apertura",
    "Usuario cierre",
    "Observaciones",
  ];

  const filas = datos.map((detalle) => {
    const estado = calcularEstado(detalle.monto_faltante);
    const estadoLabel =
      estado === "faltante"
        ? "Faltante"
        : estado === "sobrante"
          ? "Sobrante"
          : "Exacta";

    return [
      detalle.id_caja,
      detalle.fecha.apertura,
      detalle.fecha.cierre,
      detalle.hora.apertura,
      detalle.hora.cierre,
      detalle.monto_sistema,
      detalle.monto_real,
      detalle.monto_faltante,
      estadoLabel,
      detalle.usuario_apertura,
      detalle.usuario_cierre,
      `"${(detalle.observaciones ?? "").replace(/"/g, '""')}"`,
    ];
  });

  const csvContent = [
    encabezados.join(","),
    ...filas.map((fila) => fila.join(",")),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `cajas_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};