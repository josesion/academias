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
