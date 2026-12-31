import {  useEffect, useReducer, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { ListadoInscripcionReducer, inicialState } from "../../reducers/ListadoInscripcion";
import { cajaReducer, initialState } from "../../reducers/cajaReducers";
import { initialStateMetricas, metricasReducer } from "../../reducers/metricasReducer";

import { peticiones } from "../../utils/peticiones";
import { peticionComunicacion } from "../../utils/canalComunicacion";
import { useActualizarAlEnfocar } from "../../utils/useActulizarFocus";


import { type FiltroBusqueda } from "../../tipadosTs/inscripciones"; 
import { type PaginacionProps } from "../../tipadosTs/genericos";


type ServicioCrud = (data: any, signal?: AbortSignal) => Promise<any>;

interface InscripcionConfig{
     usuario    : string,

    servicios : {
        listado : ServicioCrud,
        anulacion : ServicioCrud,
        listadoCuentas : ServicioCrud
    },

    estados: string[] ; 
    inputsFiltros: any[];
    inicialFiltros : any;
    paginacion :  PaginacionProps
};

interface RetornoListadoCuentas {
    id_cuenta : number,
    nombre_cuenta  : string,
    tipo_cuenta : string
};


export const useListaInscripcionLogica = ( config : InscripcionConfig ) => {
 
    const irA = useNavigate();   

    const [ sateMetrica, disparchMetricas] = useReducer( metricasReducer, initialStateMetricas());

    const [ stateCaja , dispatchCaja] = useReducer( cajaReducer, initialState({
        usuario    : config.usuario,
    }));

    const [ state , dispatch] = useReducer(ListadoInscripcionReducer, inicialState({
        inicialFiltrosBusqueda : config.inicialFiltros,
        paginacion : config.paginacion,

    }));  

    const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
    const filtroPanelRef = useRef<HTMLDivElement>(null);
    const lengüetaRef = useRef<HTMLButtonElement>(null);
    const omitirFocoAlPrepararAyuda = useRef(false);

    useEffect(() => {
        if (filtrosAbiertos && filtroPanelRef.current) {
            if (omitirFocoAlPrepararAyuda.current) {
                omitirFocoAlPrepararAyuda.current = false;
                return;
            }
            const timeout = setTimeout(() => {
                const focusable = filtroPanelRef.current?.querySelector<HTMLElement>(
                    'input, select, button, [tabindex]:not([tabindex="-1"])'
                );
                focusable?.focus();
            }, 350);
            return () => clearTimeout(timeout);
        }

        lengüetaRef.current?.focus();
    }, [filtrosAbiertos]);

    /** Alterna la apertura del panel de filtros de inscripciones. */
    const handleToggleFiltros = () => setFiltrosAbiertos((prev) => !prev);

    /** Abre los filtros para un paso de ayuda sin cambiar el foco del usuario. */
    const prepararFiltrosAyuda = () => {
        if (filtrosAbiertos) return;
        omitirFocoAlPrepararAyuda.current = true;
        setFiltrosAbiertos(true);
    };


    const abrirInscribir = () =>{
        irA("/inscrip_page");
    };

////////////////////////////////////////////////////////////////////////////////
//
//  SECCION PARA LOS FILTROS DE BUSQUEDA 
//
///////////////////////////////////////////////////////////////////////////////



//--------------------- HANDLES FILTROS PAGINACION ---------------------------------
    const handlePaginaCambiada = (pagina: number) => {

        dispatch({ type : "SET_FILTRO_DATA" , payload : {
            ...state.filtroData,
            pagina : pagina
        }})
    };



//--------------------- HANDLES FILTROS BUSQUEDA ---------------------------------   
    const handleChangaValue = (event: React.ChangeEvent<HTMLInputElement>) => {

        dispatch({ type : "SET_FILTRO_DATA" , payload :  {
            ...state.filtroData,
             [event.target.name] : event.target.value,
             pagina : 1
        }})


    };
    const handleChangeEstado = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const nuevoEstado = event.target.value as FiltroBusqueda['estado']; 

         dispatch({ type : "SET_FILTRO_DATA" , payload :  {
             ...state.filtroData,
             estado : nuevoEstado ,
             pagina : 1
         }})

    };

    const handleChangeFechaDesde = ( event: React.ChangeEvent<HTMLInputElement>) => {
  
        dispatch({ type : "SET_FILTRO_DATA" , payload : {
            ...state.filtroData,
            fecha_desde : event.target.value,
            pagina : 1
        }})        
    };
    const handleChangeFechaHasta = ( event: React.ChangeEvent<HTMLInputElement>) => {

        dispatch({ type : "SET_FILTRO_DATA" , payload : {
            ...state.filtroData,
            fecha_hasta : event.target.value,
            pagina : 1
        }})
    };    

////////////////////////////////////////////////////////////////////////////////
//
//  Anular la inscripcion
//
/////////////////////////////////////////////////////////////////////////////// 


const manejarSeleccionInscripcion = ( 
    id: number,
    metodo_pago: string,
    monto_pagado: string,
    nombre_completo: string,
    clases_totales: number,
    clases_tomadas: number,
    dni_alumno: number,
    vigencia: string,
    estado : string,
) => {

 if (!id) {  
     dispatch({ type : "SET_FORMATEAR_ANULACION" });
 }else{

    dispatch({ type : "SET_INFO_DETALLE", payload : {
        metodo_pago_descrip : String(metodo_pago),
        monto_pagado :  monto_pagado,
        nombre_completo : nombre_completo,
        dni_alumno : dni_alumno,
        clases_totales : clases_totales,
        clases_tomadas : clases_tomadas, 
        vigencia: vigencia ,
        estado : estado      
    }});

 };
    dispatch({ type : "SET_INFO_ANULAR", payload : {
        ...state.dataAnularInscripcion,
        idInscripcion : id , 
        modalAnular : true , 
        metodo_pago : metodo_pago,
        monto_pagado : monto_pagado,
        texto : `Se anulara la inscripcion de : ${id},
                 metodo de pago : ${metodo_pago} `       
    }});
 
};


const handleCancelarAnulacion = () =>{
    //setearDataosAnulacion();
    dispatch({ type : "SET_FORMATEAR_ANULACION"});
};

const handleCachearMetodoPago = (e: React.ChangeEvent<HTMLSelectElement>) =>{
   
    if ( e.target.value){
        dispatch({ 
            type: "SET_CACHEAR_METODO_PAGO", 
            payload: { 
                listoAnular: true, 
                dataAnularInscripcion: {
                    ...state.dataAnularInscripcion,
                    id_cuenta: Number(e.target.value)
                }
            }
        });
    }else{
        dispatch({ 
            type: "SET_CACHEAR_METODO_PAGO", 
            payload: { 
                listoAnular: false, 
                dataAnularInscripcion: {
                    ...state.dataAnularInscripcion,
                    id_cuenta: null
                }
            }
        });
    }
}; 



const handleAnularInscripcion = async () =>{


    if ( state.listoAnular === false ) {
        dispatch({ type : "SET_ERROR_ANULAR", payload : "Seleccione metodo de pago" });
        return;
    };

    dispatch({ type : "SET_ERROR_ANULAR", payload : null });
    dispatch({ type : "SET_ANULAR_CARGAR", payload : { ...state.dataAnularInscripcion, carga : true} });

    try {
       
       const servicioApiFetch  = config.servicios.anulacion;
       const respuestaAnulacion = await  servicioApiFetch({
            id_inscripcion : state.dataAnularInscripcion.idInscripcion as number,
            id_cuenta : state.dataAnularInscripcion.id_cuenta
       }); 
       

       if (respuestaAnulacion.code === "TRANSACCION_EXITOSA_ANULACION_INSCRIPCION"){    
        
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
                dispatchError : disparchMetricas,
                error : 'SET_ERROR_METRICAS_TARJETAS',
            });      

            // Actualiza los registros del historial para reflejar la nueva actividad generada
            peticionComunicacion({
                nombreCanal : "canal_actualizar_metricas_historial",
                mensaje : "ACTUALIZAR_HISTORIAL",
                dispatchError : disparchMetricas,
                error : 'SET_ERROR_HISTORIAL'
            });


            await new Promise(resolve => setTimeout(resolve, 600));
            dispatch({ type : "SET_ACTUALIZAR_LISTADO"});
            dispatch({ type : "SET_FORMATEAR_ANULACION" });
       }else{
             dispatch({ type : "SET_ERROR_ANULAR", payload : respuestaAnulacion.message });
       };

    }catch ( error) {
       dispatch({ type : "SET_ERROR_ANULAR", payload  : "Ocurrió un error inesperado al anular la inscripción." });
    }finally{
       dispatch({ type : "SET_ANULAR_CARGAR", payload : { ...state.dataAnularInscripcion, carga : false} });
    };
};

