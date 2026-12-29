import { tryCatchDatos } from "../utils/tryCatchBD";
import { method as dataMetricasAlumno } from "../data/metricas.alumnos.data";
import { method as dataFlayer } from "../data/flayer.data";

import { EscuelaAlumnoRow, EscuelaAlumnoDBRow, ClaseProgramadaRow, EscuelaData, InscripcionActualData, PlanEscuelaData,  HorarioClaseData, AsistenciaInscripcionRow} from "../data/metricas.alumnos.data";
import { MetricasAlumnoSchema, MetricasAlumnosInputs,
         DataEscuelaInputs, DataEscuelaSchema,
         IdEscuelaInputs, IdEscuelaSchema,
         AsistenciasInscripcionSchema, AsistenciasInscripcionInputs,
         MisAlumnosSchema, MisAlumnosInputs,
 } from "../squemas/metricas.alumno"; 
import { TipadoData } from "../tipados/tipado.data";
import { FlayerDataResult  } from "../data/flayer.data";
import { AlumnoTutorRow } from "../data/metricas.alumnos.data";

export interface  RespuestaMetricasAlumnos {
     /** Escuelas del alumno con rubro, logo y portada, además de los datos de su inscripción activa. */
     escuelas : EscuelaAlumnoRow[] | null | undefined ,
     clasesHoy : ClaseProgramadaRow[] | null | undefined ,
     clasesProgramadas : ClaseProgramadaRow[] | null | undefined ,
     flayers  : FlayerDataResult[] | null | undefined, // por el momento 
};

const resolverDniAlumno = async (
    id_usuario: number,
    dni_alumno?: string
): Promise<TipadoData<{ dni_alumno: number }>> => {
    if (dni_alumno !== undefined) {
        const alumnoAutorizado = await dataMetricasAlumno.verificarAlumnoPertenece(
            id_usuario,
            Number(dni_alumno)
        );
        if (alumnoAutorizado.code !== "ALUMNO_PERTENECE_EXISTE" || !alumnoAutorizado.data) {
            return {
                error: true,
                message: "El alumno indicado no pertenece a la cuenta autenticada.",
                code: "ALUMNO_NO_PERTENECE"
            };
        }

        return {
            error: false,
            message: "Alumno autorizado.",
            data: alumnoAutorizado.data,
            code: "ALUMNO_AUTORIZADO"
        };
    }

    const hijos = await dataMetricasAlumno.misAlumnos(id_usuario);
    if (hijos.code === "MIS_ALUMNOS_LISTED" && hijos.data?.length) {
        return {
            error: false,
            message: "Hijo predeterminado resuelto.",
            data: { dni_alumno: hijos.data[0].dni_alumno },
            code: "ALUMNO_AUTORIZADO"
        };
    }

    if (hijos.code !== "NO_ACTIVE_MIS_ALUMNOS") {
        return { error: true, message: "Error al resolver los alumnos de la cuenta.", code: "ERROR_SERVIDOR" };
    }

    const alumnoAdulto = await dataMetricasAlumno.obtenerDniAlumnoPorUsuario(id_usuario);
    if (alumnoAdulto.code === "ALUMNO_CUENTA_EXISTE" && alumnoAdulto.data) {
        return {
            error: false,
            message: "Alumno propio resuelto.",
            data: alumnoAdulto.data,
            code: "ALUMNO_AUTORIZADO"
        };
    }

    if (alumnoAdulto.code === "ALUMNO_CUENTA_NO_EXISTE") {
        return { error: true, message: "La cuenta no tiene alumnos vinculados.", code: "CUENTA_SIN_ALUMNOS" };
    }

    return { error: true, message: "Error al resolver el alumno de la cuenta.", code: "ERROR_SERVIDOR" };
};

const misAlumnosServicio = async (
    data: MisAlumnosInputs
): Promise<TipadoData<AlumnoTutorRow[]>> => {
    const datosValidados = MisAlumnosSchema.parse(data);
    const resultado = await dataMetricasAlumno.misAlumnos(datosValidados.id_usuario);

    if (resultado.code === "MIS_ALUMNOS_LISTED" && resultado.data?.length) {
        return {
            error: false,
            message: "Alumnos vinculados obtenidos correctamente.",
            data: resultado.data,
            code: "MIS_ALUMNOS_OK"
        };
    }

    if (resultado.code === "NO_ACTIVE_MIS_ALUMNOS") {
        return { error: true, message: "La cuenta no tiene alumnos vinculados.", code: "CUENTA_SIN_ALUMNOS" };
    }

    return { error: true, message: "Error al obtener los alumnos vinculados.", code: "ERROR_SERVIDOR" };
};


/**
 * Métricas principales del alumno: sus escuelas (con los datos de la
 * inscripción activa: plan, vencimiento, días restantes, % de clases, rubro, logo y portada),
 * las clases programadas de la semana, las clases de hoy y los flayers.
 *
 * @param {MetricasAlumnosInputs} data - Identidad autenticada y DNI opcional seleccionado.
 * @returns {Promise<TipadoData<RespuestaMetricasAlumnos>>} Métricas del alumno.
 */
