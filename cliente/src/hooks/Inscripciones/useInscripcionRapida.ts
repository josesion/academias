/**
 * Hook para inscripción rápida desde el panel principal (modal).
 *
 * Reutiliza toda la lógica de `useInscipcion` pero reemplaza la navegación
 * por callbacks: al inscribir con éxito cierra el modal y emite los canales
 * de actualización del panel principal. Al cancelar, solo cierra el modal.
 *
 * Diferencia por rol:
 * - **Rol "basico"**: inscribe sin método de pago (sin caja).
 * - **Rol "intermedio"**: inscribe con método de pago y registra movimiento de caja.
 */

import { useCallback, useContext, useMemo, useReducer, useRef } from "react";
import { RutasProtegidasContext } from "../../contexto/protectRutas";
import { useNotificaciones } from "../../contexto/notificaciones.context";
import { peticionComunicacion } from "../../utils/canalComunicacion";
import { fechaHoy, fechaVencimiento } from "../../utils/fecha";
import { InscripcionReducer, inicialState } from "../../reducers/inscripcionReducer";
import type { CampoInscripcion } from "../../reducers/inscripcionReducer";
import { initialStateMetricas, metricasReducer } from "../../reducers/metricasReducer";
import { useCajaBase } from "../caja/useCajaBase";
import { useEntidadesExternasCaja } from "../caja/useEntidadesExternasCaja";

import { InscripcionAlumno } from "./InscripcionAlumno";
import { InscripcionPlan } from "./InscripcionPlan";
import { InscripcionIDS } from "./InscropcionIDS";
import { InscripcionMetodoPago } from "./InscripcionMetodoPago";

import { listadoAlumnos, listadoAlumnoSinPag } from "../../servicio/alumnos.fetch";
import { listadoPlanesUsuarios, listadoPlaneSinPag } from "../../servicio/planes.usuarios";
import { incripcion } from "../../servicio/inscripciones.fetch";
import { registrarMovimientoCaja, obtenerIdCaja, abrirCaja, cerrarCaja, listadoTipoCuentas } from "../../servicio/caja.fetch";
import { buscarInscripcionCategoria } from "../../servicio/categoria.caja.fetch";
import { listadoCategoriaCaja } from "../../servicio/caja.fetch";
import { cuentasSesion } from "../../servicio/caja.fetch";

interface UseInscripcionRapidaProps {
  /** Se llama cuando se cierra el modal (éxito o cancelación). */
  onCerrar: () => void;
  /** Se llama después de una inscripción exitosa para refrescar métricas. */
  onInscripcionExitosa?: () => void;
}

