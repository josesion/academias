import { useEffect } from "react";
//hooks
import { peticiones } from "../../utils/peticiones";
//Reducer
import type { InscripcionTipado, InscripcionAcciones } from "../../reducers/inscripcionReducer";
import type { listadoAlumnos, listadoAlumnoSinPag } from "../../servicio/alumnos.fetch";
import type { AlumnosResponse } from "../../tipadosTs/alumnos";

interface AlumnoInscripciones {

     servicios :{
        listaAlumnosPaginado    : typeof listadoAlumnos,
        listadoAlumnosBusqueda  : typeof listadoAlumnoSinPag,
     },
     state : InscripcionTipado,
     dispatch :  React.Dispatch<InscripcionAcciones>;
};


export const InscripcionAlumno = ( config : AlumnoInscripciones ) => {

    const { state , dispatch} = config;
    const { listaAlumnosPaginado, listadoAlumnosBusqueda } = config.servicios;

    // ──────────────────────────────────────────────────────────────
    /** Busca al alumno por DNI, nombre, apellido o correo y cachea la selección. */
    const handleCachearAlumno = (e: React.ChangeEvent<HTMLInputElement>) =>{

        dispatch({type : "SET_FILTROS_ALUMNO", payload : {
            ...state.filtrosBusqueda.filtroBusquedaAlumno,
            pagina : 1 ,
            [e.target.name] : e.target.value
        }})

        const termino = e.target.value.trim();

        // Si el campo está vacío, resetear el alumno seleccionado
        if (termino === "") {
            dispatch({ type : "SET_ALUMNO" , payload : null});
            dispatch({ type : "SET_ERROR_GENERICO" , payload : null});
            return;
        }

        const normalizar = (valor: string) => valor
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();
        const terminoNormalizado = normalizar(termino);
        const alumnoSeleccionado = state.listadoAlumno.find(
            (alumno) => [
                String(alumno.Dni || ""),
                alumno.Nombre,
                alumno.Apellido,
                `${alumno.Nombre} ${alumno.Apellido}`,
                `${alumno.Apellido} ${alumno.Nombre}`,
                alumno.email || ""
            ].some((valor) => normalizar(valor).includes(terminoNormalizado))
        );

        if (alumnoSeleccionado){
   
            dispatch({type :"SET_ALUMNO", payload : alumnoSeleccionado});
        }else{

            dispatch({ type : "SET_ALUMNO" , payload : null});
            dispatch( { type : "SET_ERROR_GENERICO" , payload : null})

        };
    };
    
    
    // ──────────────────────────────────────────────────────────────
    // Listado de alumnos  con paginacion y sin paginacion  
    // ──────────────────────────────────────────────────────────────
    useEffect(()=>{
            const { signal, timeoutId, controlador} = peticiones({
                tiempo : 5,
                setErrorGenerico : (mensaje) => dispatch({ type: 'SET_ERROR_GENERICO', payload: mensaje }),
                setCarga: () => dispatch({ type: 'FINALIZAR_OPERACION' })
            });
        const listadoAlumnoPaginacion = async() => {

                try{
                    // Si hay búsqueda, cargar todas las coincidencias para el selector.
                    const { busqueda = "", email = "", apellido = "" } = state.filtrosBusqueda.filtroBusquedaAlumno;

                    const normalizarAlumno = (item: AlumnosResponse) => ({
                        Dni: item.Dni === undefined ? undefined : String(item.Dni),
                        Nombre: item.Nombre,
                        Apellido: item.Apellido,
                        email: item.Email ?? item.email ?? null,
                        es_menor: item.es_menor,
                        tutor_nombre: item.tutor_nombre,
                        tutor_apellido: item.tutor_apellido
                    });

                    if (busqueda === "" && email === "" && apellido === ""){
                        // Sin filtro: listado paginado
                        const filtrosPaginados = {
                            ...state.filtrosBusqueda.filtroBusquedaAlumno,
                            pagina: state.filtrosBusqueda.filtroBusquedaAlumno.pagina ?? 1,
                            limite: state.filtrosBusqueda.filtroBusquedaAlumno.limite ?? 10,
                        };
                        const listado = await listaAlumnosPaginado(filtrosPaginados, signal);

                        if( listado.error === false) {
                            dispatch({ type : "SET_LISTADO_ALUMNO", payload : listado.data.map(normalizarAlumno)});
                        } else if (String(listado.code || "").startsWith("NO_ACTIVE_")) {
                            dispatch({ type: "SET_LISTADO_ALUMNO", payload: [] });
                        };
                    } else {
                        // Con filtro: búsqueda sin paginación
                        const listadoFiltro = await listadoAlumnosBusqueda(state.filtrosBusqueda.filtroBusquedaAlumno, signal);

                        if (listadoFiltro.error === false){
                            dispatch({type : "SET_LISTADO_ALUMNO" , payload : listadoFiltro.data.map(normalizarAlumno)});                    
                        } else if (String(listadoFiltro.code || "").startsWith("NO_ACTIVE_")) {
                            dispatch({ type: "SET_LISTADO_ALUMNO", payload: [] });
                        };
                    };

                } catch (error) {
                    dispatch({
                        type: 'SET_ERROR_GENERICO',
                        payload: error instanceof Error ? error.message : 'Ocurrió un error al cargar los alumnos.'
                    });
                }finally{
                    clearTimeout(timeoutId);
                    dispatch({ type: "FINALIZAR_OPERACION"})
                }
            };

            listadoAlumnoPaginacion();    

            return () =>{
                controlador.abort();
                clearTimeout(timeoutId);
            };

    }, [
        dispatch,
        listaAlumnosPaginado,
        listadoAlumnosBusqueda,
        state.filtrosBusqueda.filtroBusquedaAlumno,
        state.actualizarListado
    ]);


    return { handleCachearAlumno, };

};