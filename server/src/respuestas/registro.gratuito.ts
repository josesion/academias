import { CodigoEstadoHTTP } from "../tipados/generico";

export const MAPA_REGISTRO_GRATUITO: Record<string, { status: CodigoEstadoHTTP, msg: string }> = {
    "REGISTRO_GRATUITO_OK": { status: CodigoEstadoHTTP.OK, msg: "Registro creado correctamente" },
    "USUARIO_EXISTE": { status: CodigoEstadoHTTP.CONFLICTO, msg: "El usuario ya existe" },
    "DNI_YA_REGISTRADO": { status: CodigoEstadoHTTP.CONFLICTO, msg: "El DNI ya está registrado" },
    "CORREO_YA_REGISTRADO": { status: CodigoEstadoHTTP.CONFLICTO, msg: "El correo ya está registrado" },
    "FORMATO_IMAGEN_INVALIDO": { status: CodigoEstadoHTTP.SOLICITUD_INCORRECTA, msg: "El formato de la portada no está permitido." },
    "TAMANO_IMAGEN_INVALIDO": { status: CodigoEstadoHTTP.ENTIDAD_NO_PROCESABLE, msg: "La portada no puede superar los 2 MB." },
    "ERROR_SUBIR_IMAGEN": { status: CodigoEstadoHTTP.ERROR_INTERNO_SERVIDOR, msg: "No se pudo subir la imagen a Cloudflare R2." },
    "PLAN_NO_ENCONTRADO": { status: CodigoEstadoHTTP.ERROR_INTERNO_SERVIDOR, msg: "Plan gratuito no encontrado" },
    "USUARIO_DISPONIBLE": { status: CodigoEstadoHTTP.OK, msg: "Usuario disponible" },
    "USUARIO_NO_DISPONIBLE": { status: CodigoEstadoHTTP.OK, msg: "Usuario no disponible" },
    "VALIDATION_ERROR": { status: CodigoEstadoHTTP.SOLICITUD_INCORRECTA, msg: "Error de validación" },
    "ERROR_SERVIDOR": { status: CodigoEstadoHTTP.ERROR_INTERNO_SERVIDOR, msg: "Error en el servidor" },
};