export const useInscripcionRapida = ({
  onCerrar,
  onInscripcionExitosa,
}: UseInscripcionRapidaProps) => {
  const { rol } = useContext(RutasProtegidasContext);
  const { exito } = useNotificaciones();

  // Ref para evitar closures stale en los handlers asíncronos
  const onCerrarRef = useRef(onCerrar);
  const onInscripcionExitosaRef = useRef(onInscripcionExitosa);
  onCerrarRef.current = onCerrar;
  onInscripcionExitosaRef.current = onInscripcionExitosa;

  const config = useMemo(() => ({
    usuario: rol?.usuario || "Usuario",
    servicios: {
      listaAlumnosPaginado: listadoAlumnos,
      listaPlanPaginado: listadoPlanesUsuarios,
      listadoAlumnosBusqueda: listadoAlumnoSinPag,
      listadoPlanesBusqueda: listadoPlaneSinPag,
      listadoCategoriaCaja,
      listadoTipoCuentas,
      abrirCaja,
      cerrarCaja,
      metodoInscripcion: incripcion,
      registroMovimiento: registrarMovimientoCaja,
      inscripcionCategoriaCaja: buscarInscripcionCategoria,
      obtenerIdCaja,
      cuentasSesion,
    },
    paginacion: {
      pagina: 1,
      limite: 10,
      contadorPagina: 0,
    },
    inicialFiltroAlumno: {
      busqueda: "",
      dni: "",
      email: "",
      apellido: "",
    },
    inicialFiltroPlan: {
      descripcion: "",
    },
  }), [rol?.usuario]);

  const [, dispatchMetricas] = useReducer(metricasReducer, initialStateMetricas());

  const cajaApertura = useCajaBase({
    usuario: config.usuario,
    consultarCajaInicial: false,
    servicios: {
      abrirCaja: config.servicios.abrirCaja,
      cerrarCaja: config.servicios.cerrarCaja,
      obtenerIdCaja: config.servicios.obtenerIdCaja,
    },
  });
  const dispatchCaja = cajaApertura.dispatch;

  useEntidadesExternasCaja({
    servicios: {
      listadoTipoCuentas: config.servicios.listadoTipoCuentas,
      cuentasSesion: config.servicios.cuentasSesion,
    },
    state: cajaApertura.state,
    dispatch: cajaApertura.dispatch,
    enabled: rol?.tipo === "intermedio",
    cargarCuentasSesion: false,
  });

  const [state, dispatch] = useReducer(InscripcionReducer, inicialState({
    usuario: config.usuario,
    inicialFiltros: {
      inicialFiltroAlumno: config.inicialFiltroAlumno,
      inicialFiltroPlan: config.inicialFiltroPlan,
    },
    paginacion: config.paginacion,
  }));

  const planRef = useRef<HTMLInputElement>(null);
  const alumnoRef = useRef<HTMLInputElement>(null);
  const metodoPagoRef = useRef<HTMLSelectElement>(null);
  const referenciasCampos = { plan: planRef, alumno: alumnoRef, metodoPago: metodoPagoRef };

  /** Enfoca el campo de inscripción que requiere atención. */
  const enfocarCampo = useCallback((campo: CampoInscripcion) => {
    if (campo === "plan") planRef.current?.focus();
    else if (campo === "alumno") alumnoRef.current?.focus();
    else metodoPagoRef.current?.focus();
  }, []);

  // ─────────────────────────────
  // INFO ALUMNOS
  // ─────────────────────────────
  const alumno = InscripcionAlumno({
    servicios: {
      listaAlumnosPaginado: config.servicios.listaAlumnosPaginado,
      listadoAlumnosBusqueda: config.servicios.listadoAlumnosBusqueda,
    },
    state,
    dispatch,
  });

  // ─────────────────────────────
  // INFO PLANES
  // ─────────────────────────────
  const plan = InscripcionPlan({
    servicios: {
      listaPlanPaginado: config.servicios.listaPlanPaginado,
      listadoPlanesBusqueda: config.servicios.listadoPlanesBusqueda,
    },
    state,
    dispatch,
  });

  // ─────────────────────────────
  // INFO METODOS DE PAGO
  // ─────────────────────────────
  const metodoPago = InscripcionMetodoPago({
    servicios: {
      listadoTipoCuentas: config.servicios.listadoTipoCuentas,
    },
    dispatch,
  });

  // ─────────────────────────────
  // INFO DE LOS IDS POR DEFECTO
  // ─────────────────────────────
  InscripcionIDS({
    servicios: {
      inscripcionCategoriaCaja: config.servicios.inscripcionCategoriaCaja,
    },
    dispatch,
  });

  const resetFormulario = useCallback(() => {
    dispatch({ type: "RESET_FILTRO_ALUMNO" });
    dispatch({ type: "RESET_FILTRO_PLAN" });
    dispatch({ type: "SET_PLAN", payload: null });
    dispatch({ type: "SET_ALUMNO", payload: null });
    dispatch({ type: "SET_NOTAS", payload: "" });
    dispatch({ type: "SET_ERROR_GENERICO", payload: null });
    dispatch({ type: "RESET_ERROR_ENTIDAD" });
    dispatch({ type: "SET_ETAPA_CAJA_INSCRIPCION", payload: "formulario" });
    dispatch({ type: "SET_ESTADO_CONSULTA_CAJA", payload: "sin_consultar" });
  }, [dispatch]);

  const handleConfirmarAperturaCaja = () => {
    dispatch({ type: "SET_ERROR_GENERICO", payload: null });
    dispatch({ type: "SET_ETAPA_CAJA_INSCRIPCION", payload: "apertura" });
  };

  const handleCancelarAperturaCaja = () => {
    cajaApertura.dispatch({ type: "SET_ERROR", payload: null });
    dispatch({ type: "SET_ETAPA_CAJA_INSCRIPCION", payload: "formulario" });
  };

  const handleAbrirCajaInscripcion = async () => {
    const cajaState = cajaApertura.state;

    if (cajaState.carga.cuentasActivas) return;

    if (!cajaState.listadoCuentasActivas.length || !cajaState.aperturaDetalle?.length) {
      cajaApertura.dispatch({
        type: "SET_ERROR",
        payload: "No hay cuentas de pago activas para abrir Caja.",
      });
      return;
    }

    cajaApertura.dispatch({ type: "SET_ERROR", payload: null });
    const idCajaApertura = await cajaApertura.handleAbrirCaja();
    if (idCajaApertura === null) return;

    cajaApertura.dispatch({ type: "CARGA_MOVIEMENTO_APERTURA", payload: true });
    let idCajaActual = idCajaApertura;
    try {
      const cajaConsultada = await config.servicios.obtenerIdCaja();
      if (!cajaConsultada.error && cajaConsultada.code === "ID_CAJA_OK") {
        idCajaActual = cajaConsultada.data.id_caja;
      }
    } catch {
      // El identificador devuelto al abrir Caja permite continuar si falla el refresco.
    } finally {
      cajaApertura.dispatch({ type: "CARGA_MOVIEMENTO_APERTURA", payload: false });
    }

    dispatch({
      type: "SET_MOVIMIENTOS_IDS",
      payload: {
        id_caja: idCajaActual,
        id_categoria: state.detalleMovimientoIds.id_categoria,
      },
    });
    dispatch({ type: "SET_ESTADO_CONSULTA_CAJA", payload: "abierta" });
    dispatch({ type: "SET_ETAPA_CAJA_INSCRIPCION", payload: "formulario" });
  };

  /**
   * Maneja la inscripción exitosa: emite los canales de actualización,
   * resetea el formulario y cierra el modal (sin navegar).
   */
  const handleExitoInscripcion = useCallback(() => {
    exito("La inscripción se realizó correctamente.", {
      titulo: "Inscripción exitosa",
    });

    // Notifica al módulo de caja para que actualice su listado de movimientos
    peticionComunicacion({
      nombreCanal: "canal_inscripcion_caja",
      mensaje: "actualizar",
      error: "SET_ERROR_CANAL",
      dispatchError: dispatchCaja,
    });

    // Refresca el panel principal para recalcular métricas
    peticionComunicacion({
      nombreCanal: "canal_actualizar_metricas_principal",
      mensaje: "ACTUALIZAR_PANEL_PRINCIPAL",
      dispatchError: dispatchMetricas,
      error: "SET_ERROR_METRICAS_TARJETAS",
    });

    // Actualiza los registros del historial
    peticionComunicacion({
      nombreCanal: "canal_actualizar_metricas_historial",
      mensaje: "ACTUALIZAR_HISTORIAL",
      dispatchError: dispatchMetricas,
      error: "SET_ERROR_HISTORIAL",
    });

    resetFormulario();
    dispatch({ type: "MODAL_INSCRIPCION", payload: false });
    dispatch({ type: "ACTUALIZAR_INSCRIPCION" });

    // Callbacks externos
    onInscripcionExitosaRef.current?.();
    onCerrarRef.current();
  }, [dispatch, dispatchCaja, dispatchMetricas, resetFormulario, exito]);

  const handleInscribir = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();

      const esIntermedio = rol?.tipo === "intermedio";
      const errores: Record<CampoInscripcion, string | null> = {
        plan: state.plan === null ? "Selecciona un plan." : null,
        alumno: state.alumno === null ? "Selecciona un alumno." : null,
        metodoPago: null,
      };

      Object.entries(errores).forEach(([entidad, mensaje]) => {
        dispatch({
          type: "SET_ERROR_ENTIDAD",
          payload: { entidad: entidad as CampoInscripcion, mensaje },
        });
      });

      const primerCampoInvalido = (["plan", "alumno"] as const)
        .find((campo) => errores[campo] !== null);

      if (primerCampoInvalido) {
        dispatch({ type: "SET_ERROR_GENERICO", payload: null });
        enfocarCampo(primerCampoInvalido);
        return;
      }

      const alumnoSeleccionado = state.alumno;
      const planSeleccionado = state.plan;
      if (alumnoSeleccionado === null || planSeleccionado === null) return;

      dispatch({ type: "SET_ERROR_GENERICO", payload: null });
      dispatch({ type: "INICIAR_OPERACION_INSCRIPCION" });

      let idCajaActual = state.detalleMovimientoIds.id_caja;
      try {
        if (esIntermedio) {
          dispatch({ type: "SET_ESTADO_CONSULTA_CAJA", payload: "consultando" });
          let cajaConsultada: Awaited<ReturnType<typeof obtenerIdCaja>>;
          try {
            cajaConsultada = await config.servicios.obtenerIdCaja();
          } catch {
            dispatch({ type: "SET_ESTADO_CONSULTA_CAJA", payload: "error" });
            dispatch({
              type: "SET_ERROR_GENERICO",
              payload: "No se pudo consultar el estado de Caja. Intenta nuevamente.",
            });
            return;
          }

          if (!cajaConsultada.error && cajaConsultada.code === "ID_CAJA_OK") {
            idCajaActual = cajaConsultada.data.id_caja;
            dispatch({
              type: "SET_MOVIMIENTOS_IDS",
              payload: {
                id_caja: idCajaActual,
                id_categoria: state.detalleMovimientoIds.id_categoria,
              },
            });
            dispatch({ type: "SET_ESTADO_CONSULTA_CAJA", payload: "abierta" });
          } else {
            dispatch({
              type: "SET_ERROR_ENTIDAD",
              payload: { entidad: "metodoPago", mensaje: null },
            });
            dispatch({ type: "SET_ESTADO_CONSULTA_CAJA", payload: "cerrada" });
            dispatch({ type: "SET_ETAPA_CAJA_INSCRIPCION", payload: "confirmacion" });
            return;
          }

          if (state.cuenta === null) {
            dispatch({
              type: "SET_ERROR_ENTIDAD",
              payload: { entidad: "metodoPago", mensaje: "Selecciona un método de pago." },
            });
            enfocarCampo("metodoPago");
            return;
          }
        }

        await new Promise((resolve) => setTimeout(resolve, 600));
        const servicioApiFetch = config.servicios.metodoInscripcion;

        // Usar DNI si existe, sino usar email como identificador del alumno
        const dniAlumno = alumnoSeleccionado.Dni
            ? Number(alumnoSeleccionado.Dni)
            : undefined;
        const emailAlumno = alumnoSeleccionado.email || undefined;

        const datosInscpDetalle = {
          id_plan: planSeleccionado.id,
          dni_alumno: dniAlumno,
          email_alumno: emailAlumno,
          fecha_inicio: fechaHoy(),
          fecha_fin: fechaVencimiento(planSeleccionado.meses),
          monto: Number(planSeleccionado.monto),
          meses_asignados_inscritos: planSeleccionado.meses,
          clases_asignadas_inscritas: planSeleccionado.clases,
          id_caja: idCajaActual,
          id_categoria: state.detalleMovimientoIds.id_categoria,
          id_cuenta: state.cuenta,
          descripcion: state.notas,
        };

        const subcripcionInsc = await servicioApiFetch(datosInscpDetalle);

        if (subcripcionInsc.code === "INSCRIPCION_EXITOSA") {
          handleExitoInscripcion();
        } else {
          dispatch({ type: "SET_ERROR_GENERICO", payload: subcripcionInsc.message });
        }
      } catch {
        dispatch({ type: "SET_ERROR_GENERICO", payload: "Error en conexion, intente nuevamente" });
      } finally {
        dispatch({ type: "FINALIZAR_OPERACION_INSCRIPCION" });
      }
    },
    [rol, state, config, dispatch, enfocarCampo, handleExitoInscripcion],
  );

  /**
   * Cancela la inscripción: resetea el formulario y cierra el modal (sin navegar).
   */
  const handleCancelar = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      dispatch({ type: "SET_ERROR_GENERICO", payload: null });
      dispatch({ type: "MODAL_INSCRIPCION", payload: false });
      resetFormulario();
      onCerrarRef.current();
    },
    [dispatch, resetFormulario],
  );

  return {
    handleCachearPlan: plan.handleCachearPlan,
    handleCachearAlumno: alumno.handleCachearAlumno,
    handleCachearMetodoPago: metodoPago.handleCachearMetodoPago,
    handleTextAreaNotas: metodoPago.handleTextAreaNotas,

    handleInscribir,
    referenciasCampos,
    handleCancelar,
    handleConfirmarAperturaCaja,
    handleCancelarAperturaCaja,
    handleAbrirCajaInscripcion,
    cachearMontoIniciales: cajaApertura.cachearMontoIniciales,
    cajaApertura: cajaApertura.state,

    state,
  };
};