//////////////////////////////////////////////////////////////////////////////////

////////////////////////////////////////////////////////////////////////////////
//
//  LISTADO DE INSCRIPCIONES 
//
///////////////////////////////////////////////////////////////////////////////    

// Listado de isncriopciones --------------------------------------------------
useEffect( () =>{
 
    const {controlador , signal , timeoutId} = peticiones({
        tiempo : 5,
        setErrorGenerico : (mensaje) => dispatch({ type: 'SET_ERROR_GENERICO', payload: mensaje }),

        setCarga : ( estado ) => dispatch({ type: 'SET_CARGA', payload: estado })
    }); 
    
const listadoInscrip = async () => {
      dispatch({ type : "SET_ERROR_GENERICO", payload : null });
      dispatch({ type : "SET_CARGA" , payload : true});
    try {
        const servcioListado = config.servicios.listado;    
        const listadoRespuesta = await servcioListado(state.filtroData, signal);

        if (signal.aborted || listadoRespuesta?.code === "REQUEST_ABORTED") return;

        if (listadoRespuesta?.error === true) {
            if (String(listadoRespuesta.code || "").startsWith("NO_ACTIVE_")) {
                dispatch({ type : "SET_LISTADO_INSCRIPCION", payload : [] });
                dispatch({ type : "SET_ERROR_GENERICO", payload : null });
                dispatch({ type : "SET_BARRA_PAGINACION", payload : {
                    ...state.barraPaginacion,
                    pagina : 1
                }});
                return;
            }

            dispatch({
                type : "SET_ERROR_GENERICO",
                payload : listadoRespuesta.message || "No se pudo cargar el historial de inscripciones."
            });
            return;
        }

        if (listadoRespuesta?.error !== false || !Array.isArray(listadoRespuesta.data)) {
            dispatch({
                type : "SET_ERROR_GENERICO",
                payload : "La respuesta del historial de inscripciones no es válida."
            });
            return;
        }

        dispatch({ type : "SET_LISTADO_INSCRIPCION", payload : listadoRespuesta.data });
        if (listadoRespuesta.paginacion) {
            dispatch({ type : "SET_BARRA_PAGINACION", payload : listadoRespuesta.paginacion });
        }

    } catch (error: unknown) {
        if (signal.aborted || (error instanceof Error && error.name === "AbortError")) return;

        dispatch({
            type : "SET_ERROR_GENERICO",
            payload : error instanceof Error
                ? error.message
                : "Ocurrió un error inesperado al cargar el listado."
        });
    } finally {
        clearTimeout(timeoutId);
        if (!signal.aborted) {
            dispatch({ type : "SET_CARGA" , payload : false});
        }
    }        
};

    listadoInscrip();

    return () => {
        clearTimeout( timeoutId );
        controlador.abort();
    };    
},[ state.filtroData, state.actualizarListado]);