const metricasAlumnoPrincipal = async ( data : MetricasAlumnosInputs)
: Promise<TipadoData<RespuestaMetricasAlumnos>> => {

    const correoValidado : MetricasAlumnosInputs = MetricasAlumnoSchema.parse( data );

    const resolverAlumno = await resolverDniAlumno(correoValidado.id_usuario, correoValidado.dni_alumno);
    if (resolverAlumno.error || !resolverAlumno.data) {
        return { error: true, message: resolverAlumno.message, code: resolverAlumno.code };
    }
    const dni = resolverAlumno.data.dni_alumno;
    
    const [respuestaMetricas, respuestaClasesProgramadas, respuestaFlayers] = await Promise.all([
            dataMetricasAlumno.obtenerEscuelasPorAlumno(dni),
            dataMetricasAlumno.obtenerClasesEscuelasProgramadas(dni),
            dataFlayer.getFlayerAlumnos(dni)
        ]);
    

    const metricasAlumnos : EscuelaAlumnoRow[] | null | undefined  = respuestaMetricas.code === 'METRICAS_ESCEULAS_ALUMNOS_LISTED'
                             ? respuestaMetricas.data?.map((escuela: EscuelaAlumnoDBRow) => {
                                 const { public_id, public_id_portada, ...datosEscuela } = escuela;
                                 const urlBaseR2 = process.env.R2_PUBLIC_URL?.replace(/\/+$/, "");
                                 return {
                                     ...datosEscuela,
                                     url_imagen: public_id?.startsWith("logo_escuela/") && urlBaseR2
                                         ? `${urlBaseR2}/${public_id}`
                                         : datosEscuela.url_imagen,
                                     url_portada: public_id_portada && urlBaseR2
                                         ? `${urlBaseR2}/${public_id_portada}`
                                         : null,
                                 };
                             })
                             : null 
      
    const clasesProgramadas : ClaseProgramadaRow[] | null = respuestaClasesProgramadas.code === "METRICAS_CLASES_PROGRAMADAS_LISTED"
                             ? respuestaClasesProgramadas.data ?? null
                             : null;

    const diasMapeo = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
    const diaActual = diasMapeo[new Date().getDay()];
    const clasesHoy = clasesProgramadas?.filter((clase) => clase.dia_semana === diaActual) ?? null;
   
    const flayers : FlayerDataResult[] | null | undefined  = respuestaFlayers.code === "GET_FLAYERS_LISTED"
                             ? respuestaFlayers.data
                             : null;    
    
    if (  metricasAlumnos !== undefined || clasesProgramadas !== undefined) {
            return {
                error: false,
                message: "Métricas obtenidas correctamente.",
                code: "METRICAS_PRINCIPALES_OK",
                data: {
                    escuelas: metricasAlumnos,
                    clasesHoy: clasesHoy,
                    clasesProgramadas: clasesProgramadas,
                    flayers: flayers
                }
            };
    } ;         
                        
    return {
        error: true, 
        message : "Error en el servidor, metricas alumnos.",
        code : "ERROR_SERVIDOR"
    };                         
};


export interface ResultInfoEscuela {

    /** Datos de la cabecera de la escuela (propietario, razón social, logo, etc.). */
    heroEscuela : EscuelaData | null | undefined,
    flayer : FlayerDataResult[] | null | undefined,
    inscripcion :InscripcionActualData | null | undefined,
    planes :  PlanEscuelaData[] | null | undefined

};

/**
 * Datos de la pantalla de una escuela: hero (datos de la escuela + logo),
 * flayers, inscripción actual del alumno y planes activos.
 *
 * @param {DataEscuelaInputs} data - Identidad autenticada, id de escuela y DNI opcional.
 * @returns {Promise<TipadoData<ResultInfoEscuela>>} Datos de la escuela.
 */
