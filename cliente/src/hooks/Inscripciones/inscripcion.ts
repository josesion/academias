

import { useReducer, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { RutasProtegidasContext } from "../../contexto/protectRutas";
import { useNotificaciones } from "../../contexto/notificaciones.context";
//hooks
import { peticionComunicacion } from "../../utils/canalComunicacion";
import { fechaHoy, fechaVencimiento } from "../../utils/fecha";
import { InscripcionReducer, inicialState} from "../../reducers/inscripcionReducer";
import type { CampoInscripcion } from "../../reducers/inscripcionReducer";
import { initialStateMetricas, metricasReducer } from "../../reducers/metricasReducer";
import { useCajaBase } from "../caja/useCajaBase";
import { useEntidadesExternasCaja } from "../caja/useEntidadesExternasCaja";

import { InscripcionAlumno } from "./InscripcionAlumno";
import { InscripcionPlan } from "./InscripcionPlan";
import { InscripcionIDS } from "./InscropcionIDS";
import { InscripcionMetodoPago } from "./InscripcionMetodoPago";

// Typados 
import {type PaginacionProps } from "../../tipadosTs/genericos";
import type { ApiResponse } from "../../utils/apiFetch";



/**
 * @typedef {function(data: any, signal?: AbortSignal): Promise<any>} ServicioCrud
 * Define el contrato para las funciones de servicio CRUD (asíncronas).
 */
type ServicioCrud = (data: any, signal?: AbortSignal) => Promise<any>;


interface InscripcionConfig {

    usuario    : string, 

    servicios :{
        listaAlumnosPaginado : ServicioCrud,
        listaPlanPaginado    : ServicioCrud,

        listadoAlumnosBusqueda : ServicioCrud,
        listadoPlanesBusqueda  : ServicioCrud,
        listadoCategoriaCaja     : ServicioCrud,    
        listadoTipoCuentas : ServicioCrud,
        abrirCaja : ServicioCrud,
        cerrarCaja : ServicioCrud,

        metodoInscripcion   : ServicioCrud,
        registroMovimiento  : ServicioCrud,

        inscripcionCategoriaCaja : ServicioCrud,  
        obtenerIdCaja : () => Promise<ApiResponse<{ id_caja: number }>>,

        cuentasSesion : ServicioCrud,
    },
    paginacion : PaginacionProps,

    inicialFiltroAlumno : { busqueda: string, email?: string, apellido?: string},
    inicialFiltroPlan   : { descripcion : string }
};


export const useInscipcion =( config : InscripcionConfig) =>{
     
    const navegar = useNavigate();
    const { rol } = useContext( RutasProtegidasContext ); 
    const { exito } = useNotificaciones();


    const [, dispatchMetricas] = useReducer( metricasReducer, initialStateMetricas());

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


     const [ state , dispatch] = useReducer( InscripcionReducer, inicialState({

            usuario    : config.usuario,

            inicialFiltros :  {
                inicialFiltroAlumno : config.inicialFiltroAlumno,
                inicialFiltroPlan : config.inicialFiltroPlan
            },

            paginacion : config.paginacion
     }));

    const referenciasCampos = {
        plan: useRef<HTMLInputElement>(null),
        alumno: useRef<HTMLInputElement>(null),
        metodoPago: useRef<HTMLSelectElement>(null),
    };

    /** Enfoca el campo de inscripción que requiere atención. */
    const enfocarCampo = (campo: CampoInscripcion) => {
        referenciasCampos[campo].current?.focus();
    };

    // ─────────────────────────────
    // INFO ALUMNOS
    // ─────────────────────────────         
     const alumno = InscripcionAlumno({
        servicios : {
            listaAlumnosPaginado : config.servicios.listaAlumnosPaginado,
            listadoAlumnosBusqueda : config.servicios.listadoAlumnosBusqueda
        },
        state : state,
        dispatch : dispatch
     });

    // ─────────────────────────────
    // INFO PLANES
    // ───────────────────────────── 
    const plan = InscripcionPlan({
        servicios : {
            listaPlanPaginado : config.servicios.listaPlanPaginado,
            listadoPlanesBusqueda : config.servicios.listadoPlanesBusqueda
        },
        state : state,
        dispatch : dispatch        
    }); 

    // ─────────────────────────────
    // INFO METODOS DE PAGO
    // ───────────────────────────── 
    const metedoPago = InscripcionMetodoPago({
        servicios : {
            listadoTipoCuentas : config.servicios.listadoTipoCuentas,
        },
        dispatch : dispatch         
    });

    // ─────────────────────────────
    // INFO DE LOS IDS POR DEFECTO
    // ───────────────────────────── 
    InscripcionIDS({
        servicios : {
            inscripcionCategoriaCaja : config.servicios.inscripcionCategoriaCaja,
        },
        dispatch : dispatch         
    });

    const resetFormulario = () => {

        dispatch({type : "RESET_FILTRO_ALUMNO"})

        dispatch({type : "RESET_FILTRO_PLAN"});

        dispatch({ type : "SET_PLAN" , payload : null});
   
        dispatch({ type : "SET_ALUMNO" , payload : null});  
    
        dispatch({type : "SET_NOTAS" , payload : ""});

        dispatch( { type : "SET_ERROR_GENERICO" , payload : null});
        dispatch({ type: "RESET_ERROR_ENTIDAD" });
        dispatch({ type: "SET_ETAPA_CAJA_INSCRIPCION", payload: "formulario" });
        dispatch({ type: "SET_ESTADO_CONSULTA_CAJA", payload: "sin_consultar" });
  
    };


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


/** Valida el formulario y envía la inscripción al backend. */
const handleInscribir = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        const esIntermedio = rol?.tipo === "intermedio";
        const alumnoSeleccionado = state.alumno;
        const planSeleccionado = state.plan;
        const errores: Record<CampoInscripcion, string | null> = {
            plan: planSeleccionado === null ? "Selecciona un plan." : null,
            alumno: alumnoSeleccionado === null ? "Selecciona un alumno." : null,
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

        if (alumnoSeleccionado === null || planSeleccionado === null) return;

        dispatch({ type: "SET_ERROR_GENERICO", payload: null });
        dispatch({type : "INICIAR_OPERACION_INSCRIPCION"});

        let idCajaActual = state.detalleMovimientoIds.id_caja;
        try{
                if (esIntermedio) {
                    dispatch({ type: "SET_ESTADO_CONSULTA_CAJA", payload: "consultando" });
                    let cajaConsultada;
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

                await new Promise(resolve => setTimeout(resolve, 600));
                // se carga el servicio de incripcion 
                const servicioApiFetch = config.servicios.metodoInscripcion;
                
                // Usar DNI si existe, sino usar email como identificador del alumno
                const dniAlumno = alumnoSeleccionado.Dni
                    ? Number(alumnoSeleccionado.Dni)
                    : undefined;
                const emailAlumno = alumnoSeleccionado.email || undefined;

                const datosInscpDetalle = {
                    //id_escuela : state.inscripcionData.id_escuela,
                    id_plan    : planSeleccionado.id,
                    dni_alumno : dniAlumno,
                    email_alumno: emailAlumno,
                    fecha_inicio :fechaHoy(),
                    fecha_fin    : fechaVencimiento(planSeleccionado.meses),
                    monto  : Number(planSeleccionado.monto),
                    meses_asignados_inscritos : planSeleccionado.meses,
                    clases_asignadas_inscritas : planSeleccionado.clases,

                    id_caja : idCajaActual,
                    id_categoria : state.detalleMovimientoIds.id_categoria,
                    id_cuenta : state.cuenta , // aca iria el ID del metodo de pago 
                    //id_usuario : state.inscripcionData.id_usuario,    
                    descripcion : state.notas, 
                };

                const subcripcionInsc = await servicioApiFetch( datosInscpDetalle );
                    
                if ( subcripcionInsc.code === "INSCRIPCION_EXITOSA" ){
                    exito("La inscripción se realizó correctamente.", {
                        titulo: "Inscripción exitosa",
                    });

                    // Notifica al módulo de caja para que actualice su listado de movimientos tras la inscripción
                    peticionComunicacion({
                        nombreCanal : "canal_inscripcion_caja",
                        mensaje : "actualizar",
                        error : 'SET_ERROR_CANAL',
                        dispatchError : dispatchCaja 
                    });

                    // Refresca el panel principal para recalcular métricas y tarjetas afectadas
                    peticionComunicacion({
                        nombreCanal : "canal_actualizar_metricas_principal",
                        mensaje : "ACTUALIZAR_PANEL_PRINCIPAL",
                        dispatchError : dispatchMetricas,
                        error : 'SET_ERROR_METRICAS_TARJETAS',
                    });      

                    // Actualiza los registros del historial para reflejar la nueva actividad generada
                    peticionComunicacion({
                        nombreCanal : "canal_actualizar_metricas_historial",
                        mensaje : "ACTUALIZAR_HISTORIAL",
                        dispatchError : dispatchMetricas,
                        error : 'SET_ERROR_HISTORIAL'
                    });

                    resetFormulario();
                    dispatch({type : "MODAL_INSCRIPCION", payload : false});     
                    dispatch({type : "ACTUALIZAR_INSCRIPCION"});
                    navegar("/list_inscrip");              
                }else{
                   return dispatch({type : "SET_ERROR_GENERICO", payload : subcripcionInsc.message});
                }
        }catch{
            dispatch({ type : "SET_ERROR_GENERICO", payload : "Error en conexion, intente nuevamente"})
        }finally{
            dispatch({type : "FINALIZAR_OPERACION_INSCRIPCION"});
        };  
};


const handleCancelar = (e : React.MouseEvent<HTMLButtonElement>) =>{
    e.preventDefault();
    dispatch( { type : "SET_ERROR_GENERICO" , payload : null});
    dispatch({type : "MODAL_INSCRIPCION", payload : false});        
    resetFormulario();
    navegar("/list_inscrip");// mando a la pagina princcipal para la inscripcion
};

    return{

        handleCachearPlan : plan.handleCachearPlan,
        handleCachearAlumno : alumno.handleCachearAlumno,
        handleCachearMetodoPago : metedoPago.handleCachearMetodoPago,
        handleTextAreaNotas : metedoPago.handleTextAreaNotas,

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