useEffect( ()=> {
    const controller = new AbortController();
    let vigente = true;

    dispatch({ type : "SET_CARGA_CUENTAS", payload : true });
    dispatch({ type : "SET_ERROR_CUENTAS", payload : null });

    const listadoMetodosPago = async() =>{
        const data = { estado : "activos"}
        const servicioApifetch = config.servicios.listadoCuentas;

        try {
            const listaCuentasResult = await servicioApifetch( data, controller.signal );
            if (!vigente || controller.signal.aborted || listaCuentasResult?.code === "REQUEST_ABORTED") return;

            if (listaCuentasResult?.error === false
                && listaCuentasResult.code === "LISTA_TIPOS_CUENTAS_OK"
                && Array.isArray(listaCuentasResult.data)) {
                const listadoRefacto = listaCuentasResult.data.map((item : RetornoListadoCuentas) => ({
                    id_cuenta: item.id_cuenta,
                    nombre_cuenta: `${item.nombre_cuenta} : (${item.tipo_cuenta})`
                }));
                dispatch({ type : "SET_LISTADO_CUENTAS", payload : listadoRefacto });
            } else if (listaCuentasResult?.error === true
                && String(listaCuentasResult.code || "").startsWith("NO_ACTIVE_")) {
                dispatch({ type : "SET_LISTADO_CUENTAS", payload : [] });
            } else {
                dispatch({ type : "SET_LISTADO_CUENTAS", payload : [] });
                dispatch({
                    type : "SET_ERROR_CUENTAS",
                    payload : listaCuentasResult?.message || "No se pudieron cargar las cuentas y métodos de pago."
                });
            }
        } catch (error: unknown) {
            if (!vigente || controller.signal.aborted) return;
            dispatch({ type : "SET_LISTADO_CUENTAS", payload : [] });
            dispatch({
                type : "SET_ERROR_CUENTAS",
                payload : error instanceof Error
                    ? error.message
                    : "Ocurrió un error inesperado al cargar las cuentas y métodos de pago."
            });
        } finally {
            if (vigente && !controller.signal.aborted) {
                dispatch({ type : "SET_CARGA_CUENTAS", payload : false });
            }
        }
    };      

    listadoMetodosPago();

    return () => {
        vigente = false;
        controller.abort();
    };

}, [] );

     useActualizarAlEnfocar({ dispatchActualizar : dispatch, accion : "SET_ACTUALIZAR_LISTADO"});

    return{
        //carga,
        state,
        filtrosAbiertos,
        filtroPanelRef,
        lengüetaRef,
        handleToggleFiltros,
        prepararFiltrosAyuda,
    //--- EXPORT DE FILTROS DE BUSQUEDA ----   
        inputsFiltro: config.inputsFiltros,
        estado : config.estados,
        handleChangaValue,
        handleChangeEstado,
        handleChangeFechaDesde,
        handleChangeFechaHasta,
        handlePaginaCambiada,   
    //-------------------------------------      
        abrirInscribir,
    //-------------------------------------  
        manejarSeleccionInscripcion,
        handleCancelarAnulacion,
        handleAnularInscripcion,
        handleCachearMetodoPago,
    };
};