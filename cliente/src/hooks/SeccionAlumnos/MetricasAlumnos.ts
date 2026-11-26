import { useEffect, useReducer, useState } from "react";
import { initialMetricasAlumno, MetricasAlumnosReducer, type MetricasAlumnosAction } from "../../reducers/metricas.alumnos";

import { useEffectServicio } from "../../utils/useEfectServicio";

import type { misAlumnos } from "../../servicio/principal.alumnos.fetch";
import type { AlumnoVinculado, RespuestaMetricasAlumnos } from "../../servicio/principal.alumnos.fetch";
import type { ApiResponse } from "../../utils/apiFetch";

type ServicioMetricas = (datos?: { correo: string; dni_alumno?: string }, signal?: AbortSignal) => Promise<ApiResponse<RespuestaMetricasAlumnos>>;


interface MetricasAlumnosProps {
    usuario : string,
    dni_alumno?: string,
    servicios : {
        alumnosEscuelas : ServicioMetricas,
        misAlumnos: typeof misAlumnos,
    }
};


export const useMetricasAlumnos = ( config : MetricasAlumnosProps) =>{

    const [ state , dispatch] = useReducer(MetricasAlumnosReducer, initialMetricasAlumno() );
    const [alumnosVinculados, setAlumnosVinculados] = useState<AlumnoVinculado[]>([]);
    const [cargaAlumnosVinculados, setCargaAlumnosVinculados] = useState(true);
    const [errorAlumnosVinculados, setErrorAlumnosVinculados] = useState<string | null>(null);
    const servicioMisAlumnos = config.servicios.misAlumnos;

    useEffect(() => {
        const controlador = new AbortController();
        setCargaAlumnosVinculados(true);
        setErrorAlumnosVinculados(null);

        servicioMisAlumnos({}, controlador.signal)
            .then((respuesta) => {
                if (controlador.signal.aborted) return;
                if (respuesta.error === false) {
                    setAlumnosVinculados(respuesta.data ?? []);
                } else if (respuesta.code === "CUENTA_SIN_ALUMNOS") {
                    setAlumnosVinculados([]);
                } else {
                    setErrorAlumnosVinculados(respuesta.message || "No se pudieron cargar los alumnos vinculados.");
                }
            })
            .catch((error: unknown) => {
                if (!controlador.signal.aborted) {
                    setErrorAlumnosVinculados(error instanceof Error ? error.message : "No se pudieron cargar los alumnos vinculados.");
                }
            })
            .finally(() => {
                if (!controlador.signal.aborted) setCargaAlumnosVinculados(false);
            });

        return () => controlador.abort();
    }, [servicioMisAlumnos, config.usuario]);

/**
    Efecto para traer las escuelas , clases y flayers  de las escuelas en las q se anoto el alumno
*/    
    useEffectServicio<{ correo: string; dni_alumno?: string }, RespuestaMetricasAlumnos , MetricasAlumnosAction >({
        servicios : config.servicios.alumnosEscuelas,
        valores :{correo: config.usuario || "", dni_alumno: config.dni_alumno},
        dispatch : dispatch,
        accionResultado : (data) =>({ type : "METRICAS_EXITO" , payload  : data}),
        accionCarga     : ( carga ) =>({ type : "METRICAS_CARGA" , payload : carga}),
        accionError     : ( mensaje ) => ({ type : "METRICAS_ERROR", payload : mensaje}),
        useAbort : true,
        dependencias : [config.usuario, config.dni_alumno]
    });
       
    return {
        state,
        alumnosVinculados,
        cargaAlumnosVinculados,
        errorAlumnosVinculados,
    };
}