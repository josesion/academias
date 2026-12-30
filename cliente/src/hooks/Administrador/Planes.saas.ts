import { useReducer } from "react";

import { PlanesSassReducer, initialPlanesEscuelas } from "../../reducers/planes.saas.reducer";
import type {  CampoPlanKey, CampoClaveValorKey} from "../../reducers/planes.saas.reducer";
import type { CuerpoPlanes, PlanSaasRow, FiltroPlanes } from "../../servicio/administrador.fetch";
import type { PlanSaasItem } from "../../componentes/Administrador/ListadoPlanesSaas/ListadoPlanes";

import {type PlanesSassAction } from "../../reducers/planes.saas.reducer";
import { useEffectServicio } from "../../utils/useEfectServicio";

export interface PlanesSaasProps {
    servicios : {
         postPlanesSaaas : typeof import("../../servicio/administrador.fetch").postPlanesSaaas,
         getPlanSaas : typeof import("../../servicio/administrador.fetch").getPlanSaas,
         putPlanesSaas : typeof import("../../servicio/administrador.fetch").putPlanesSaas,
         estadoPlanes : typeof import("../../servicio/administrador.fetch").estadoPlanes,
    }
}



export const PlanesSaasLogic = ( config : PlanesSaasProps) =>{

    const [ state, dispatch] = useReducer(PlanesSassReducer, initialPlanesEscuelas());

///////////////////////////////////////////////////////////////////////////////////  
//   CACHEAR INFORMACION
//////////////////////////////////////////////////////////////////////////////////
    const cerrarModalEstado = () =>{
        dispatch({ type : "MODAL_ESTADO" , payload : false});
        dispatch({ type : "ERROR_POST", payload : null });
        dispatch({ type : "SET_PLAN_SELECCIONADO",
                   payload : {
                        estado : null,
                        id_plan : null
                   } 
        });
    };

    const cachearEstadoPlan = (plan: PlanSaasItem) =>{
        dispatch({ type : "ERROR_POST", payload : null });
        dispatch({ type : "SET_PLAN_SELECCIONADO",
                   payload : {
                        estado : plan.estado,
                        id_plan : plan.id_plan
                   } 
        });
        dispatch({ type : "MODAL_ESTADO" , payload : true});
    };

    const cachearFormulario = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;  
        dispatch({
            type: "CAMBIAR_CAMPO",
            payload: {
                campo: name as CampoPlanKey,
                valor: value
            }
        });
    };

    const cachearCaracateristicas = (e: React.ChangeEvent<HTMLInputElement >) =>{
        const { name, value } = e.target;
        dispatch({
            type: "CAMBIAR_CLAVE_VALOR",
            payload: {
                campo: name as CampoClaveValorKey,
                valor: value
            }
        });
    };

    const agregarCaracteristica = () =>{
        const { clavesValor } = state;
 
        const valor = clavesValor.valor.value;
        const clave = clavesValor.clave.value;

        dispatch({ type : "AGREGAR_CARACTERISTICA" , payload : { clave : clave, valor : valor }});
        dispatch({ type : "LIMPIAR_CLAVE_VALOR"});
    };    

    const cachearEditarPlan = (plan: PlanSaasItem) => {
        dispatch({ type: "CARGAR_PLAN_EDITAR", payload: plan }); 
        dispatch({ type : "SET_BOTONES_VISIBLES", payload : {modificar : true}});
        dispatch({ type: "SET_PANEL_FORMULARIO", payload: true });

    };  

    /** Alterna la apertura del panel de edición de planes. */
    const alternarPanelFormulario = () => {
        dispatch({ type: "TOGGLE_PANEL_FORMULARIO" });
    };

    /** Cierra el panel y limpia los datos de edición sin tocar el listado. */
    const cerrarPanelFormulario = () => {
        dispatch({ type: "LIMPIAR_TODO" });
    };

    /** Quita del plan la característica identificada por su clave. */
    const eliminarCaracteristica = (clave: string) => {
        dispatch({ type: "ELIMINAR_CARACTERISTICA", payload: clave });
    };
    
    const cachearEstadoLista = (e: React.ChangeEvent<HTMLSelectElement>) =>{
     
        const { value } = e.target;

        if ( !value ){
            return
        };

        dispatch({ type : "SET_FILTRO_ESTADO", payload : value });
    };    

///////////////////////////////////////////////////////////////////////////////////  
//   POST PLANES
//////////////////////////////////////////////////////////////////////////////////
    const postPlanesSaas = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        // 1. Validamos que ningún input del formulario principal esté vacío
        const { formulario } = state;
        
        const nombreVacio = !formulario.nombre_plan.value.toString().trim();
        const tipoVacio = !formulario.tipo.value.toString().trim();
        const precioVacio = !formulario.precio_plan.value.toString().trim();
        const flayersVacio = !formulario.flayers_plan.value.toString().trim();

        if (nombreVacio || tipoVacio || precioVacio || flayersVacio) {
            dispatch({ 
                type: "ERROR_POST", 
                payload: "Por favor, completa todos los campos del plan antes de guardar." 
            });
            return; // Cortamos la ejecución para que no haga el post
        }

        // 2. Opcional: Validar también que tenga al menos una característica si lo necesitás
        if (state.caracteristicas.length === 0) {
            dispatch({ 
                type: "ERROR_POST", 
                payload: "Debes agregar al menos una característica al plan." 
            });
            return;
        }

        // Limpiamos errores previos si todo está bien
        dispatch({ type: "ERROR_POST", payload: null });

        try {
            dispatch({ type: "CARGA_POST", payload: true });


                const data : CuerpoPlanes  = {
                    descripcion : formulario.nombre_plan.value,
                    tipo : formulario.tipo.value,
                    precio : Number( formulario.precio_plan.value),
                    cant_flyers : Number( formulario.flayers_plan.value),
                    estado : "activo",
                    caracteristicas : state.caracteristicas
                }
            
            const postPlanes = config.servicios.postPlanesSaaas;
            const resultPostPlanes = await postPlanes(data);

            
            if ( resultPostPlanes.code === "PLAN_SAAS_OK"){
                 dispatch({ type : "LIMPIAR_TODO"});
                 dispatch({ type : "ACTUALIZAR" });
                 return
            };

            dispatch({ 
                type: "ERROR_POST", 
                payload: resultPostPlanes.message
            }); 

            
        } catch {
            dispatch({ 
                type: "ERROR_POST", 
                payload: "Ocurrió un error al intentar guardar el plan." 
            });
        } finally {
            dispatch({ type: "CARGA_POST", payload: false });
        }
    };


