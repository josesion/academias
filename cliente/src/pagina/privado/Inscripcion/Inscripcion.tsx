import { useId } from "react";
import { InscripcionForm } from "../../../componentes/Inscripciones/FormInscripcion/Inscripcion";
import { AperturaCaja } from "../../../componentes/Caja/AperturaCaja/AperturaCaja";
import { Boton } from "../../../componentes/generales/Boton/Boton";
import { useModalAccesible } from "../../../hooks/useModalAccesible";
import { useIncripcionesUsuarios } from "../../../hookNegocios/Inscripciones";
import "./inscripcion.css";

/**
 * Renderiza la página de inscripción y sus acciones de pago.
 *
 * @returns {JSX.Element} Formulario principal de inscripción.
 */
export const InscripcionPage = () => {
  // Hooks de inscripciones
  const {
    // plan,
    // alumno,
    // notas,
    // enviando,
    // errorGenerico,
    // listadoPlan,
    // listadoAlumno,
    state,
    handleCachearPlan,
    handleCachearAlumno,
    handleCachearMetodoPago,
    handleTextAreaNotas,
    referenciasCampos,
    handleInscribir,
    handleCancelar,
    handleConfirmarAperturaCaja,
    handleCancelarAperturaCaja,
    handleAbrirCajaInscripcion,
    cachearMontoIniciales,
    cajaApertura,
  } = useIncripcionesUsuarios();

  const formId = useId();
  const cajaDialogId = useId();
  const { refDialog } = useModalAccesible({
    abierto: state.etapaCajaInscripcion !== "formulario",
    onCerrar: handleCancelarAperturaCaja,
  });

  return (
    // NO va `<main>` ni `role="main"`: el layout ya aporta el unico landmark
    // `main` de la pagina. Un segundo `main` anidado es invalido.
    <div className="usuario_contenedor">
      {/* Carga global mientras se envia la inscripcion */}
      {state.enviando && (
        <div className="carga-global" aria-live="polite" aria-busy="true">
          <div className="spinner" aria-hidden="true" />
          <span className="visually-hidden">Procesando inscripcion...</span>
        </div>
      )}

      {/* Encabezado de la pagina. El <h1> visible ya estaba (spec 016). */}
      <header className="pagina_inscripcion_encabezado">
        <h1 className="pagina_inscripcion_titulo">Inscribir Alumnos</h1>
      </header>

      <section aria-labelledby={formId} className="pagina_inscripcion_seccion">
        <h2 id={formId} className="visually-hidden">Formulario de inscripcion</h2>
        <InscripcionForm
          errorGenerico={state.errorGenerico}
          errorEntidades={state.errorEntidades}
          cargaEntidades={state.cargaEntidades}
          referenciasCampos={referenciasCampos}
          listadoPlan={state.listadoPlan}
          busquedaAlumno={state.filtrosBusqueda.filtroBusquedaAlumno.busqueda ?? ""}
          plan={state.plan}
          handleCachearPlan={handleCachearPlan}
          listadoAlumno={state.listadoAlumno}
          alumno={state.alumno}
          handleCachearAlumno={handleCachearAlumno}
          inscribir={handleInscribir}
          cancelar={handleCancelar}
          handleCachearMetodoPago={handleCachearMetodoPago}
          handleTextAreaNotas={handleTextAreaNotas}
          notas={state.notas}
          enviando={state.enviando}
          listaMetodo={state.listadoMetodoPago}
          metodoPagoSeleccionado={state.cuenta}
        />
      </section>

      {state.etapaCajaInscripcion !== "formulario" && (
        <div className="modal-overlay-finanzas" role="presentation">
          <div
            ref={refDialog}
            className="modal-contenido-finanzas inscripcion_caja_modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={cajaDialogId}
          >
            <h2 id={cajaDialogId} className="visually-hidden">
              {state.etapaCajaInscripcion === "confirmacion" ? "Caja cerrada" : "Apertura de Caja"}
            </h2>
            {state.etapaCajaInscripcion === "confirmacion" ? (
              <section className="inscripcion_caja_confirmacion">
                <h3>La Caja está cerrada</h3>
                <p>Para completar esta inscripción es necesario abrir Caja. ¿Quieres abrirla ahora?</p>
                <div className="inscripcion_caja_acciones">
                  <Boton
                    texto="Volver al formulario"
                    logo="Cancel"
                    clase="cancelar"
                    type="button"
                    onClick={handleCancelarAperturaCaja}
                  />
                  <Boton
                    texto="Sí, abrir Caja"
                    logo="Go"
                    clase="agregar"
                    type="button"
                    onClick={handleConfirmarAperturaCaja}
                  />
                </div>
              </section>
            ) : (
              <AperturaCaja
                listadoCuentasActivas={cajaApertura.listadoCuentasActivas}
                aperturaDetalle={cajaApertura.aperturaDetalle}
                onChangeMontoDinamico={cachearMontoIniciales}
                onAbrirCaja={handleAbrirCajaInscripcion}
                onCancelar={handleCancelarAperturaCaja}
                enviado={cajaApertura.carga.aperturaCaja}
                cargandoCuentas={cajaApertura.carga.cuentasActivas}
                errorGenerico={cajaApertura.errorGenerico}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
