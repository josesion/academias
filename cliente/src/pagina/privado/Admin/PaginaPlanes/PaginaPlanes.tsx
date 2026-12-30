import { FormularioPlanes } from "../../../../componentes/Administrador/PlanesSaas/FormularioPlanes";
import { ListadoPlanes } from "../../../../componentes/Administrador/ListadoPlanesSaas/ListadoPlanes";
import { EliminarVentana } from "../../../../componentes/generales/EliminarModal/EliminarModal";
import { SelectorOpt } from "../../../../componentes/generales/CompSelecObt/SelectorOpt";

import { type PlanSaasItem } from "../../../../componentes/Administrador/ListadoPlanesSaas/ListadoPlanes";

import { setAbmPlanes } from "../../../../hookNegocios/admin.plames";
import { useModalAccesible } from "../../../../hooks/useModalAccesible";
import {
  OPCIONES_ESTADO_PLANES,
  textoConfirmacionEstadoPlan,
} from "./paginaPlanes.funciones";

import "./paginaplanes.css";

export const PaginaPlanes = () => {
  const planesLogic = setAbmPlanes();
  const {
    state,
    cachearEditarPlan,
    alternarPanelFormulario,
    cerrarPanelFormulario,
    eliminarCaracteristica,
    handleEditarPlan,
    cachearEstadoPlan,
    cambiarEstadoPlan,
    cerrarModalEstado,
    cachearEstadoLista,
  } = planesLogic;

  const { refDialog: refPanelPlanes } = useModalAccesible({
    abierto: state.panelFormularioAbierto,
    onCerrar: cerrarPanelFormulario,
  });

  // Teclado del modal de confirmación (spec 014): Escape cierra y el foco
  // entra, queda atrapado y vuelve al botón que lo abrió
  const { refDialog: refEstadoPlan } = useModalAccesible({
    abierto: state.modalEstado,
    onCerrar: cerrarModalEstado,
  });

  // NO va `<main>` ni `role="main"`: el layout ya aporta el unico landmark
  // `main` de la pagina. Un segundo `main` anidado es invalido.
  return (
    <div className="pagina-planes-container">
      {/* Esta pagina arrancaba directo en un <h2> ("Administración de
          Planes SaaS"), sin ningun <h1>: el lector de voz la anunciaba como
          "encabezado nivel 2" al abrir. */}
      <header>
        <h1 className="visually-hidden">Planes SaaS</h1>
      </header>

      {/* Overlay para cerrar tocando afuera (solo mobile/cuando está abierto) */}
      {state.panelFormularioAbierto && (
        <div className="planes-overlay" onClick={cerrarPanelFormulario} aria-hidden="true" />
      )}

      <aside
        className={`section-formulario ${state.panelFormularioAbierto ? "abierto" : ""}`}
        aria-label="Formulario de plan"
      >
        <button
          type="button"
          className="lengueta-planes"
          onClick={alternarPanelFormulario}
          aria-expanded={state.panelFormularioAbierto}
          aria-controls="panel-formulario-planes"
        >
          <span>Planes</span>
        </button>

        <div
          ref={refPanelPlanes}
          className="section-formulario-contenido"
          id="panel-formulario-planes"
          role={state.panelFormularioAbierto ? "dialog" : undefined}
          aria-modal={state.panelFormularioAbierto ? true : undefined}
          aria-label={state.panelFormularioAbierto ? "Formulario de plan" : undefined}
          aria-hidden={!state.panelFormularioAbierto}
          inert={!state.panelFormularioAbierto}
        >
          <FormularioPlanes
            state={state}
            cachearFormulario={planesLogic.cachearFormulario}
            postPlanesSaas={planesLogic.postPlanesSaas}
            cachearCaracateristicas={planesLogic.cachearCaracateristicas}
            agregarCaracteristica={planesLogic.agregarCaracteristica}
            eliminarCaracteristica={eliminarCaracteristica}
            editarPlan={handleEditarPlan}
          />
        </div>
      </aside>

      <section className="section-listado" aria-labelledby="planes-listado-titulo">
        <h2 id="planes-listado-titulo">Administración de Planes SaaS</h2>

        <div className="planes-filtro-estado">
          <SelectorOpt
            categorias={OPCIONES_ESTADO_PLANES}
            itemKey="id"
            itemLabel="nombre"
            name="estado"
            value={state.filtroEstado ?? ""}
            labelDefault="Filtrar por estado"
            onChangeSelector={cachearEstadoLista}
          />
        </div>

        <ListadoPlanes
          planes={state.listadoPlan as PlanSaasItem[] | null}
          carga={state.carga.listado}
          error={state.error.listado}
          onSeleccionarPlan={cachearEditarPlan}
          onCambiarEstado={cachearEstadoPlan}
        />
      </section>

      {state.modalEstado && (
        <div className="planes-modal-backdrop" onClick={cerrarModalEstado}>
          <div
            ref={refEstadoPlan}
            className="planes-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Confirmar cambio de estado del plan"
          >
            <EliminarVentana
              data={{ id: state.planSeleccionado.id_plan ?? 0 }}
              onSi={() => cambiarEstadoPlan()}
              onCancelar={cerrarModalEstado}
              accion={textoConfirmacionEstadoPlan(state.planSeleccionado.estado)}
              cargando={state.carga.post}
              mensaje={state.error.post}
            />
          </div>
        </div>
      )}
    </div>
  );
};