///////////////////////////////////////////////////////////////////////////////////  
//  MOD PLANES
//////////////////////////////////////////////////////////////////////////////////
    const handleEditarPlan = async () =>{
        // 1. Validamos que ningún input del formulario principal esté vacío
        const { formulario } = state;
        
        const nombreVacio = !formulario.nombre_plan.value.toString().trim();
        const tipoVacio = !formulario.tipo.value.toString().trim();
        const precioVacio = !formulario.precio_plan.value.toString().trim();
        const flayersVacio = !formulario.flayers_plan.value.toString().trim();

        if (nombreVacio || tipoVacio || precioVacio || flayersVacio) {
            dispatch({ 
                type: "ERROR_POST", 
                payload: "Por favor, completa todos los campos del plan antes de guardar." 
            });
            return; // Cortamos la ejecución para que no haga el post
        }

        // 2. Opcional: Validar también que tenga al menos una característica si lo necesitás
        if (state.caracteristicas.length === 0) {
            dispatch({ 
                type: "ERROR_POST", 
                payload: "Debes agregar al menos una característica al plan." 
            });
            return;
        }   
             
        dispatch({ type: "ERROR_POST", payload: null });
    
        try {
            dispatch({ type: "CARGA_POST", payload: true });


                const data : CuerpoPlanes  = {
                    id : formulario.id,
                    descripcion : formulario.nombre_plan.value,
                    tipo : formulario.tipo.value,
                    precio : Number( formulario.precio_plan.value),
                    cant_flyers : Number( formulario.flayers_plan.value),
                    estado : state.planSeleccionado.estado ?? formulario.estado,
                    caracteristicas : state.caracteristicas
                }
            
            const putPlanes = config.servicios.putPlanesSaas;
            const resultPutPlanes = await putPlanes(data);
          
            if ( resultPutPlanes.code === "MOD_PLANES_SAAS_OK"){
                 dispatch({ type : "LIMPIAR_TODO"});
                 dispatch({ type : "ACTUALIZAR" });
                 return
            };

            dispatch({ 
                type: "ERROR_POST", 
                payload: resultPutPlanes.message
            }); 

            
        } catch {
            dispatch({ 
                type: "ERROR_POST", 
                payload: "Ocurrió un error al intentar modificar el plan." 
            });
        } finally {
            dispatch({ type: "CARGA_POST", payload: false });
        }

    };


///////////////////////////////////////////////////////////////////////////////////  
//  ESTADO PLANES
//////////////////////////////////////////////////////////////////////////////////
    const cambiarEstadoPlan =async () =>{
        if (!state.planSeleccionado.id_plan) {
            dispatch({ type : "ERROR_POST", payload : "No hay un plan seleccionado para cambiar de estado." });
            return;
        }

        dispatch({ type : "ERROR_POST", payload : null });

        try{
            dispatch({ type : "CARGA_POST" , payload : true   });

            const estdoPlan = config.servicios.estadoPlanes;
            const resultEstadoPlan = await estdoPlan( state.planSeleccionado);
            
            if ( resultEstadoPlan.code ===  "PLAN_SAAS_OK") {
                cerrarModalEstado();
                dispatch({ type : "ACTUALIZAR" });
                return
            };

            dispatch({ type : "ERROR_POST" ,
                payload : resultEstadoPlan.message || "No se pudo cambiar el estado del plan."
            });
        }catch{

            dispatch({ type : "ERROR_POST" ,
                payload :"Error en el servidor al cambiar el estado del plan."
            })

        }finally{
            dispatch({ type : "CARGA_POST" , payload : false});
        };



    };


///////////////////////////////////////////////////////////////////////////////////  
//  LISTADO PLANES
//////////////////////////////////////////////////////////////////////////////////

    const data = {
        estado : state.filtroEstado || "activo"
    };

    useEffectServicio< FiltroPlanes, PlanSaasRow[], PlanesSassAction>({
        servicios : (parametros) =>
            config.servicios.getPlanSaas(parametros as FiltroPlanes),
        dispatch : dispatch,
        valores : data,
        accionResultado : ( data ) => ({type : "SET_LISTADO_PLAN" , payload : data }),
        accionCarga : ( carga ) => ({ type : "CARGA_LISTADO" , payload : carga}),
        accionError : ( mensaje ) =>({ type : "ERROR_LISTADO" , payload : mensaje}),
        useAbort :true,
        dependencias : [state.actualizar, state.filtroEstado]
    });




    return{
        state, dispatch ,cachearFormulario,
        postPlanesSaas, cachearCaracateristicas,cachearEstadoLista,
        agregarCaracteristica, cachearEditarPlan,
        alternarPanelFormulario, cerrarPanelFormulario, eliminarCaracteristica,
        handleEditarPlan, cachearEstadoPlan,
        cambiarEstadoPlan, cerrarModalEstado,
    }
};