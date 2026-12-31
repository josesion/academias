import { setHistorialCajas } from "../../../hookNegocios/historialCajas";
import { useModalAccesible } from "../../../hooks/useModalAccesible";
import { useAyudaAdaptador } from "../../../hooks/ayuda/useAyudaInteractiva";
import { BookOpen, User, UserCheck, Download, Printer } from "lucide-react";
// Componentes
import { EstadoCaja } from "../../../componentes/ListadoCajas/EstadoCaja/EstadoCaja";
import { DetalleCajas } from "../../../componentes/ListadoCajas/Listado/DetalleCaja";
import { LibroDiarioGeneral } from "../../../componentes/ListadoCajas/LibroDiario/LibroDiario";
import { ArqueoDiferencia } from "../../../componentes/ListadoCajas/ArqueoDiferencia/ArqueoDiferencia";
import { EstadoCajaCerrada } from "../../../componentes/ListadoCajas/EstadoCerrado/EstadoCerrado";
import { GraficoMetodosPago } from "../../../componentes/ListadoCajas/Graficosmetodos/Graficos";
import { BuscadorLateral } from "../../../componentes/BuscadorLateral/BuscadorLateral";
import { Paginacion } from "../../../componentes/generales/Paginacion/Paginacion";
import { Boton } from "../../../componentes/generales/Boton/Boton";
import { SinDetallesCaja } from "../../../componentes/ListadoCajas/SinContenidos/SinDetalles/SinDetalles";
import { CompoError } from "../../../componentes/generales/Error/Error";
import {
  exportarLibroDiarioCSV,
  imprimirLibroDiario,
  nombreUsuarioArqueo,
} from "./listadoCajas.funciones";

import "./listadocajas.css";

