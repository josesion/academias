import { Search, ChevronRight } from "lucide-react";

import { Buscadores } from "../../../componentes/generales/Buscadores/Buscador";
import { FiltroFechas } from "../../../componentes/generales/FiltrosFechas/FiltrosFechas";
import { ContenedorListadoInscripciones } from "../../../componentes/Inscripciones/ContenedorListadoInscrp/ContendorListadoInscrip";
import { Paginacion } from "../../../componentes/generales/Paginacion/Paginacion";
import { PanelDetalleInscrip } from "../../../componentes/Inscripciones/PanelDetalleInsc/PanelDetalleInsc";
import { PanelDetalleInscripSoloLectura } from "../../../componentes/Inscripciones/InformeSoloLectura/InfoSoloLectura";
import { useAyudaAdaptador } from "../../../hooks/ayuda/useAyudaInteractiva";

import { useListadoInscripcion } from "../../../hookNegocios/listadoInscrip";

import "./listadoInscrip.css";

export const ListadoInscripcionPage = () => {
  const {
    inputsFiltro,
    estado,
    handleChangaValue,
    handleChangeEstado,
    handleChangeFechaDesde,
    handleChangeFechaHasta,
    handlePaginaCambiada,
    abrirInscribir,
    manejarSeleccionInscripcion,
    handleCancelarAnulacion,
    handleCachearMetodoPago,
    handleAnularInscripcion,
    filtrosAbiertos,
    filtroPanelRef,
    lengüetaRef,
    handleToggleFiltros,
    prepararFiltrosAyuda,
    state,
  } = useListadoInscripcion();
  useAyudaAdaptador("abm-filtros", prepararFiltrosAyuda, undefined);

  const {
    dataAnularInscripcion,
    dataInfoDetalle,
    listadoCuentas,
    errorAnulacion,
    cargaCuentas,
    errorCuentas,
  } = state;

  return (
    // NO va `<main>` ni `role="main"`: el layout ya aporta el unico landmark
    // `main` de la pagina. Un segundo `main` anidado es invalido.
    <div className="contenedor_listado">
      <header className="gestion_inscripciones_header">
        <h1 className="gestion_inscripciones_titulo">
          Listado de Inscripciones
        </h1>
      </header>

      {dataAnularInscripcion.modalAnular && (
        <div className="modal_overlay_fix">
          {state.dataInfoDetalle.estado === "activos" ? (
            <PanelDetalleInscrip
              infoDetalle={dataInfoDetalle}
              cancelarPanel={handleCancelarAnulacion}
              anularInscripcion={handleAnularInscripcion}
              listaMetodoPago={listadoCuentas}
              valueMetodoPago={dataAnularInscripcion.id_cuenta}
              onChangeMetodo={handleCachearMetodoPago}
              errorAnulacion={errorAnulacion}
              cargaCuentas={cargaCuentas}
              errorCuentas={errorCuentas}
              carga={dataAnularInscripcion.carga}
            />
          ) : (
            <PanelDetalleInscripSoloLectura
              infoDetalle={dataInfoDetalle}
              estado={state.dataInfoDetalle.estado}
              onCerrar={handleCancelarAnulacion}
            />
          )}
        </div>
      )}

      {/* FILTROS: panel lateral que se esconde a la izquierda */}
      <div
        ref={filtroPanelRef}
        className={`contenedor_filtros ${filtrosAbiertos ? "abierto" : ""}`}
        role="search"
        aria-label="Filtros de inscripciones"
      >
        <button
          ref={lengüetaRef}
          type="button"
          className="filtros_lengueta"
          onClick={handleToggleFiltros}
          aria-expanded={filtrosAbiertos}
          aria-label={filtrosAbiertos ? "Ocultar filtros" : "Mostrar filtros"}
          data-tour="inscripciones-filtros"
        >
          <Search size={16} aria-hidden="true" />
          <span className="filtros_lengueta_texto">Filtro</span>
          <ChevronRight size={14} className="filtros_flecha" aria-hidden="true" />
        </button>

        <div className="filtros_cuerpo">
          <Buscadores
            tituloBuscador="Filtro de Busqueda"
            intputBuscador={inputsFiltro}
            estados={estado}
            buscadorData={state.filtroData}
            captionBoton={"Inscribir"}
            dataTour="inscripciones-agregar"
            onChange={handleChangaValue}
            onEstados={handleChangeEstado}
            onAgregar={abrirInscribir}
          />
          <FiltroFechas
            fechaDesde={state.filtroData.fecha_desde}
            fechaHasta={state.filtroData.fecha_hasta}
            onDesdeChange={handleChangeFechaDesde}
            onHastaChange={handleChangeFechaHasta}
          />
        </div>
      </div>

      <ContenedorListadoInscripciones
        data={state.listadoInscripcion}
        carga={state.carga}
        error={state.errorGenerico}
        onSeleccionarInscripcion={manejarSeleccionInscripcion}
        abrirInscribir={abrirInscribir}
      />

      {!state.carga && !state.errorGenerico && state.listadoInscripcion.length > 0 && (
        <nav aria-label="Paginación de inscripciones" className="listado_inscrip_paginacion">
          <Paginacion
            paginaActual={state.barraPaginacion.pagina as number}
            contadorPagina={state.barraPaginacion.contadorPagina as number}
            onPaginaCambiada={handlePaginaCambiada}
            ariaLabel="Paginación del listado de inscripciones"
          />
        </nav>
      )}
    </div>
  );
};