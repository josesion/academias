/**
 * Modal de inscripción rápida desde el panel principal.
 *
 * Abre el formulario de inscripción (`InscripcionForm`) sin navegar a otra
 * página. Al inscribir con éxito o cancelar, cierra el modal y refresca las
 * métricas del panel principal.
 *
 * Diferencia por rol:
 * - **Rol "basico"**: ve el formulario sin método de pago.
 * - **Rol "intermedio"**: ve el formulario completo con método de pago y notas.
 */

import { useId } from "react";
import { useModalAccesible } from "../../../hooks/useModalAccesible";
import { useInscripcionRapida } from "../../../hooks/Inscripciones/useInscripcionRapida";
import { InscripcionForm } from "../FormInscripcion/Inscripcion";
import { Boton } from "../../generales/Boton/Boton";
import { AperturaCaja } from "../../Caja/AperturaCaja/AperturaCaja";

import "./InscripcionRapida.css";

interface Props {
  /** Si el modal está abierto. */
  abierto: boolean;
  /** Se llama para cerrar el modal. */
  onCerrar: () => void;
  /** Se llama después de una inscripción exitosa para refrescar métricas. */
  onInscripcionExitosa?: () => void;
}

export const InscripcionRapida = ({
  abierto,
  onCerrar,
  onInscripcionExitosa,
}: Props) => {
  const { refDialog } = useModalAccesible({ abierto, onCerrar });
  const confirmacionId = useId();

  const {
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
  } = useInscripcionRapida({ onCerrar, onInscripcionExitosa });

  if (!abierto) return null;

  return (
    <div className="modal-overlay-finanzas" role="presentation">
      <div
        ref={refDialog}
        className="modal-contenido-finanzas inscripcion_rapida_modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="inscripcion-rapida-titulo"
      >
        <header className="modal_finanzas_header">
          <div className="libro_diario_titulo">
            <div className="libro_diario_titulo_texto">
              <h2 id="inscripcion-rapida-titulo">
                {state.etapaCajaInscripcion === "apertura"
                  ? "Apertura de Caja"
                  : state.etapaCajaInscripcion === "confirmacion"
                    ? "Caja cerrada"
                    : "Inscribir alumno"}
              </h2>
              <span>
                {state.etapaCajaInscripcion === "formulario"
                  ? "Contratación rápida de plan"
                  : "La inscripción conserva los datos seleccionados"}
              </span>
            </div>
          </div>
          <Boton
            clase="editar"
            logo="Cancel"
            texto="Cerrar"
            onClick={handleCancelar}
          />
        </header>

        {state.etapaCajaInscripcion === "formulario" ? (
          <InscripcionForm
            errorGenerico={state.errorGenerico}
            errorEntidades={state.errorEntidades}
            cargaEntidades={state.cargaEntidades}
            referenciasCampos={referenciasCampos}
            plan={state.plan}
            alumno={state.alumno}
            notas={state.notas}
            enviando={state.enviando}
            listadoPlan={state.listadoPlan}
            busquedaAlumno={state.filtrosBusqueda.filtroBusquedaAlumno.busqueda ?? ""}
            listadoAlumno={state.listadoAlumno}
            listaMetodo={state.listadoMetodoPago}
            metodoPagoSeleccionado={state.cuenta}
            handleCachearPlan={handleCachearPlan}
            handleCachearAlumno={handleCachearAlumno}
            handleCachearMetodoPago={handleCachearMetodoPago}
            handleTextAreaNotas={handleTextAreaNotas}
            inscribir={handleInscribir}
            cancelar={handleCancelar}
          />
        ) : state.etapaCajaInscripcion === "confirmacion" ? (
          <section className="inscripcion_caja_confirmacion" aria-labelledby={confirmacionId}>
            <h3 id={confirmacionId}>La Caja está cerrada</h3>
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
  );
};
