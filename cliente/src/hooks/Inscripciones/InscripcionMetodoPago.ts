import { useEffect } from "react";

//Reducer
import type { InscripcionAcciones } from "../../reducers/inscripcionReducer";
// Tipados
import type {  MetodoPagoInput} from "../../reducers/inscripcionReducer";
type ServicioCrud = (data: any, signal?: AbortSignal) => Promise<any>;

interface MetodoPagoInscripciones {

     servicios :{
        listadoTipoCuentas : ServicioCrud,
     },
     dispatch :  React.Dispatch<InscripcionAcciones>;
};


export const InscripcionMetodoPago = ( config : MetodoPagoInscripciones ) => {

    const { dispatch } = config;
// ──────────────────────────────────────────────────────────────
// Funcion para obtener el id del metodo de pago para guardarlo 
// ────────────────────────────────────────────────────────────── 
    const handleCachearMetodoPago = (e: React.ChangeEvent<HTMLSelectElement>) =>{
        const idSeleccionado = e.target.value;

        if ( idSeleccionado ){
            dispatch({type : "SET_CUENTA" , payload : Number(idSeleccionado)});
        }else{
            dispatch({type : "SET_CUENTA" , payload : null});
        }
    };
// ──────────────────────────────────────────────────────────────
// Funcion para obtener la descripcion si es q el usuario pone alguna
// ────────────────────────────────────────────────────────────── 
    const handleTextAreaNotas = (e: React.ChangeEvent<HTMLTextAreaElement>) =>{          
        dispatch({type : "SET_NOTAS" , payload : e.target.value});
    };


// ──────────────────────────────────────────────────────────────
// Listado de  metodos de pagos
// ──────────────────────────────────────────────────────────────

useEffect( ()=> {

    const ListaMetodoPago = async () => {
    
  
    const listadoTipoCuentas = config.servicios.listadoTipoCuentas;
        
        try{
            dispatch({ type : "SET_CARGANDO_ENTIDAD", payload : { entidad : "metodoPago", bandera : true }});


            const resultListMetodoPago  = await listadoTipoCuentas({ estado: "activos" });

            if ( resultListMetodoPago.code === 'LISTA_TIPOS_CUENTAS_OK'){
    
                const listaSeteada = resultListMetodoPago.data.map((item : MetodoPagoInput ) => {
                            const metodos = {
                                descripcion_cuenta :  `${item.nombre_cuenta} : (${item.tipo_cuenta})`,
                                id_metodo : item.id_cuenta
                            }
                    return metodos
                });
                dispatch({ type : "SET_LISTADO_METODO_PAGO" , payload : listaSeteada});
                return
            };
            

        }catch{
            return;
        }finally{
            dispatch({ type : "SET_CARGANDO_ENTIDAD", payload : { entidad : "metodoPago", bandera : false }});
        };
    };


    ListaMetodoPago();

} , [config.servicios.listadoTipoCuentas, dispatch] );

    return { handleCachearMetodoPago, handleTextAreaNotas};

};
