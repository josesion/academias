
import { useEffect } from "react";
//hooks
import { peticiones } from "../../utils/peticiones";
//Reducer
import type { InscripcionTipado, InscripcionAcciones } from "../../reducers/inscripcionReducer";
import type { listadoPlanesUsuarios, listadoPlaneSinPag } from "../../servicio/planes.usuarios";

interface PlanesInscripciones {

     servicios :{
        listaPlanPaginado      : typeof listadoPlanesUsuarios,
        listadoPlanesBusqueda  : typeof listadoPlaneSinPag,
     },
     state : InscripcionTipado,
     dispatch :  React.Dispatch<InscripcionAcciones>;
};


/** Coordina la búsqueda y selección de planes para la inscripción. */
export const InscripcionPlan = ( config : PlanesInscripciones) => {

    const { state, dispatch} = config;
    const { listaPlanPaginado, listadoPlanesBusqueda } = config.servicios;


    // ──────────────────────────────────────────────────────────────
    // FUNCION para obtener los datos del plan q se clikea
    // ────────────────────────────────────────────────────────────── 
     /** Busca el plan seleccionado y actualiza el filtro y la selección. */
     const handleCachearPlan = (e: React.ChangeEvent<HTMLInputElement>) => {

        dispatch({ type: "SET_CARGANDO_ENTIDAD", payload: { entidad: "plan", bandera: true } });
        dispatch({ type: "SET_ERROR_ENTIDAD", payload: { entidad: "plan", mensaje: null } });

        dispatch({type : "SET_FILTROS_PLAN", payload : {
            ...state.filtrosBusqueda.filtroBusquedaPlan,
            pagina : 1,
            [e.target.name] : e.target.value  
        }});

        const descripcionPlan = e.target.value;
        const planSeleccionado = state.listadoPlan.find( planes => planes.descripcion === descripcionPlan );

        if ( planSeleccionado) {
   
            dispatch({ type : "SET_PLAN" , payload : planSeleccionado});
        }else{
   
            dispatch({ type : "SET_PLAN" , payload : null});
        
            dispatch( { type : "SET_ERROR_GENERICO" , payload : null})

        };
    };

// ──────────────────────────────────────────────────────────────
// Listado de planes con paginacion y sin paginacion
// ──────────────────────────────────────────────────────────────
useEffect( () =>{
    let vigente = true;
    dispatch({ type: "SET_CARGANDO_ENTIDAD", payload: { entidad: "plan", bandera: true } });
    dispatch({ type: "SET_ERROR_ENTIDAD", payload: { entidad: "plan", mensaje: null } });
    dispatch({ type: "SET_LISTADO_PLAN", payload: [] });

    const { signal, timeoutId, controlador} = peticiones({
        tiempo : 5,
        setErrorGenerico : (mensaje) => {
            if (vigente) {
                dispatch({ type: "SET_ERROR_ENTIDAD", payload: { entidad: "plan", mensaje } });
            }
        },
        setCarga: (bandera) => {
            if (vigente) {
                dispatch({ type: "SET_CARGANDO_ENTIDAD", payload: { entidad: "plan", bandera } });
            }
        }
    });

    /** Carga la lista de planes para el filtro vigente. */
    const listadoPlanesPaginado = async () => {
        try {
            if (state.filtrosBusqueda.filtroBusquedaPlan.descripcion === "") {
                const filtrosPaginados = {
                    ...state.filtrosBusqueda.filtroBusquedaPlan,
                    pagina: state.filtrosBusqueda.filtroBusquedaPlan.pagina ?? 1,
                    limite: state.filtrosBusqueda.filtroBusquedaPlan.limite ?? 10,
                };
                const listadoP = await listaPlanPaginado(filtrosPaginados, signal);
                if (!vigente || signal.aborted) return;

                if (listadoP.error === false) {
                    dispatch({ type: "SET_LISTADO_PLAN", payload: listadoP.data });
                } else if (String(listadoP.code || "").startsWith("NO_ACTIVE_")) {
                    dispatch({ type: "SET_LISTADO_PLAN", payload: [] });
                } else {
                    dispatch({ type: "SET_LISTADO_PLAN", payload: [] });
                    dispatch({
                        type: "SET_ERROR_ENTIDAD",
                        payload: { entidad: "plan", mensaje: listadoP.message || "No se pudieron cargar los planes." },
                    });
                }
            } else {
                const listadoFiltrado = await listadoPlanesBusqueda(state.filtrosBusqueda.filtroBusquedaPlan, signal);
                if (!vigente || signal.aborted) return;

                if (listadoFiltrado.error === false) {
                    dispatch({ type: "SET_LISTADO_PLAN", payload: listadoFiltrado.data });
                } else if (String(listadoFiltrado.code || "").startsWith("NO_ACTIVE_")) {
                    dispatch({ type: "SET_LISTADO_PLAN", payload: [] });
                } else {
                    dispatch({ type: "SET_LISTADO_PLAN", payload: [] });
                    dispatch({
                        type: "SET_ERROR_ENTIDAD",
                        payload: { entidad: "plan", mensaje: listadoFiltrado.message || "No se pudieron cargar los planes." },
                    });
                }
            }
        } catch (error: unknown) {
            if (!vigente || signal.aborted) return;
            dispatch({ type: "SET_LISTADO_PLAN", payload: [] });
            dispatch({
                type: "SET_ERROR_ENTIDAD",
                payload: {
                    entidad: "plan",
                    mensaje: error instanceof Error ? error.message : "Ocurrió un error inesperado al cargar los planes.",
                },
            });
        } finally {
            clearTimeout(timeoutId);
            if (vigente) {
                dispatch({ type: "SET_CARGANDO_ENTIDAD", payload: { entidad: "plan", bandera: false } });
            }
        }
    };

    listadoPlanesPaginado();

    return () => {
        vigente = false;
        controlador.abort();
        clearTimeout(timeoutId);
    };

}, [dispatch, listaPlanPaginado, listadoPlanesBusqueda, state.filtrosBusqueda.filtroBusquedaPlan, state.actualizarListado]);
  
    return { handleCachearPlan, }
};