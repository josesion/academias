import { CodigoEstadoHTTP } from "../tipados/generico"; 

const ERROR_SERVIDOR = { status : CodigoEstadoHTTP.ERROR_INTERNO_SERVIDOR ,
                         msg : "Error interno de servidor , intente nuevamente" } as const ;


export const ERROR_INTERNO_SERVIDOR = {
    status : CodigoEstadoHTTP.ERROR_INTERNO_SERVIDOR,
    msg : "Error en el servidor, por favor intente nuevamente"
} as const;                         


export const MAPA_ALTA_ALUMNO : Record<string , { status : CodigoEstadoHTTP, msg  : string }> = {

    "ERROR_ALTA_PRIMARIA" : { status : CodigoEstadoHTTP.ERROR_INTERNO_SERVIDOR , msg : "Error al dar alta primaria" },

    "ALUMNO_YA_REGISTRADO" : { status : CodigoEstadoHTTP.CONFLICTO , msg : "El alumno ya se encuentra registrado"},

    "CORREO_EXISTENTE" : { status : CodigoEstadoHTTP.CONFLICTO , msg : "El correo ya se encuentra registrado, intente con otro."},

    "TUTOR_EMAIL_EN_USO" : { status : CodigoEstadoHTTP.CONFLICTO , msg : "El correo del tutor ya está asociado a una cuenta incompatible."},

    "TUTOR_DNI_EN_USO" : { status : CodigoEstadoHTTP.CONFLICTO , msg : "El DNI del tutor ya está asociado a otra persona."},

    "ERROR_TRANSACCION" : { status : CodigoEstadoHTTP.ERROR_INTERNO_SERVIDOR , msg : "Error en la creacion de alumno intente nuevamente mas tarde."},

    "REGISTRO_ALUMNO_OK"  : { status : CodigoEstadoHTTP.OK , msg : "Se registro Correctamente el alumno"},

    "ERROR_SERVIDOR" : { status : CodigoEstadoHTTP.ERROR_INTERNO_SERVIDOR , msg : "Error en el servidor , intentar nuevamente." }

}; 

export const MAPA_CONSULTA_CUENTA_EXISTENTE: Record<string, { status: CodigoEstadoHTTP; msg: string }> = {
    "CONSULTA_CUENTA_EXISTENTE_OK": { status: CodigoEstadoHTTP.OK, msg: "Consulta de cuenta completada." },
    "CUENTA_EMAIL_AMBIGUO": { status: CodigoEstadoHTTP.CONFLICTO, msg: "Hay más de una cuenta asociada a ese correo." },
    ERROR_SERVIDOR
};

export const MAPA_VINCULAR_ALUMNO_EXISTENTE: Record<string, { status: CodigoEstadoHTTP; msg: string }> = {
    "ALUMNO_VINCULADO_OK": { status: CodigoEstadoHTTP.OK, msg: "El alumno se vinculó correctamente a esta academia." },
    "ALUMNO_YA_VINCULADO_OK": { status: CodigoEstadoHTTP.OK, msg: "El alumno ya estaba vinculado a esta academia." },
    "ACADEMIA_NO_ENCONTRADA": { status: CodigoEstadoHTTP.NO_ENCONTRADO, msg: "No se encontró la academia de destino." },
    "CUENTA_NO_ENCONTRADA": { status: CodigoEstadoHTTP.NO_ENCONTRADO, msg: "No se encontró una cuenta compatible con ese correo." },
    "CUENTA_EMAIL_AMBIGUO": { status: CodigoEstadoHTTP.CONFLICTO, msg: "Hay más de una cuenta asociada a ese correo." },
    "MENOR_NO_ASOCIADO_TUTOR": { status: CodigoEstadoHTTP.ENTIDAD_NO_PROCESABLE, msg: "El menor seleccionado no pertenece a la cuenta del tutor." },
    "PIN_ASISTENCIA_EN_USO": { status: CodigoEstadoHTTP.CONFLICTO, msg: "El PIN de asistencia ya está usado en esta academia." },
    "ERROR_TRANSACCION": { status: CodigoEstadoHTTP.ERROR_INTERNO_SERVIDOR, msg: "No se pudo completar el vínculo. Intentá nuevamente." },
    ERROR_SERVIDOR
};

export const MAPA_MOD_ALUMNO : Record<string , { status : CodigoEstadoHTTP, msg  : string }> = {
    
    "ALUMNO_MODIFICAR_OK" : { status : CodigoEstadoHTTP.OK, msg : "Modificacion Correcta."},

    "ALUMNO_DNI_REQUERIDO" : { status : CodigoEstadoHTTP.SOLICITUD_INCORRECTA, msg : "El DNI del alumno es obligatorio para modificarlo."},

    "ALUMNO_SIN_TUTOR" : { status : CodigoEstadoHTTP.ENTIDAD_NO_PROCESABLE, msg : "El menor no tiene un tutor asociado."},

    "ALUMNO_NO_EXISTE" : { status : CodigoEstadoHTTP.NO_ENCONTRADO, msg : "No se encontró el alumno indicado."},

    "ALUMNO_TIPO_INMUTABLE" : { status : CodigoEstadoHTTP.SOLICITUD_INCORRECTA, msg : "No se puede cambiar el tipo de un alumno existente."},

    "ALUMNO_DATOS_REQUERIDOS" : { status : CodigoEstadoHTTP.SOLICITUD_INCORRECTA, msg : "El correo y celular del alumno son obligatorios."},

    ERROR_SERVIDOR
};

export const MAPA_ESTADO_ALUMNO : Record<string , { status : CodigoEstadoHTTP, msg  : string }> = {
    
   "CAMBIO_ESTADO_ALUMNO_OK" : { status : CodigoEstadoHTTP.OK, msg : "Modificacion de estado Correcta."},

    ERROR_SERVIDOR
};

export const MAPA_LISTAR_ALUMNOS : Record<string , { status : CodigoEstadoHTTP, msg  : string }> = {

    "ALUMNO_LISTED_OK" : { status : CodigoEstadoHTTP.OK, msg : "Listado de alumnos obtenido correctamente."},

    "ALUMNO_LISTADO_VACIO" : { status : CodigoEstadoHTTP.NO_ENCONTRADO, msg : "Sin alumnos en esta lista."},   

    ERROR_SERVIDOR
};


export const MAPA_LISTAR_SIN_PAGINACION_ALUMNOS : Record<string , { status : CodigoEstadoHTTP, msg  : string }> = {

    "ALUMNO_LISTED_OK" : { status : CodigoEstadoHTTP.OK, msg : "Listado de alumnos obtenido correctamente."},
   
    "ALUMNO_LISTADO_VACIO" : { status : CodigoEstadoHTTP.NO_ENCONTRADO, msg : "Sin alumnos en esta lista."},    

    ERROR_SERVIDOR
};