const dataEscuelaServicio = async ( data : DataEscuelaInputs )
:Promise<TipadoData<ResultInfoEscuela>> =>{

    const validarData : DataEscuelaInputs = DataEscuelaSchema.parse( data);
   
    const resolverAlumno = await resolverDniAlumno(validarData.id_usuario, validarData.dni_alumno);
    if (resolverAlumno.error || !resolverAlumno.data) {
        return { error: true, message: resolverAlumno.message, code: resolverAlumno.code };
    }

    const dataInscripcion ={
        ...validarData,
        dni_alumno : resolverAlumno.data.dni_alumno,
    };

    const [ infoEscuela , infoFlayers, infoInscripcion, infoPlanes ] = await Promise.all([
         dataMetricasAlumno.dataEscuela( validarData.id_escuela),
         dataFlayer.getFlayerEscuela( validarData.id_escuela),
         dataMetricasAlumno.inscripcionActual(dataInscripcion),
         dataMetricasAlumno.planesActivos(validarData.id_escuela)   
    ]);
    

    const heroEscuela : EscuelaData | null | undefined = infoEscuela.code === 'DATA_ESCUELA_EXISTE'
                        ? infoEscuela.data
                        : null ;  

    const flayerEscuela : FlayerDataResult[] | null | undefined = infoFlayers.code === 'GET_FLAYERS_LISTED'
                        ? infoFlayers.data
                        : null ;

    const inscripcion : InscripcionActualData | null | undefined = infoInscripcion.code === 'INSCRIPCION_ACTUAL_EXISTE'
                        ? infoInscripcion.data
                        : null ;                   

    const planes : PlanEscuelaData[] | null | undefined = infoPlanes.code === 'PLANES_ACTIVOS_LISTED'
                        ? infoPlanes.data
                        : null ;
    
  
    if ( heroEscuela !== undefined || flayerEscuela !== undefined || inscripcion !== undefined || planes !== undefined ){
        return {
            error : false,
            message : "Data de escuela obtenida correctamente.",
            code : "DATA_ESCUELA_OK",
            data :{
                heroEscuela : heroEscuela,
                flayer : flayerEscuela,
                inscripcion : inscripcion,
                planes : planes 
            }
        };
    };                    
    
    return {
        error: true, 
        message : "Error en el servidor, Data de escuela.",
        code : "ERROR_SERVIDOR"
    };                         

};


const horarioEscuelaServicio = async ( data : IdEscuelaInputs)
:Promise<TipadoData<HorarioClaseData[] | null >> =>{

    const validarData  : IdEscuelaInputs = IdEscuelaSchema.parse(data);

    const resultHorario = await dataMetricasAlumno.horarioEscuela(validarData.id_escuela);
    const infoHorario :  HorarioClaseData[] | null | undefined  = resultHorario.code === 'HORARIO_ESCUELA_LISTED' 
                        ?  resultHorario.data
                        : null;
  
    if ( infoHorario !== undefined ){
        return {
            error : false, 
            message : "Horario de escuela ok.",
            data : infoHorario,
            code : "HORARIO_ESCUELA_OK"
        };
    }; 

    return {
        error: true, 
        message : "Error en el servidor, Horarios escuela.",
        code : "ERROR_SERVIDOR"
    };     

};




/**
 * Servicio del historial de asistencias de una inscripción.
 *
 * Valida el input con Zod (el `id_inscripcion` viaja por params como texto:
 * un `Number("abc")` da `NaN` y Zod responde 400), aplica la paginación por
 * defecto y traduce los códigos del hook a los del MAPA.
 *
 * @param {AsistenciasInscripcionInputs} data - Input validado por `AsistenciasInscripcionSchema`.
 * @returns {Promise<TipadoData<AsistenciaInscripcionRow[] | null>>}
 * Retorna un objeto tipado con el resultado de la consulta.
 *
 * @returns.code ASISTENCIAS_INSCRIPCION_OK - Hay asistencias registradas.
 * @returns.code SIN_ASISTENCIAS_INSCRIPCION - La inscripción no tiene asistencias.
 * @returns.code ERROR_SERVIDOR - Respaldo ante cualquier code inesperado.
 */
const asistenciasInscripcionServicio = async ( data : AsistenciasInscripcionInputs )
:Promise<TipadoData<AsistenciaInscripcionRow[] | null >> =>{

    const validarData = AsistenciasInscripcionSchema.parse( data );

    const resultAsistencias = await dataMetricasAlumno.asistenciasPorInscripcion(
        validarData.id_inscripcion,
        validarData.page,
        validarData.limit
    );

    // Sin filas el hook responde NO_ACTIVE_* (error true + data []).
    if ( resultAsistencias.code === "NO_ACTIVE_ASISTENCIAS_INSCRIPCION" ){
        return {
            error : true,
            message : "La inscripción no tiene asistencias registradas.",
            code : "SIN_ASISTENCIAS_INSCRIPCION"
        };
    };

    const asistencias : AsistenciaInscripcionRow[] | null | undefined  = resultAsistencias.code === 'ASISTENCIAS_INSCRIPCION_LISTED' 
                        ? resultAsistencias.data
                        : null;

    if ( asistencias !== undefined && asistencias !== null ){
        return {
            error : false, 
            message : "Asistencias de la inscripción ok.",
            data : asistencias,
            code : "ASISTENCIAS_INSCRIPCION_OK"
        };
    }; 

    return {
        error: true, 
        message : "Error en el servidor, asistencias de inscripción.",
        code : "ERROR_SERVIDOR"
    };     
};




export const method = {

    metricasAlumnoPrincipal : tryCatchDatos( metricasAlumnoPrincipal ),
    misAlumnosServicio : tryCatchDatos(misAlumnosServicio),
    dataEscuelaServicio : tryCatchDatos( dataEscuelaServicio),
    horarioEscuelaServicio : tryCatchDatos( horarioEscuelaServicio),
    asistenciasInscripcionServicio : tryCatchDatos( asistenciasInscripcionServicio ),

};