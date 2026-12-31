import { SelectorOpt } from "../../generales/CompSelecObt/SelectorOpt";

import "./metodoPago.css";

interface MetodoPago {
  id_metodo: number;
  descripcion_cuenta: string;
}

interface MetodoPagoProps {
  notas: string;
  listaMetodoPago: MetodoPago[];
  /**
   * Id del método de pago elegido (spec 039).
   * Sin este valor el `SelectorOpt` queda clavado en el placeholder.
   */
  valueMetodoPago?: number | null;
  handleCachearMetodoPago: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  handleTextAreaNotas: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  error?: string | null;
  cargando?: boolean;
  inputRef?: React.Ref<HTMLSelectElement>;
  dataTour?: string;
}

export const MetodoPagoInscripcion: React.FC<MetodoPagoProps> = (props) => {
  const { handleCachearMetodoPago, handleTextAreaNotas, notas } = props;

  return (
    <div className="contenedor_detalle_caja">
      <h2 className="section-title section-title--card">Opciones de Pago</h2>
      <div className="contenedor_detalle_caja_filtros">
        {/* Usamos las clases de la tarjeta para los selectores */}

        <div className="contenedor_selectores">
          {props.cargando && (
            <p role="status" aria-live="polite">Cargando métodos de pago...</p>
          )}
          {!props.cargando && !props.error && props.listaMetodoPago.length === 0 && (
            <p role="status">No hay métodos de pago disponibles.</p>
          )}
          <SelectorOpt
            categorias={props.listaMetodoPago}
            itemKey="id_metodo"
            itemLabel="descripcion_cuenta"
            name="metodo_pago"
            labelDefault="Seleccionar método de pago"
            onChangeSelector={handleCachearMetodoPago}
            value={props.valueMetodoPago ?? ""}
            disabled={props.cargando || Boolean(props.error) || props.listaMetodoPago.length === 0}
            error={props.error}
            inputRef={props.inputRef}
            dataTour={props.dataTour}
          />
        </div>

        {/* El Textarea lo ponemos como "destacado" para que ocupe las dos columnas */}
        <div className="tarjeta_row destacado">
          <span className="tarjeta_key">Notas / Descripción</span>
          <textarea
            className="tarjeta_textarea"
            value={notas}
            onChange={handleTextAreaNotas}
            placeholder="Observaciones para el pago (opcional)..."
            maxLength={255}
            rows={4}
          />
          <div className="tarjeta_contador">{notas.length} / 255</div>
        </div>
      </div>
    </div>
  );
};
