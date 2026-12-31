import { useId } from "react";
import { SelectorOpt } from "../../generales/CompSelecObt/SelectorOpt";
import { Boton } from "../../generales/Boton/Boton";
import { useModalAccesible } from "../../../hooks/useModalAccesible";

import { Calendar, Wallet, Hash, User } from "lucide-react";

import "./paneldetalleinsc.css";

interface ListadoCuentas {
  id_cuenta: number;
  nombre_cuenta: string;
}

export interface DataDetalle {
  infoDetalle?: {
    nombre_completo: string;
    dni_alumno: number;
    clases_totales: number;
    clases_tomadas: number;
    vigencia: string;
    monto_pagado: string;
    metodo_pago_descrip: string;
  };
  errorAnulacion: string | null;
  carga: boolean;
  listaMetodoPago: ListadoCuentas[];
  cargaCuentas: boolean;
  errorCuentas: string | null;
  /**
   * Id del método de pago elegido (spec 039).
   * Sin este valor el `SelectorOpt` queda clavado en el placeholder.
   */
  valueMetodoPago?: number | null;
  onChangeMetodo: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  anularInscripcion?: () => void;
  cancelarPanel?: () => void;
}

/** Muestra el detalle de una inscripción y su acción existente de anulación. */
export const PanelDetalleInscrip = (props: DataDetalle) => {
  const tituloId = useId();
  const descripcionId = useId();

  const { refDialog } = useModalAccesible({
    abierto: true,
    onCerrar: props.cancelarPanel ?? (() => {}),
    cerrable: true,
  });

  return (
    <div
      ref={refDialog}
      className="recibo_ticket ticket_inscripcion"
      role="dialog"
      aria-modal="true"
      aria-labelledby={tituloId}
      aria-describedby={descripcionId}
    >
      <header className="recibo_header">
        <div className="recibo_marca">
          <User size={14} aria-hidden="true" />
          <span id={tituloId}>{props.infoDetalle?.nombre_completo}</span>
        </div>

        <div className="recibo_stamp stamp_neutro">
          DNI {props.infoDetalle?.dni_alumno}
        </div>
      </header>

      <div className="recibo_total">
        <h3 className="section-title section-title--card">Monto pagado</h3>

        <div className="recibo_monto monto_neutro">
          <span>${props.infoDetalle?.monto_pagado}</span>
        </div>
      </div>

      <div className="recibo_perforado" aria-hidden="true" />

      <div id={descripcionId} className="recibo_body">
        <div className="recibo_fila">
          <span className="recibo_fila_label">
            <Calendar size={14} aria-hidden="true" /> Vence
          </span>
          <span className="recibo_fila_valor">
            {props.infoDetalle?.vigencia}
          </span>
        </div>

        <div className="recibo_fila">
          <span className="recibo_fila_label">
            <Wallet size={14} aria-hidden="true" /> Pago original
          </span>
          <span className="recibo_fila_valor">
            {props.infoDetalle?.metodo_pago_descrip}
          </span>
        </div>

        <div className="recibo_fila">
          <span className="recibo_fila_label">
            <Hash size={14} aria-hidden="true" /> Consumo
          </span>
          <span className="recibo_fila_valor">
            {props.infoDetalle?.clases_tomadas} /{" "}
            {props.infoDetalle?.clases_totales}
          </span>
        </div>

        <div className="recibo_linea_punteada" aria-hidden="true" />

        <div className="panel_anular_bloque">
          <h4 className="section-title section-title--card">Anular inscripción</h4>

          {props.cargaCuentas ? (
            <p className="panel_estado_cuentas" role="status" aria-live="polite">
              Cargando cuentas y métodos de pago…
            </p>
          ) : !props.errorCuentas && props.listaMetodoPago.length === 0 ? (
            <p className="panel_estado_cuentas" role="status">
              No hay cuentas de pago activas disponibles.
            </p>
          ) : null}

          <SelectorOpt
            categorias={props.listaMetodoPago ?? []}
            itemKey="id_cuenta"
            itemLabel="nombre_cuenta"
            onChangeSelector={props.onChangeMetodo}
            name="metodo_pago"
            value={props.valueMetodoPago ?? ""}
            disabled={props.cargaCuentas || Boolean(props.errorCuentas) || props.listaMetodoPago.length === 0}
            error={props.cargaCuentas ? null : props.errorCuentas}
          />

          <Boton
            clase="eliminar"
            logo="Delete"
            texto="Anular"
            onClick={props.anularInscripcion}
            disable={props.carga}
          />

          {props.errorAnulacion && (
            <p className="mensaje_error" role="alert">{props.errorAnulacion}</p>
          )}
        </div>
      </div>

      <div className="recibo_footer">
        <Boton
          clase="cancelar"
          logo="Cancel"
          texto="Cerrar"
          onClick={props.cancelarPanel}
        />
      </div>
    </div>
  );
};