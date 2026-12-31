import { Wallet, ChevronRight, Download } from "lucide-react";
import { ComponenteCargando } from "../../generales/Cargando/Cargando";
import { CompoError } from "../../generales/Error/Error";
import {
  exportarCSV,
  prepararListadoCajasVista,
  type DetalleCajaItem,
} from "./detalleCaja.funciones";

import "./detallecajas.css";

interface DetalleCajasProps {
  carga: boolean;
  error: string | null;
  props: DetalleCajaItem[];
  onAbrirLibroDiario: (idCaja: number) => void;
  /** Texto del botón exportar, por defecto "Exportar CSV". */
  textoExportar?: string;
}

/** Presenta el historial de cajas cerradas y permite abrir el detalle de cada una. */
export const DetalleCajas = ({
  carga,
  error,
  props,
  onAbrirLibroDiario,
  textoExportar = "Exportar CSV",
}: DetalleCajasProps) => {
  const vista = prepararListadoCajasVista(props);

  return carga ? (
    <div className="detalle_caja_marco">
      <ComponenteCargando local />
    </div>
  ) : error ? (
    <CompoError mensaje={error} />
  ) : props.length === 0 ? (
    <div className="detalle_caja_vacio">
      <div className="detalle_caja_vacio_visual">
        <Wallet size={32} />
      </div>
      <h3 className="detalle_caja_vacio_titulo">
        No hay cajas en el período
      </h3>
      <p className="detalle_caja_vacio_texto">
        Ajusta los filtros de búsqueda o abre una caja para ver el historial.
      </p>
    </div>
  ) : (
    <div className="detalle_caja_marco">
      {/* Título con botón exportar */}
      <div className="detalle_caja_titulo">
        <div className="detalle_caja_titulo_izq">
          <Wallet size={14} />
          <span>Histórico de cajas cerradas</span>
        </div>
        {vista.totalCajas > 0 && (
          <button
            className="detalle_caja_btn_exportar"
            data-tour="caja-listado-exportar"
            onClick={() => exportarCSV(props)}
            title="Descargar listado como CSV"
            aria-label="Exportar listado de cajas a CSV"
          >
            <Download size={14} />
            <span>{textoExportar}</span>
          </button>
        )}
      </div>

      <div
        className="detalle_caja_lista"
        role="list"
        aria-label={vista.ariaLabel}
      >
        {vista.cajas.map((detalle) => (
          <button
            key={detalle.id_caja}
            className={`detalle_caja_card ${detalle.estado}`}
            data-tour="caja-listado-caja"
            role="listitem"
            aria-labelledby={detalle.idSello}
            title={`Caja #${detalle.id_caja}`}
            onClick={() => onAbrirLibroDiario(detalle.id_caja)}
          >
            {/* Tooltip con ID de caja */}
            <span className="detalle_caja_id_tooltip">#{detalle.id_caja}</span>
            {/* Cabecera: fechas + sello en una línea */}
            <header className="detalle_caja_cabecera">
              <div className="detalle_caja_fechas">
                <span className="detalle_caja_rango">
                  {detalle?.fecha?.apertura ?? "-"} →{" "}
                  {detalle?.fecha?.cierre ?? "-"}
                </span>
                <span className="detalle_caja_horas">
                  {detalle?.hora?.apertura ?? "-"} —{" "}
                  {detalle?.hora?.cierre ?? "-"}
                </span>
              </div>

              <div
                id={detalle.idSello}
                className={`detalle_caja_sello sello_${detalle.estado}`}
                aria-live="polite"
              >
                {detalle.textoSello}
              </div>
            </header>

            {/* Diferencia como dato hero */}
            <div className="detalle_caja_diferencia">
              <span className={`detalle_caja_diferencia_valor monto_${detalle.estado}`}>
                {detalle.diferenciaTexto}
              </span>
              <span className="detalle_caja_diferencia_label">
                {detalle.textoLabelDiferencia}
              </span>
            </div>

            {/* Montos en línea */}
            <div className="detalle_caja_montos">
              <div className="monto_item">
                <span className="monto_label">Sistema</span>
                <span className="monto_valor">{detalle.sistema}</span>
              </div>
              <div className="monto_item">
                <span className="monto_label">Real</span>
                <span className="monto_valor">{detalle.real}</span>
              </div>
            </div>

            {/* Usuarios compactos */}
            <div className="detalle_caja_usuarios">
              <span className="detalle_caja_usuario">
                Abrió: {detalle.usuarioApertura}
              </span>
              <span className="detalle_caja_usuario_sep" aria-hidden="true">
                ·
              </span>
              <span className="detalle_caja_usuario">
                Cerró: {detalle.usuarioCierre}
              </span>
            </div>

            {/* Observaciones */}
            {detalle.observaciones && (
              <div className="detalle_caja_obs">
                {detalle.observaciones}
              </div>
            )}

            {/* Indicador de acción */}
            <span className="detalle_caja_accion" aria-hidden="true">
              Ver detalle
              <ChevronRight size={14} />
            </span>

            {/* Accesibilidad */}
            <div id={detalle.idMontos} className="visually-hidden">
              Sistema: {detalle.sistema}, Real: {detalle.real}, Diferencia: {detalle.diferenciaTexto}.
              Abrió: {detalle.usuarioApertura}. Cerró: {detalle.usuarioCierre}.
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
