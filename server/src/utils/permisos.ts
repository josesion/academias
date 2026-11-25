import dotenv from 'dotenv';
import jwt, { JwtPayload, VerifyErrors } from 'jsonwebtoken';
import { Response, Request, NextFunction } from 'express';
import { enviarResponseError } from './responseError';
import { tryCatch } from './tryCatch';
import { method as validar } from '../data/usuario.data';
import { method as dataCaja } from '../data/caja.data';

dotenv.config(); 

// 1. Extendemos el objeto Request de Express para que acepte req.usuario sin errores de TypeScript
declare global {
  namespace Express {
    interface Request {
      usuario?: {
        id: number;
        rol: string;
        id_escuela: number;
        /** Rubro de la escuela, consultado desde la BD al validar el usuario. */
        rubro?: string;
        tipo : string
        flayer : number
        /** Login del usuario. OpcIONAL a propósito: los tokens emitidos antes
         *  de la spec 011 no lo traen y siguen siendo válidos hasta que expiren
         *  (60 min el JWT, 1 día la cookie). Cuando falta, `logs_eventos`
         *  guarda `usuario_nom` NULL y el listado lo resuelve con el
         *  `LEFT JOIN usuarios`. */
        usuario?: string;
        /** ID de la caja abierta de la escuela. Lo pobla `validarCajaAbierta`
         *  consultando la BD por `id_escuela`. Opcional a propósito: solo está
         *  presente cuando la ruta usa ese middleware. */
        id_caja?: number;
      };
    }
  }
}

// 2. Envolvemos el middleware en tu tryCatch para manejar errores asíncronos de la BD
const validarPermiso = tryCatch(async (req: Request, res: Response, next: NextFunction) => {
    // Obtiene el token de las cookies de la petición.
    const { token } = req.cookies;
    const clave = process.env.JWT_CLAVE;
       
    if (!token) {
        return enviarResponseError(res, 401, "Sin token, no autorizado");
    }

    // Guard clause: token debe ser string no vacío (evita excepción síncrona en jwt.verify)
    if (typeof token !== 'string' || token.trim() === '') {
        return enviarResponseError(res, 401, "Token inválido");
    }

    if (!clave) {
        return enviarResponseError(res, 500, "Clave JWT no configurada en el servidor");
    }

    // 3. Promesificamos o manejamos la verificación del JWT
    jwt.verify(token, clave, async (err: VerifyErrors | null, usuario: JwtPayload | string | undefined) => {
        if (err) {
            return enviarResponseError(res, 403, "Token invalido");
        }

        if (usuario && typeof usuario !== 'string') {
            // usuario.id ahora viene como número desde el payload del login
            const idUsuario = usuario.id; 

            // El login solo se copia si viene como texto: si el token es viejo
            // (sin `usuario`) queda `undefined` en vez de un string basura
            const nombreUsuario = typeof usuario.usuario === 'string' ? usuario.usuario : undefined;

            // Validamos contra la BD si el usuario sigue existiendo/está activo
            const id = await validar.buscarIdUsuario(idUsuario);

            if (id.error === false) {
                // 4. ¡LA MAGIA!  todo el payload decodificado en el objeto req
                // Ahora viajan el ID, el ROL, la ESCUELA y el LOGIN directo al
                // controlador. El login es lo que permite que los errores se
                // registren con el nombre real en `logs_eventos` (spec 011)
                req.usuario = {
                    id: usuario.id,
                    rol: usuario.rol,
                    id_escuela: usuario.id_escuela,
                    rubro: id.data?.rubro,
                    tipo : usuario.tipo,
                    flayer : usuario.flayer,
                    usuario: nombreUsuario
                };

                next(); // Pase libre al controlador
            } else {
                return enviarResponseError(res, 400, "ID no aprobada");
            }
        }
    });
});

export { validarPermiso };

/**
 * Middleware de AUTORIZACIÓN: solo deja pasar a `rol === 'administrador'`.
 *
 * Va DESPUÉS de `validarPermiso`, que es quien llena `req.usuario` con el payload
 * del token. Si el rol no coincide responde 403 `PROHIBIDO`.
 *
 * @returns {Promise<void>} Resuelve tras llamar a `next()` o tras enviar el 403.
 */
const soloAdministrador = async (req: Request, res: Response, next: NextFunction) => {

    if (req.usuario?.rol !== "administrador") {
        return enviarResponseError(res, 403, "No autorizado : se requiere rol administrador.", "PROHIBIDO");
    };

    next();
};

/**
 * Middleware de AUTORIZACION: solo deja pasar a `rol === 'alumno'`.
 *
 * Va DESPUES de `validarPermiso`, que es quien llena `req.usuario` con el
 * payload del token. Si el rol no coincide responde 403 `PROHIBIDO`.
 *
 * Es el de `GET /api/anuncio_lista_publico`: el listado que se muestra en la
 * pantalla principal del alumno. A deliberidad NO usa el endpoint del
 * administrador: ese trae filtros, paginacion y escribe/borra, y el alumno solo
 * tiene que LEER. Asi el dia que se quieran cambiar las reglas del listado
 * publico no hay que tocar la pantalla del administrador (spec 019).
 */
const soloAlumno = async (req: Request, res: Response, next: NextFunction) => {

    if (req.usuario?.rol !== "alumno") {
        return enviarResponseError(res, 403, "No autorizado : se requiere rol alumno.", "PROHIBIDO");
    };

    next();
};

/**
 * Restringe el acceso al rol "usuario" (dueño de la escuela).
 * Cualquier otro rol (alumno, administrador) recibe 403 PROHIBIDO.
 *
 * Va DESPUES de `validarPermiso`, que es quien llena `req.usuario` con el
 * payload del token. Deja la intencion escrita en la ruta aunque hoy
 * `verificarPlan` ya bloquee a los otros roles por su `tipo` (spec 048).
 */
const soloUsuario = async (req: Request, res: Response, next: NextFunction) => {

    if (req.usuario?.rol !== "usuario") {
        return enviarResponseError(res, 403, "No autorizado : se requiere rol usuario.", "PROHIBIDO");
    };

    next();
};

/**
 * Middleware que verifica si la escuela del usuario tiene una caja abierta.
 *
 * Va DESPUÉS de `validarPermiso`, que ya pobla `req.usuario.id_escuela`.
 * Consulta la BD directamente (sin pasar por servicio) para obtener el
 * `id_caja` de la caja abierta. Si no hay caja, bloquea con 403.
 *
 * @returns {Promise<void>} Resuelve tras llamar a `next()` o tras enviar el 403.
 */
const validarCajaAbierta = async (req: Request, res: Response, next: NextFunction) => {
    const id_escuela = req.usuario?.id_escuela;

    if (!id_escuela) {
        return enviarResponseError(res, 400, "ID de escuela no disponible", "ID_ESCUELA_FALTA");
    }

    const resultado = await dataCaja.idCajaAbierta({ id_escuela });
   
    if (resultado.code === "ID_CAJA_EXISTE" && resultado.data) {
        req.usuario!.id_caja = resultado.data.id_caja;
        return next();
    }

    return enviarResponseError(res, 403, "No hay caja abierta", "SIN_CAJA_ABIERTA");
};


export const method = {
    validarPermiso: tryCatch(validarPermiso),
    soloAdministrador: tryCatch(soloAdministrador),
    soloAlumno: tryCatch(soloAlumno),
    soloUsuario: tryCatch(soloUsuario),
    validarCajaAbierta: tryCatch(validarCajaAbierta)
}