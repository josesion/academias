import { useReducer, useEffect, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
// Seccion de typados
import type { PaginacionProps } from "../tipadosTs/genericos";
import type { ErrorBackend } from "./erroresZod";

// Seccion de hooks
import { transformErrores } from "./erroresZod";
import { peticiones } from "../utils/peticiones";
import { RutasProtegidasContext } from "../contexto/protectRutas";
import { useNotificaciones } from "../contexto/notificaciones.context";
import {
    crearEstadoAbmGenerico,
    reducirEstadoAbmGenerico,
} from "../reducers/abmGenericoReducer";
import type { EstadoAbmGenerico } from "../reducers/abmGenericoReducer";

/**
 * @typedef {function(data: any, signal?: AbortSignal): Promise<any>} ServicioCrud
 * Define el contrato para las funciones de servicio CRUD (asíncronas).
 */
type ServicioCrud = (data: any, signal?: AbortSignal) => Promise<any>;

/**
 * @interface AbmConfig
 * Contrato de configuración requerido por el hook useAbmGenerico.
 * Contiene toda la lógica de negocio y conectores específicos de la entidad.
 */
interface AbmConfig {
    recursoSingular: string; // Nombre singular del recurso (ej: "Alumno", "Curso") para mensajes.
    tituloPagina?: string; // Título amigable para la página (ej: "Mis Alumnos"). Si no existe, se usa "Gestión: {entidad}".
    
    // Funciones tipadas para interactuar con la API (CRUD).
    servicios: {
        registro: ServicioCrud;
        modificar: ServicioCrud;
        eliminar: ServicioCrud;
        listado: ServicioCrud; 
    };
    
    inputsFormulario: any[]; // Array de configuración para los campos del formulario de alta/modificación.
    inputsFiltro: any[];     // Array de configuración para los campos del buscador/filtro.
    
    inicialFormData: any;    // Objeto con valores iniciales del formulario de alta (para resetear).
    
    paginacion : PaginacionProps; // Configuración inicial de la paginación (página, límite, contador).
    inicialFiltros : any;    // Objeto con valores iniciales para los filtros de búsqueda.
    
    estados: string[];       // Opciones de estado de la entidad (ej: ["activos", "inactivos"]).

    mapDeFormulario :  (dataM: any) => any;  // Mapea los datos del listado al formato del formulario (para Modificar).
    mapDataEliminar :  (data: any) => any; // Mapea los datos a la estructura requerida para la petición de Eliminar.
    mapTextoEliminar :  (data: any) => any; // Genera el texto de confirmación para el modal de eliminación.
}

/**
 * @function useAbmGenerico
 * @template TData Tipo de datos de la entidad en el listado (ej: AlumnosResponse).
 * @param {AbmConfig} config Objeto de configuración que inyecta la lógica de negocio específica.
 * @returns {object} Retorna todos los estados reactivos, configuraciones y handlers CRUD para la UI.
 * * Hook genérico que encapsula toda la lógica de estado y flujo de un componente ABM (Alta, Baja, Modificación).
 * Este hook es independiente de la entidad (Alumno, Curso, etc.).
 */
export const useAbmGenerico = <TData>( config : AbmConfig) =>{

    // Sesión: si el token venció se cierra desde el contexto (limpieza única:
    // rol, autenticado, localStorage y cookie) y se navega sin recargar.
    const { cerrarSesion } = useContext(RutasProtegidasContext);
    const { exito, error, info } = useNotificaciones();
    const navegar = useNavigate();

    const [estado, dispatch] = useReducer(
        reducirEstadoAbmGenerico<TData>,
        config,
        crearEstadoAbmGenerico<TData>,
    );
    const {
        actualizarGenerico,
        modal,
        modalEliminar,
        accionEliminar,
        textoboton,
        estadoUrl,
        tipoFormulario,
        carga,
        enProceso,
        cargandoFormulario,
        dataListado,
        errorsZod,
        errorGenerico,
        actualizarListado,
        estadoListado,
        formData,
        barraPaginacion,
        filtroData,
    } = estado;

    /** Crea un adaptador tipado para actualizar un campo del estado centralizado. */
    const crearSetterEstado = <K extends keyof EstadoAbmGenerico<TData>>(campo: K) =>
        (valor: EstadoAbmGenerico<TData>[K]) => {
            dispatch({
                type: "ACTUALIZAR_ESTADO",
                payload: { [campo]: valor } as Partial<EstadoAbmGenerico<TData>>,
            });
        };

    const setModal = crearSetterEstado("modal");
    const setModalEliminar = crearSetterEstado("modalEliminar");
    const setAccionEliminar = crearSetterEstado("accionEliminar");
    const setTextoBoton = crearSetterEstado("textoboton");
    const setEstadoUrl = crearSetterEstado("estadoUrl");
    const setTipoFormulario = crearSetterEstado("tipoFormulario");
    const setCarga = crearSetterEstado("carga");
    const setEnProceso = crearSetterEstado("enProceso");
    const setCargandoFormulario = crearSetterEstado("cargandoFormulario");
    const setDataListado = crearSetterEstado("dataListado");
    const setErrorsZod = crearSetterEstado("errorsZod");
    const setErrorGenerico = crearSetterEstado("errorGenerico");
    const setEstadoListado = crearSetterEstado("estadoListado");
    const setFormData = crearSetterEstado("formData");
    const setBarraPaginacion = crearSetterEstado("barraPaginacion");
    const setFiltroData = crearSetterEstado("filtroData");

    const envioFormularioEnCurso = useRef(false);



// -------------------------------- Manejadores de Modales y Acciones Principales ---------------------------------- 
      
	/** Manejador para abrir el modal de Alta, con valores iniciales opcionales. */
	    const handleAgragar = (datosIniciales: Record<string, unknown> = {}) =>{
	            setFormData({            
	                ... config.inicialFormData,
	                ...datosIniciales,
	            });
            setModal( true );
            setTipoFormulario("alta");

    };  

/** Manejador para abrir el modal de Modificación. Mapea los datos del listado al formulario. */
    const handleModificar = ( dataM :  TData ) =>{
        const mapData = config.mapDeFormulario(dataM)
   
        setFormData({
            ...mapData,
        })
        setTipoFormulario("modificar");
        setModal( true );

    };

/** Manejador para abrir el modal de Eliminación/Restauración. Mapea y setea el texto de confirmación. */
    const handleEliminar = ( data : TData ) =>{
       
        const mapData = config.mapDataEliminar(data);     
        setAccionEliminar(config.mapTextoEliminar(data));
        setFormData({   ... mapData,
                        estado : estadoUrl });
        setModalEliminar(true);
    } 

// ---------------------------- Manejadores de Interacción de UI ----------------------

/** Cierra el modal del cuadro de eliminación/restauración. */
    const handleCancelarEliminar = () =>{
        setModalEliminar(false);
    }

/** Cierra el modal de formulario, resetea el modo y limpia los errores. */
     const handleCancelar = () =>{ 
        setModal(false) ;
        setTipoFormulario("alta");
        setErrorsZod({ null : null });
        setErrorGenerico(null);
    };   

/** Maneja el cambio de valores en los campos de filtro. Resetea la paginación a 1. */
    const handleChangeBuscador = (e: React.ChangeEvent<HTMLInputElement>) =>{
        setFiltroData({
            ...filtroData,
            pagina: 1,
            [e.target.name] : e.target.value,
        });
    };
  
/** Maneja el cambio de valores en los campos del formulario de Alta/Modificación. */
    const handleChangeFormulario = (e: React.ChangeEvent<HTMLInputElement>) => { 
        setFormData({
            ...formData,
            [e.target.name] : e.target.type === "checkbox" ? e.target.checked : e.target.value,
        });
    };    

/** Maneja el cambio del estado de listado (Activos/Inactivos), ajustando el botón de acción. */
    const handleEstado = (e: React.ChangeEvent<HTMLSelectElement>) =>{
     
            if ( e.target.value === "activos" ){ 
                setEstadoUrl("inactivos");  // La acción será "inactivar" si se muestran "activos"
                setTextoBoton("Eliminar")  // El botón dirá Eliminar (o Inactivar)
            }else { 
                setEstadoUrl("activos");    // La acción será "activar" si se muestran "inactivos"
                setTextoBoton("Restaurar"); // El botón dirá Restaurar (o Activar)
            }
            setFiltroData({  // Actualiza el filtro de listado y vuelve a la página 1.
                ...filtroData,
                pagina: 1,
                estado : e.target.value
            });
    }; 
/** Maneja el cambio del estado de listado (items genericos), ajustando el botón de acción. */
   
   const handleItems = (e: React.ChangeEvent<HTMLSelectElement>)  => { 
   
        if (e.target.value === "todos"){
           setFiltroData({
                ...filtroData,
                pagina : 1 ,
                [e.target.name] :"%",   
           });     
        }else{
           setFiltroData({
                ...filtroData,
                pagina : 1 ,
                [e.target.name] : e.target.value,   
           }); 
        };
   };
 
  const handleItemsFormulario  = (e: React.ChangeEvent<HTMLSelectElement>)  => {
     setFormData({
        ...formData,
        [e.target.name] : e.target.value
     });
  };

/** Actualiza el filtro con la nueva página solicitada por el componente de paginación. */
    const handlePaginaCambiada = (pagina: number) => {
        setFiltroData({
            ...filtroData,
            pagina: pagina
        });
    };

// ---------------------------------- Manejadores de Submit (API) ------------------------

/** Maneja el envío del formulario de Alta o Modificación. */
  const handleSubmit   = async(e : React.FormEvent<HTMLFormElement>) =>{ 
        e.preventDefault();
        if (envioFormularioEnCurso.current) return;

        envioFormularioEnCurso.current = true;
        setCargandoFormulario(true);
        setErrorGenerico(null);

        try {

        // Selecciona el servicio correcto (registro o modificar)
        const servicioApiFetch = tipoFormulario === "alta"
            ? config.servicios.registro
            : config.servicios.modificar

        const resultado = await servicioApiFetch( formData );

        // Manejo de errores de vole.log(resultado)alidación de campos (Zod/Backend)
        if ( resultado.error === true && resultado.code === "VALIDATION_ERROR" && resultado.errorsDetails) {
            const erroresTransformados = transformErrores( resultado.errorsDetails  as ErrorBackend[]);
            setErrorsZod(erroresTransformados);
            //setErrorGenerico(resultado.message);
            info(resultado.message);
            return ;
        }

        // Manejo de errores generales
        if ( resultado.error === true) {
            //setErrorGenerico(resultado.message);
            error(resultado.message);
            setErrorsZod({null : null });
            return;
        }
        
        let mensajeFinal = resultado.message;

        if (tipoFormulario === "alta" && config.recursoSingular.toLowerCase() === "alumno") {
            const datosRegistro = (resultado as any).data;
            const pin = datosRegistro?.pin_asistencia;
            const esMenor = formData.es_menor === true || Number(formData.es_menor) === 1;

            if (esMenor) {
                const accesoTutor = datosRegistro?.cuenta_tutor_nueva
                    ? `Se enviaron las credenciales a ${datosRegistro.email_tutor}.`
                    : `El tutor ya tenía una cuenta; no se enviaron credenciales nuevas.`;
                mensajeFinal = `¡Menor registrado con éxito! ${accesoTutor}${pin ? ` PIN de asistencia: ${pin}.` : ""}`;
            } else if (pin) {
                mensajeFinal = `¡Alumno registrado con éxito! Se le envió los datos de acceso a su correo: ${formData.email}. PIN de asistencia: ${pin}`;
            } else {
                mensajeFinal = `¡Alumno registrado con éxito! Se le envió los datos de acceso a su correo: ${formData.email}.`;
            }
        };

        exito(mensajeFinal);
        setErrorGenerico(null);
        setErrorsZod({null : null });
        dispatch({ type: "INCREMENTAR_ACTUALIZACION_LISTADO" });
        setFormData({
            ... config.inicialFormData
        });

        try{
            const canalComunicacion = new BroadcastChannel(`${config.recursoSingular}_canal`);
            // Mandamos una señal genérica de cambio
            canalComunicacion.postMessage('actualizar');
        }catch(error){
            console.error(`Error en el canal de comunicación para ${config.recursoSingular}`);
        };
        
        setModal(false);
        } catch {
            setErrorGenerico("Ocurrió un error inesperado al guardar los datos.");
        } finally {
            envioFormularioEnCurso.current = false;
            setCargandoFormulario(false);
        }
    };

/** Maneja el envío de la confirmación de Eliminación/Restauración. */

const handleSubmitEliminar = async () => {
    // 1. Iniciamos la carga: los botones se bloquean y aparece el spinner neón
    setEnProceso(true); 
    setErrorGenerico(null); // Limpiamos errores previos por las dudas

    const servicioApiFetch = config.servicios.eliminar;

    try {
        const resultado = await servicioApiFetch(formData);

        // Éxito: Actualiza la lista y cierra el modal.
        if (resultado.error === false) { 
            
            try{
                const canalComunicacion = new BroadcastChannel(`${config.recursoSingular}_canal`);
                // Mandamos una señal genérica de cambio
                canalComunicacion.postMessage('actualizar');
            }catch(error){
                console.error(`Error en el canal de comunicación para ${config.recursoSingular}`);
            };            
            await new Promise(resolve => setTimeout(resolve, 800));
            dispatch({ type: "INCREMENTAR_ACTUALIZACION_LISTADO" });
            setModalEliminar(false);
            exito(resultado.message);
        }

        // Manejo de errores
        if (resultado.error === true) {
            //setErrorGenerico(resultado.message);
            error(resultado.message);
            // 2. Apagamos la carga acá para que el usuario vea el mensaje de error
            // sin el spinner molestando.
            setEnProceso(false); 

            setTimeout(() => {
                setModalEliminar(false);
                setErrorGenerico(null); // Limpiamos para la próxima

            }, 3000); // Le damos un poquito más de tiempo para leer

            return;
        }

    } catch (err) {
        // Por si explota algo que no sea de la API
        setErrorGenerico("Error de conexión inesperado");
    } finally {
        // 3. Por seguridad, si no entró en los IFs, aseguramos que la carga pare
        setEnProceso(false);
    }
};


// ---------------------------------- Efecto de Listado ----------------------------------
   
    
/** Efecto principal que gestiona la carga del listado en cada cambio de filtro o actualización forzada. */
    useEffect(() => {
    // 1. Configura el controlador de aborto y la lógica del temporizador.
    const { signal, timeoutId, controlador } = peticiones({
        tiempo: 5,
        setErrorGenerico,
        setCarga
    });

    const listado = async () => {

      
        const servicioApiFetch = config.servicios.listado;
        try {
            setCarga(true);
            const listado_alumnos = await servicioApiFetch(filtroData, signal);

            // NOTA: Aquí podrías añadir una lógica para redirigir al login si el statusCode es de No Autorizado.
            // Éxito: Verifica que los datos y la paginación existan.
            if (!listado_alumnos.error && listado_alumnos.data && listado_alumnos.paginacion) {
                setDataListado(listado_alumnos.data);
                setBarraPaginacion(listado_alumnos.paginacion);
                setEstadoListado({
                    error: false,
                    statuscode: listado_alumnos.statusCode,
                    code: listado_alumnos.code ?? null,
                    message: listado_alumnos.message ?? null,
                });
            }else{  
                // Error o lista vacía: Limpia los datos y resetea la paginación a 1.
                setEstadoListado({
                    error: listado_alumnos.error === true,
                    statuscode: listado_alumnos.statusCode ?? 404,
                    code: listado_alumnos.code ?? null,
                    message: listado_alumnos.message ?? null,
                });
                setDataListado([]); 
                setBarraPaginacion({ ...config.paginacion, contadorPagina: 1 }); 
           }
        } catch (error) {
            // Manejo de errores de conexión/aborto.
            setEstadoListado({
                error: true,
                statuscode: 0,
                code: "REQUEST_FAILED",
                message: "Ocurrió un error inesperado al cargar los datos.",
            });
            setDataListado([]);
            setBarraPaginacion({ ...config.paginacion, contadorPagina: 1 });
        } finally {
            clearTimeout(timeoutId);
            setCarga(false);
        }
    };
        
        // ==========================================
        // DEBOUNCE: Espera 400ms antes de disparar la búsqueda
        // ==========================================
        const delayDebounce = setTimeout(() => {
            listado();
        }, 300);
    return () => {
        // Cleanup: Aborta la petición y limpia el timer si el componente se desmonta o el efecto se re-ejecuta.
        clearTimeout(delayDebounce);
        controlador.abort(); 
        clearTimeout(timeoutId);
    };

}, [filtroData, actualizarListado, actualizarGenerico ]);  // Dependencias: se re-ejecuta con cambios en filtros o al actualizar.



useEffect(() => {
    // 1. Creamos e instanciamos el canal de comunicación al montar el componente
    const canalComunicacion = new BroadcastChannel(`${config.recursoSingular}_canal`);
    
    // 2. Escuchamos cuando llegue un mensaje de otra pestaña
    canalComunicacion.onmessage = (event) => {
        if (event && event.data !== undefined && event.data !== null) {
            // Forzamos la actualización de la tabla/listado ejecutando tu state
            dispatch({ type: "INCREMENTAR_ACTUALIZACION_GENERICA" });
        }
    };

    // 3. Limpieza obligatoria: cerramos el canal cuando el componente se desmonta
    return () => {
        canalComunicacion.close();
    };      

}, []); // Dependencias vacías para que se suscriba una sola vez al cargar el componente



// Efecto para poder actualizar los estados al volver a tener el foco
    useEffect(() => {
        const handleFocus = () => {
            dispatch({ type: "INCREMENTAR_ACTUALIZACION_GENERICA" });
        };

        window.addEventListener("focus", handleFocus);

        return () => {
            window.removeEventListener("focus", handleFocus);
        };    
    }, []); 


// ---------------------------------- Retorno de la API del Hook ----------------------------------
     
    return{
        // Configuración Estática (para la UI: inputs, estados)
        inputsFormulario: config.inputsFormulario,
        inputsFiltro: config.inputsFiltro,
        estados: config.estados,
        entidad : config.recursoSingular,
        tituloPagina: config.tituloPagina,

        // Estados Reactivos (datos a renderizar y control de UI)
        modal, modalEliminar,
        dataListado,
        formData,
        filtroData,
        barraPaginacion,
        carga,
        enProceso,
        cargandoFormulario,
        estadoListado,
        errorsZod, errorGenerico,
        tipoFormulario, accionEliminar, textoboton,

        // Manejadores (funciones de interacción para la UI)
        handleAgragar, handleModificar, handleEliminar,
        handleChangeFormulario, handleChangeBuscador, handleEstado, handleItems,handleItemsFormulario,
        handleSubmit, handleSubmitEliminar,
        handleCancelar, handleCancelarEliminar,
        handlePaginaCambiada, 

        

    }

};