import { useEffect } from "react";
import { peticiones } from "../../utils/peticiones";

//Reducer
import type { InscripcionAcciones } from "../../reducers/inscripcionReducer";
// Tipados
import type {  MetodoPagoInput} from "../../reducers/inscripcionReducer";
import type { listadoTipoCuentas } from "../../servicio/caja.fetch";

interface MetodoPagoInscripciones {

     servicios :{
        listadoTipoCuentas : typeof listadoTipoCuentas,
     },
     dispatch :  React.Dispatch<InscripcionAcciones>;
};


/** Coordina la consulta de métodos de pago y los campos asociados. */
export const InscripcionMetodoPago = ( config : MetodoPagoInscripciones ) => {

    const { dispatch } = config;
    const { listadoTipoCuentas } = config.servicios;
// ──────────────────────────────────────────────────────────────
// Funcion para obtener el id del metodo de pago para guardarlo 
// ────────────────────────────────────────────────────────────── 
    /** Guarda el método de pago elegido en el estado del formulario. */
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
    /** Actualiza las notas que se enviarán con la inscripción. */
    const handleTextAreaNotas = (e: React.ChangeEvent<HTMLTextAreaElement>) =>{          
        dispatch({type : "SET_NOTAS" , payload : e.target.value});
    };


// ──────────────────────────────────────────────────────────────
// Listado de  metodos de pagos
// ──────────────────────────────────────────────────────────────

useEffect( ()=> {

    let vigente = true;
    dispatch({ type: "SET_CARGANDO_ENTIDAD", payload: { entidad: "metodoPago", bandera: true } });
    dispatch({ type: "SET_ERROR_ENTIDAD", payload: { entidad: "metodoPago", mensaje: null } });
    dispatch({ type: "SET_LISTADO_METODO_PAGO", payload: [] });

    const { signal, timeoutId, controlador } = peticiones({
        tiempo: 5,
        setErrorGenerico: (mensaje) => {
            if (vigente) {
                dispatch({ type: "SET_ERROR_ENTIDAD", payload: { entidad: "metodoPago", mensaje } });
            }
        },
        setCarga: (bandera) => {
            if (vigente) {
                dispatch({ type: "SET_CARGANDO_ENTIDAD", payload: { entidad: "metodoPago", bandera } });
            }
        },
    });

    /** Carga y normaliza las cuentas activas que se ofrecen como método de pago. */
    const cargarMetodosPago = async () => {
        try {
            const resultado = await listadoTipoCuentas({ estado: "activos" }, signal);
            if (!vigente || signal.aborted) return;

            if (!resultado.error && resultado.code === "LISTA_TIPOS_CUENTAS_OK") {
                const listaSeteada = resultado.data.map((item: MetodoPagoInput) => ({
                    descripcion_cuenta: `${item.nombre_cuenta} : (${item.tipo_cuenta})`,
                    id_metodo: item.id_cuenta,
                }));
                dispatch({ type: "SET_LISTADO_METODO_PAGO", payload: listaSeteada });
            } else if (String(resultado.code || "").startsWith("NO_ACTIVE_")) {
                dispatch({ type: "SET_LISTADO_METODO_PAGO", payload: [] });
            } else {
                dispatch({ type: "SET_LISTADO_METODO_PAGO", payload: [] });
                dispatch({
                    type: "SET_ERROR_ENTIDAD",
                    payload: {
                        entidad: "metodoPago",
                        mensaje: resultado.message || "No se pudieron cargar los métodos de pago.",
                    },
                });
            }
        } catch (error: unknown) {
            if (!vigente || signal.aborted) return;
            dispatch({ type: "SET_LISTADO_METODO_PAGO", payload: [] });
            dispatch({
                type: "SET_ERROR_ENTIDAD",
                payload: {
                    entidad: "metodoPago",
                    mensaje: error instanceof Error ? error.message : "Ocurrió un error al cargar los métodos de pago.",
                },
            });
        } finally {
            clearTimeout(timeoutId);
            if (vigente) {
                dispatch({ type: "SET_CARGANDO_ENTIDAD", payload: { entidad: "metodoPago", bandera: false } });
            }
        }
    };

    cargarMetodosPago();

    return () => {
        vigente = false;
        controlador.abort();
        clearTimeout(timeoutId);
    };

}, [dispatch, listadoTipoCuentas]);

    return { handleCachearMetodoPago, handleTextAreaNotas};

};
