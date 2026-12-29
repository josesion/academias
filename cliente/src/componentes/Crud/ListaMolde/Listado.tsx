import { ItemGenerico } from "../ItemGenerico/ItemGenerico";
import { ComponenteCargando } from "../../generales/Cargando/Cargando";
import { SinResultado } from "../../generales/SinItemsListado/SinResultado";
import { CompoError } from "../../generales/Error/Error";

import "./listaMolde.css";

type ListadoMoldeProps<T extends object> = {
  items: T[];
  carga: boolean;
  statusCode: number;
  error: boolean;
  errorCode: string | null;
  errorMessage: string | null;
  botonEstado: string;
  onEditar?: (data: T) => void;
  onEliminar?: (data: T) => void;
};

/**
 * Renderiza los registros del CRUD en una lista responsiva y conserva las acciones existentes.
 * @template T
 * @param {ListadoMoldeProps<T>} props - Datos, estados y acciones del listado.
 */
export function ListadoMolde<T extends object>({
  items,
  carga,
  statusCode,
  error,
  errorCode,
  errorMessage,
  onEditar,
  onEliminar,
  botonEstado,
}: ListadoMoldeProps<T>) {
  return (
    <div
      className="rueda_contenedor"
      role="list"
      aria-label="Listado de registros"
    >
      {carga ? (
        <ComponenteCargando local />
      ) : error &&
        !errorCode?.startsWith("NO_ACTIVE_") &&
        !errorCode?.startsWith("SIN_LISTADO_") &&
        errorCode !== "ALUMNO_LISTADO_VACIO" &&
        errorCode !== "LISTADO_PROFESORES_VACIO" &&
        errorCode !== "PLANES_LISTADO_VACIO" ? (
        <CompoError mensaje={errorMessage ?? "No se pudo cargar el listado."} />
      ) : statusCode === 404 || items.length === 0 || error ? (
        <SinResultado />
      ) : (
        <>
          {items.map((item, idx) => {
            const id = (item as { id?: unknown }).id;
            const key =
              typeof id === "string" || typeof id === "number" ? id : idx;

            return (
              <div className="rueda_item" key={key} role="listitem">
                <ItemGenerico
                  data={item}
                  textoBoton={botonEstado}
                  onEditarButton={onEditar}
                  onEliminarButton={onEliminar}
                />
              </div>
            );
          })}

        </>
      )}
    </div>
  );
}
