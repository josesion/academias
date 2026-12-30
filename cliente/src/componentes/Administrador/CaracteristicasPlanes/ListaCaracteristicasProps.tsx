import React from "react";
import "./listacaracteristicas.css";
import { type Caracteristica } from "../../../servicio/administrador.fetch";
import { Boton } from "../../generales/Boton/Boton";

export interface ListaCaracteristicasProps {
  caracteristicas: Caracteristica[];
  /** Quita del plan la característica asociada a esta clave. */
  onEliminar: (clave: string) => void;
}

export const ListaCaracteristicas: React.FC<ListaCaracteristicasProps> = ({
  caracteristicas,
  onEliminar,
}) => {
  if (!caracteristicas || caracteristicas.length === 0) {
    return <p className="carac-vacio">Sin características registradas.</p>;
  }

  return (
    <div className="lista-caracteristicas-container">
      {caracteristicas.map((item, index) => (
        <div key={index} className="carac-item-row">
          <div className="carac-item-detalle">
            <span className="carac-clave">{item.clave}:</span>
            <span className="carac-valor">{item.valor}</span>
          </div>
          <Boton
            clase="eliminar"
            texto={`Quitar ${item.clave}`}
            logo="Delete"
            type="button"
            onClick={() => onEliminar(item.clave)}
          />
        </div>
      ))}
    </div>
  );
};
