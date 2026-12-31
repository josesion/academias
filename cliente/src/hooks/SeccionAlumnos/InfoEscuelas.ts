import { useEffect, useReducer, useState } from "react";
import { initialInfoEscuela, InfoEscuelaReducer ,type  InfoEscuelaAction } from "../../reducers/infoEscuela";
import { useEffectServicio } from "../../utils/useEfectServicio";

import { type  ResultInfoEscuela } from "../../servicio/principal.alumnos.fetch";
import type { HorarioClaseData } from "../../tipadosTs/horario";
import type { AsistenciaInscripcionRow } from "../../tipadosTs/asistencia.typado";
import type { AlumnoVinculado } from "../../servicio/principal.alumnos.fetch";
import type { ApiResponse } from "../../utils/apiFetch";

type ServicioDataEscuela = (datos?: { correo: string; id_escuela: number; dni_alumno?: string }, signal?: AbortSignal) => Promise<ApiResponse<ResultInfoEscuela>>;
type ServicioMisAlumnos = (datos?: unknown, signal?: AbortSignal) => Promise<ApiResponse<AlumnoVinculado[]>>;
type ServicioHorarioEscuela = (datos?: { id_escuela: number }, signal?: AbortSignal) => Promise<ApiResponse<HorarioClaseData[]>>;
type ServicioAsistencias = (datos?: { id_inscripcion: number }, signal?: AbortSignal) => Promise<ApiResponse<AsistenciaInscripcionRow[]>>;

interface InfoEscuelaProps {
    usuario : string,
    dni_alumno?: string,
    servicios : {
        dataEscuela : ServicioDataEscuela,
        misAlumnos: ServicioMisAlumnos,
        horarioEscuela : ServicioHorarioEscuela,
        asistenciasPorInscripcion : ServicioAsistencias,
    }
};


/** Carga datos de la escuela seleccionada y finaliza la carga si no hay escuela seleccionada. */
export const useInfoEscuelas = ( config : InfoEscuelaProps) =>{

    const [ state , dispatch] = useReducer(InfoEscuelaReducer, initialInfoEscuela() );
    const [alumnosVinculados, setAlumnosVinculados] = useState<AlumnoVinculado[]>([]);
    const [errorAlumnosVinculados, setErrorAlumnosVinculados] = useState<string | null>(null);
    const servicioMisAlumnos = config.servicios.misAlumnos;

    useEffect(() => {
        const controlador = new AbortController();
        servicioMisAlumnos({}, controlador.signal)
            .then((respuesta) => {
                if (controlador.signal.aborted) return;
                if (respuesta.error === false) setAlumnosVinculados(respuesta.data ?? []);
                else if (respuesta.code === "CUENTA_SIN_ALUMNOS") setAlumnosVinculados([]);
                else setErrorAlumnosVinculados(respuesta.message || "No se pudieron cargar los alumnos vinculados.");
            })
            .catch((error: unknown) => {
                if (!controlador.signal.aborted) {
                    setErrorAlumnosVinculados(error instanceof Error ? error.message : "No se pudieron cargar los alumnos vinculados.");
                }
            });
        return () => controlador.abort();
    }, [servicioMisAlumnos]);

    const cerrarMensajeError = () =>{
        dispatch({ type : "SET_CERRAR_MODAL_ERROR" });
    };
 
    useEffectServicio<{ correo: string, id_escuela : number; dni_alumno?: string }, ResultInfoEscuela, InfoEscuelaAction>({
        servicios : config.servicios.dataEscuela,
        valores : {correo: config.usuario || "" , id_escuela : state.id_escuela || 0, dni_alumno: config.dni_alumno },
        dispatch : dispatch,
        accionResultado : ( data ) => ({ type : "INFO_ESCUELA_OK" , payload : data }),
        accionCarga     : ( carga ) =>({ type : "SET_CARGA_INFO_ESCUELA", payload : carga}),
        accionError     : ( mensaje ) => ({ type : "SET_CARGA_ERROR" , payload : mensaje }),
        useAbort : true,
        ignorarCancelados: true,
        dependencias : [state.id_escuela, config.dni_alumno],
        enabled: Boolean(state.id_escuela)
    });

    useEffectServicio<{id_escuela : number}, HorarioClaseData[], InfoEscuelaAction>({
        servicios : config.servicios.horarioEscuela,
        valores : {id_escuela : state.id_escuela || 0},
        dispatch: dispatch,
        accionResultado : ( data ) =>({ type : "SET_HORARIO_ESCUELA", payload : data}),
        accionCarga     : ( carga ) =>({ type : "SET_CARGA_HORARIO", payload : carga }),
        accionError     : ( mensaje )=> ({ type : "SET_HORARIO_ERROR", payload : mensaje }),
        useAbort : true ,
        ignorarCancelados: true,
        dependencias : [state.id_escuela, state.refrescoHorario],
        enabled: Boolean(state.id_escuela)
    });

    // Carga de clases asistidas por inscripción
    const idInscripcion = state.data?.inscripcion?.id_inscripcion ?? null;

    useEffectServicio<{ id_inscripcion: number }, AsistenciaInscripcionRow[], InfoEscuelaAction>({
        servicios: config.servicios.asistenciasPorInscripcion,
        valores: { id_inscripcion: idInscripcion ?? 0 },
        dispatch: dispatch,
        accionResultado: (data) => ({ type: "SET_CLASES_ASISTIDAS", payload: data ?? null }),
        accionCarga: (carga) => ({ type: "SET_CARGA_CLASES_ASISTIDAS", payload: carga }),
        accionError: (mensaje) => ({ type: "SET_ERROR_CLASES_ASISTIDAS", payload: mensaje }),
        useAbort: true,
        dependencias: [idInscripcion],
        enabled: Boolean(idInscripcion),
    });

    const abrirModalClases = () => {
        dispatch({ type: "SET_MODAL_CLASES_ASISTIDAS", payload: true });
    };

    const cerrarModalClases = () => {
        dispatch({ type: "SET_CERRAR_MODAL_CLASES" });
    };

    const reintentarClases = () => {
        dispatch({ type: "SET_CARGA_CLASES_ASISTIDAS", payload: true });
        dispatch({ type: "SET_ERROR_CLASES_ASISTIDAS", payload: null });
    };

    /**
     * Vuelve a pedir el horario de la escuela (botón "Reintentar" del modal).
     *
     * El reducer limpia `errorHorario` e incrementa `refrescoHorario`; ese
     * contador está en las dependencias del `useEffectServicio` del horario,
     * así que el GET se dispara de nuevo.
     */
    const reintentarHorario = () => {
        dispatch({ type: "REINTENTAR_HORARIO" });
    };

    return{
        state,
        dispatch,
        alumnosVinculados,
        errorAlumnosVinculados,
        cerrarMensajeError,
        abrirModalClases,
        cerrarModalClases,
        reintentarClases,
        reintentarHorario,
    };
};  