import { CodigoEstadoHTTP } from "../tipados/generico"; 

const ERROR_SERVIDOR = { status : CodigoEstadoHTTP.ERROR_INTERNO_SERVIDOR ,
                         msg : "Error interno de servidor , intente nuevamente" } as const;


export const MAPA_METRICAS_ALUMNOS : Record<string , { status : CodigoEstadoHTTP, msg  : string }> = {

    ERROR_SERVIDOR,

    "ALUMNO_NO_PERTENECE": { status: CodigoEstadoHTTP.PROHIBIDO, msg: "El alumno indicado no pertenece a la cuenta autenticada." },

    "CUENTA_SIN_ALUMNOS": { status: CodigoEstadoHTTP.NO_ENCONTRADO, msg: "La cuenta no tiene alumnos vinculados." },
 
   "CORREO_INVALIDO_SERVIDOR" : {
            status: CodigoEstadoHTTP.NO_AUTORIZADO,
            msg: "Problemas con el correo/dni."
        },    

    "METRICAS_PRINCIPALES_OK" : {
            status: CodigoEstadoHTTP.OK,
            msg: "Metricas ok."
        },

};                          


export const MAPA_INFO_ESCUELA : Record<string , { status : CodigoEstadoHTTP, msg  : string }> = {

    ERROR_SERVIDOR,

    "ALUMNO_NO_PERTENECE": { status: CodigoEstadoHTTP.PROHIBIDO, msg: "El alumno indicado no pertenece a la cuenta autenticada." },

    "CUENTA_SIN_ALUMNOS": { status: CodigoEstadoHTTP.NO_ENCONTRADO, msg: "La cuenta no tiene alumnos vinculados." },
 
   "CORREO_INVALIDO_SERVIDOR" : {
            status: CodigoEstadoHTTP.NO_AUTORIZADO,
            msg: "Problemas con el correo/dni."
        },    

    "DATA_ESCUELA_OK" : {
            status: CodigoEstadoHTTP.OK,
            msg: "Info Escuela ok."
        },

}; 

export const MAPA_HORARIO_ESCUELA : Record<string , { status : CodigoEstadoHTTP, msg  : string }> = {

    ERROR_SERVIDOR,


    "HORARIO_ESCUELA_OK" : {
            status: CodigoEstadoHTTP.OK,
            msg: "Info Escuela horario ok."
        },

}; 

export const MAPA_ASISTENCIAS_INSCRIPCION : Record<string , { status : CodigoEstadoHTTP, msg  : string }> = {

    ERROR_SERVIDOR,

    "SIN_ASISTENCIAS_INSCRIPCION" : {
            status: CodigoEstadoHTTP.NO_ENCONTRADO,
            msg: "La inscripción no tiene asistencias registradas."
        },

    "ASISTENCIAS_INSCRIPCION_OK" : {
            status: CodigoEstadoHTTP.OK,
            msg: "Asistencias de la inscripción ok."
        },

};

export const MAPA_MIS_ALUMNOS: Record<string, { status: CodigoEstadoHTTP; msg: string }> = {
    ERROR_SERVIDOR,

    "MIS_ALUMNOS_OK": {
        status: CodigoEstadoHTTP.OK,
        msg: "Alumnos vinculados obtenidos correctamente."
    },

    "CUENTA_SIN_ALUMNOS": {
        status: CodigoEstadoHTTP.NO_ENCONTRADO,
        msg: "La cuenta no tiene alumnos vinculados."
    }
};