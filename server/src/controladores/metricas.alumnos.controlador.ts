import { Response, Request } from "express";
import { tryCatch } from "../utils/tryCatch";
import { handleControladores } from "../utils/handleControladores";

import { method as servicioMetricasAlumno } from "../Servicio/metricas.alumnos.servicios";

import { MAPA_METRICAS_ALUMNOS, MAPA_INFO_ESCUELA, MAPA_HORARIO_ESCUELA, MAPA_ASISTENCIAS_INSCRIPCION, MAPA_MIS_ALUMNOS } from "../respuestas/metricas.alumno";
import { RespuestaMetricasAlumnos, ResultInfoEscuela } from "../Servicio/metricas.alumnos.servicios";
import { AlumnoTutorRow, HorarioClaseData, AsistenciaInscripcionRow } from "../data/metricas.alumnos.data";
import { DataEscuelaInputs, MetricasAlumnosInputs, AsistenciasInscripcionInputs, MisAlumnosInputs } from "../squemas/metricas.alumno";


const metricasPrincipal = async ( req : Request , res : Response ) =>{
    const { correo } = req.params;
   
    const data : MetricasAlumnosInputs = {
        id_usuario: Number(req.usuario?.id),
        correo : correo,
        dni_alumno: req.query.dni_alumno as string | undefined,
    };
    await handleControladores<MetricasAlumnosInputs, RespuestaMetricasAlumnos>(
        res, data , servicioMetricasAlumno.metricasAlumnoPrincipal , MAPA_METRICAS_ALUMNOS
    );

};


const dataEscuelaAlumno = async ( req : Request , res : Response ) =>{
    
    const data : DataEscuelaInputs = {
        id_usuario: Number(req.usuario?.id),
        id_escuela :Number(req.params.id_escuela),
        correo : req.params.correo,
        dni_alumno: req.query.dni_alumno as string | undefined,
    };

   await handleControladores<DataEscuelaInputs, ResultInfoEscuela>(
        res, data, servicioMetricasAlumno.dataEscuelaServicio, MAPA_INFO_ESCUELA
   );

};

const misAlumnos = async (req: Request, res: Response) => {
    const data: MisAlumnosInputs = {
        id_usuario: Number(req.usuario?.id),
    };

    await handleControladores<MisAlumnosInputs, AlumnoTutorRow[]>(
        res,
        data,
        servicioMetricasAlumno.misAlumnosServicio,
        MAPA_MIS_ALUMNOS
    );
};


const horarioEscuela = async ( req : Request , res : Response ) =>{

    const data  = {
        id_escuela :Number(req.params.id_escuela),
    };    

    await handleControladores<{id_escuela: number }, HorarioClaseData[] | null>(
        res, data, servicioMetricasAlumno.horarioEscuelaServicio ,MAPA_HORARIO_ESCUELA
    );
};


/**
 * Controlador del historial de asistencias de una inscripción.
 *
 * El `id_inscripcion` viaja por params como texto y el controlador lo pasa
 * a `Number()`: un valor no numérico da `NaN` y lo frena el Zod del
 * Servicio con un 400 (Zod solo vive en la capa Servicio).
 *
 * @param {Request} req - Petición con `params.id_inscripcion` y `query.page`/`query.limit` opcionales.
 * @param {Response} res - Respuesta de Express.
 * @returns {Promise<void>} Resuelve tras enviar la respuesta vía `handleControladores`.
 */
const asistenciasInscripcion = async ( req : Request , res : Response ) =>{

    const data : AsistenciasInscripcionInputs = {
        id_inscripcion : Number(req.params.id_inscripcion),
        page: req.query.page !== undefined ? Number(req.query.page) : undefined,
        limit: req.query.limit !== undefined ? Number(req.query.limit) : undefined,
    };

    await handleControladores<AsistenciasInscripcionInputs, AsistenciaInscripcionRow[] | null>(
        res, data, servicioMetricasAlumno.asistenciasInscripcionServicio , MAPA_ASISTENCIAS_INSCRIPCION
    );
};






export const method = {

    metricasPrincipal : tryCatch( metricasPrincipal ),
    misAlumnos: tryCatch(misAlumnos),
    dataEscuelaAlumno : tryCatch( dataEscuelaAlumno),
    horarioEscuela : tryCatch(horarioEscuela),
    asistenciasInscripcion : tryCatch( asistenciasInscripcion ),

};
