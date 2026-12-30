import React from "react";

import { ComponenteCargando } from "../../generales/Cargando/Cargando";
import { CompoError } from "../../generales/Error/Error";
import { SinResultado } from "../../generales/SinItemsListado/SinResultado";
import { Boton } from "../../generales/Boton/Boton";
import {
  formatearPrecioPlan,
  etiquetaTipoPlan,
  normalizarCaracteristicasPlan,
} from "./listadoPlanes.funciones";

import "./listadoplanes.css";

// Tipado basado en tu tabla planes_saas
export interface PlanSaasItem {
  id_plan: number;
  tipo: string;
  descripcion: string;
  precio: number;
  cant_flyers: number;
  caracteristicas: unknown;
  estado: string;
}

interface PlanInfoGeneralProps {
  plan: PlanSaasItem;
  onEditar?: (plan: PlanSaasItem) => void;
  onCambiarEstado?: (plan: PlanSaasItem) => void;
}

// -----------------------------------------------------------------
// Subcomponente 1: Información General (Izquierda)
// -----------------------------------------------------------------
export const PlanInfoGeneral: React.FC<PlanInfoGeneralProps> = ({
  plan,
  onEditar,
  onCambiarEstado,
}) => {
  return (
    <div className="plan-info-general">
      <div className="plan-header-row">
        <span className={`plan-badge ${plan.tipo}`}>
          {etiquetaTipoPlan(plan.tipo)}
        </span>
        <span className={`plan-estado ${plan.estado}`}>{plan.estado}</span>
      </div>

      <h3 className="plan-descripcion">{plan.descripcion}</h3>

      <div className="plan-metrics">
        <div className="metric-item">
          <span className="metric-label">Precio:</span>
          <span className="metric-value">
            $ {formatearPrecioPlan(plan.precio)}
          </span>
        </div>
        <div className="metric-item">
          <span className="metric-label">Flyers:</span>
          <span className="metric-value">{plan.cant_flyers}</span>
        </div>
      </div>

      {onEditar && (
        <Boton
          clase="editar"
          texto="Editar plan"
          logo="Edit"
          type="button"
          onClick={() => onEditar(plan)}
        />
      )}

      <button
        type="button"
        className="plan-toggle-estado"
        onClick={() => onCambiarEstado?.(plan)}
      >
        {plan.estado === "activo" ? "Dar de baja" : "Dar de alta"}
      </button>
    </div>
  );
};

// -----------------------------------------------------------------
// Subcomponente 2: Características JSON Blindado (Derecha)
// -----------------------------------------------------------------
export const PlanCaracteristicas: React.FC<{ caracteristicas: unknown }> = ({
  caracteristicas,
}) => {
  const vista = normalizarCaracteristicasPlan(caracteristicas);

  return vista.tipo === "vacio" ? (
    <div className="plan-caracteristicas empty">
      <p>Sin características detalladas</p>
    </div>
  ) : (
    <div className="plan-caracteristicas">
      {vista.tipo === "secciones" && vista.titulo ? (
        <h4 className="caracteristicas-titulo">{vista.titulo}</h4>
      ) : (
        <h4 className="caracteristicas-titulo">Características</h4>
      )}
      <ul className="caracteristicas-list">
        {vista.items.map((item, index) => (
          <li key={index} className="caracteristica-item">
            {item.clave && <span className="carac-key">{item.clave}:</span>}
            <span className={`carac-val ${item.disponible === false ? "no-disponible" : ""}`}>
              {item.valor}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

// -----------------------------------------------------------------
// Componente Principal: ListadoPlanes
// -----------------------------------------------------------------
interface ListadoPlanesProps {
  planes: PlanSaasItem[] | null;
  carga: boolean;
  error: string | null;
  onSeleccionarPlan?: (plan: PlanSaasItem) => void;
  onCambiarEstado?: (plan: PlanSaasItem) => void;
}

/** Presenta los estados de consulta y los planes disponibles. */
export const ListadoPlanes: React.FC<ListadoPlanesProps> = ({
  planes,
  carga,
  error,
  onSeleccionarPlan,
  onCambiarEstado,
}) => (
  <div className="listado-planes-container">
    {carga ? (
      <ComponenteCargando local />
    ) : error ? (
      <CompoError mensaje={error} />
    ) : planes === null ? (
      <ComponenteCargando local />
    ) : planes.length === 0 ? (
      <SinResultado mensaje="No hay planes registrados en el sistema." />
    ) : (
      planes.map((plan) => (
        <div key={plan.id_plan} className="plan-card-row">
          <PlanInfoGeneral
            plan={plan}
            onEditar={onSeleccionarPlan}
            onCambiarEstado={onCambiarEstado}
          />
          <div className="plan-divider"></div>
          <PlanCaracteristicas caracteristicas={plan.caracteristicas} />
        </div>
      ))
    )}
  </div>
);