export const ListadoCajas = () => {
  const {
    stateListadoCaja,
    abrirLibroDiario,
    cachearUsuario,
    cachearEstado,
    cachearFechaD,
    cachearFechaH,
    alternarFiltrosBusqueda,
    handlePaginaCambiada,
    estaCerrando,
    manejarCierreConAnimacion,
  } = setHistorialCajas();

  const {
    estadoCaja,
    historialCajas,
    carga,
    error,
    filtrosBusqueda,
    filtrosAbiertos,
    usuariosEscuela,
    detalleCaja,
    modal,
  } = stateListadoCaja;

  const idCajaActual = modal.idCajaActual;

  useAyudaAdaptador(
    "historial-caja-libro-diario",
    abrirLibroDiario,
    historialCajas?.dataDetalle?.[0]?.id_caja,
    !carga.historial,
  );

  // Teclado del modal del libro diario (spec 014): Escape cierra (con la misma
  // animación de salida que el botón) y el foco entra, queda atrapado y vuelve
  const { refDialog: refLibroDiario } = useModalAccesible({
    abierto: stateListadoCaja.modal.libroDiario,
    onCerrar: manejarCierreConAnimacion,
  });


  return (
    <div className="listado_cajas_pagina">
      <h1 className="visually-hidden">Historial de Cajas</h1>
      {/* 1. Caja Activa / Buscador */}
      <BuscadorLateral
        filtros={filtrosBusqueda}
        usuario={usuariosEscuela}
        abierto={filtrosAbiertos}
        onAlternar={alternarFiltrosBusqueda}
        cargaUsuarios={carga.usuarios}
        errorUsuarios={error.usuarios}
        cachearUsuario={cachearUsuario}
        cachearEstado={cachearEstado}
        cachearFechaD={cachearFechaD}
        cachearFechaH={cachearFechaH}
        dataTour="caja-listado-filtros"
      />

      {error.encabezado ? (
        <CompoError mensaje={error.encabezado} />
      ) : estadoCaja || carga.encabezado ? (
        <EstadoCaja
          carga={carga.encabezado}
          id_caja={estadoCaja?.id_caja ?? 0}
          usuario={estadoCaja?.cajero ?? "Sin Cajero"}
          fecha_apertura={estadoCaja?.fecha_apertura ?? ""}
          hora_apertura={estadoCaja?.fecha_apertura ?? ""}
          estado={estadoCaja?.estado ?? "cerrada"}
          total={estadoCaja?.total ?? 0}
          totales={estadoCaja?.totales ?? { efectivo: 0, virtual: 0 }}
        />
      ) : (
        <EstadoCajaCerrada />
      )}

      {/* 2. Sección Inferior: Detalle de Cajas (ancho completo) */}
      <div className="listado_cajas_panel" data-tour="caja-listado">
        <DetalleCajas
          carga={carga.historial}
          error={error.historial}
          props={historialCajas?.dataDetalle ?? []}
          onAbrirLibroDiario={abrirLibroDiario}
        />
      </div>

      <div>
        <Paginacion
          contadorPagina={stateListadoCaja.paginacion.contadorPagina}
          paginaActual={stateListadoCaja.paginacion.pagina}
          onPaginaCambiada={handlePaginaCambiada}
          ariaLabel="Paginación del listado de cajas"
        />
      </div>

      {/* 3. MODAL FLOTANTE DE FINANZAS */}
      {stateListadoCaja.modal.libroDiario && (
        <div
          className={`modal-overlay-finanzas ${estaCerrando ? "saliendo" : ""}`}
        >
          <div
            ref={refLibroDiario}
            className="modal-contenido-finanzas"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo_libro_diario"
          >
            <header className="modal_finanzas_header">
              <div className="libro_diario_titulo">
                <BookOpen size={20} />
                <div className="libro_diario_titulo_texto">
                  <h2 id="titulo_libro_diario">Libro diario</h2>
                  <span>Registro cronológico de caja</span>
                </div>
              </div>

              <div className="modal_finanzas_acciones">
                {detalleCaja && idCajaActual != null && (
                  <>
                    <button
                      className="modal_finanzas_btn_exportar"
                      data-tour="libro-diario-acciones"
                      onClick={() => imprimirLibroDiario(detalleCaja, idCajaActual)}
                      title="Imprimir libro diario"
                      aria-label="Imprimir libro diario"
                    >
                      <Printer size={14} />
                      <span>Imprimir</span>
                    </button>
                    <button
                      className="modal_finanzas_btn_exportar"
                      onClick={() => exportarLibroDiarioCSV(detalleCaja, idCajaActual)}
                      title="Descargar libro diario como CSV"
                      aria-label="Exportar libro diario a CSV"
                    >
                      <Download size={14} />
                      <span>Exportar CSV</span>
                    </button>
                  </>
                )}
                <Boton
                  clase="editar"
                  logo="Cancel"
                  texto="Cerrar"
                  disable={false}
                  onClick={manejarCierreConAnimacion}
                />
              </div>

              {/* Spec 042 · A3: quién abrió y quién cerró la caja.
                  Viene de `dataArqueo` y se muestra aunque la caja no
                  tenga arqueo (en ese caso sólo falta la sección de arqueo). */}
              {detalleCaja?.dataArqueo && (
                <div
                  className="modal_finanzas_usuarios"
                  data-tour="libro-diario-responsables"
                >
                  <div className="modal_finanzas_usuario">
                    <User size={14} aria-hidden="true" />
                    <div className="modal_finanzas_usuario_datos">
                      <span className="modal_finanzas_usuario_label">
                        Abrió
                      </span>
                      <span className="modal_finanzas_usuario_nombre">
                        {nombreUsuarioArqueo(
                          detalleCaja.dataArqueo.usuario_apertura,
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="modal_finanzas_usuario">
                    <UserCheck size={14} aria-hidden="true" />
                    <div className="modal_finanzas_usuario_datos">
                      <span className="modal_finanzas_usuario_label">
                        Cerró
                      </span>
                      <span className="modal_finanzas_usuario_nombre">
                        {nombreUsuarioArqueo(
                          detalleCaja.dataArqueo.usuario_cierre,
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </header>

            <div className="area-impresion-modal">
              <div className="modal_finanzas_contenido">
                <div className="modal_libro_panel">
                  {detalleCaja?.dataDetalle ? (
                    <LibroDiarioGeneral movimientos={detalleCaja.dataDetalle} />
                  ) : (
                    <SinDetallesCaja />
                  )}
                </div>

                {/* Spec 042: desglose de la diferencia por método de pago.
                    Va entre la tabla de movimientos y el panel del gráfico.
                    Si la caja no tiene arqueo, el componente no renderiza nada. */}
                <ArqueoDiferencia data={detalleCaja?.dataArqueo ?? null} />

                {detalleCaja?.dataMetodo && (
                  <aside
                    className="modal_grafico_panel ocultar-en-impresion"
                    data-tour="libro-diario-saldo-metodos"
                  >
                    {/* Spec 042 · A4: el gráfico del libro diario ya muestra
                        el saldo por cuenta (coherente con `total` del listado). */}
                    <div className="modal_grafico_titulo">Saldo por método</div>
                    <GraficoMetodosPago
                      props={detalleCaja.dataMetodo}
                      titulo="Saldo por método"
                    />
                  </aside>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
