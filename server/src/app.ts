import express, {Express, NextFunction, Response , Request} from "express";
import { z } from "zod";
import cookieParser from "cookie-parser";
import cors from "cors";


import { ClientError } from "./utils/error";
import { enviarResponseError } from "./utils/responseError";
import { registroPeticion, obtenerRuta } from "./middleware/registroPeticion";
import { telemetriaHttp } from "./middleware/telemetriaHttp";
import { registrarErrorHttp500 } from "./Servicio/telemetria.servicio";

import { globalLimiter } from "./middleware/rateLimite";

/**  RUTAS PARA EL ADMINISTRATIVO DE LA APP */

import planesUsuariosRuta from "./rutas/planes.usuarios";
import adminRutas from "./rutas/admin.ruta";
import usuarioRutas from "./rutas/usuario.ruta";
import planesRutas from "./rutas/plan.ruta";
import loginRutas from "./rutas/login.rutas";
import authRutas from "./rutas/auth.ruta";
import alumnoRutas from "./rutas/alumno.ruta";
import tutorRutas from "./rutas/tutores.ruta";
import profesorRutas from "./rutas/profesores.ruta";
import nivelRutas from "./rutas/nivel.ruta";
import salasRutas from "./rutas/salas.ruta";
import chatRutas from "./rutas/chat.ruta";
import tipoRutas from  "./rutas/tipo.ruta";
import categoriasCajasRutas from "./rutas/categorias.cajas";
import cuentasCajaRutas  from "./rutas/cuentas.escuelas";



import cajasRutas from "./rutas/caja.rutas"

import inscripciones from "./rutas/inscripciones";
import horarios from "./rutas/horarios.ruta";
import horariosGym from "./rutas/horarios_gym.ruta";
import asistencias  from "./rutas/asistencias";
import plantillas  from "./rutas/plantillas.ruta";
import metricas  from "./rutas/metricas.ruta";
import listaCajas from "./rutas/listaCaja.ruta";

import historial from "./rutas/historial.ruta";
import flayer   from "./rutas/flayer.ruta";
import logEventosRutas from "./rutas/log.ruta";

/** RUTAS DE LA PLATAFORMA (spec 015) - solo rol administrador */

import anuncioRuta from "./rutas/anuncio.ruta";
import empresaRuta from "./rutas/empresa.ruta";


import protectRutas from "./rutas/protegida.rutas";
/** RUTAS PARA EL ALUMNO  */

import  principalAlumnos from "./rutas/metricas.alumnos.principal.rutas";

/** RUTAS ADMINISTRADOR */

import  administradorPlanes from "./rutas/planes_saas.ruta";
import  subcripciones from "./rutas/supcripcion.escuelas";
import  usuarioAdmin from "./rutas/usuarioAdmin.ruta";
import registroGratuitoRuta from "./rutas/registro.gratuito.ruta";
import escuelasPublicasRuta from "./rutas/escuelas.publicas.ruta";
import saludRuta from "./rutas/salud.ruta";


const app : Express = express();

// Se instala antes del limitador y las rutas para medir también respuestas tempranas de middleware.
app.use(telemetriaHttp);





// Y sin caché, para que el browser no reintente nunca contra el servidor.
// Se aplica a TODO (incluido el 204 de "sin eventos"), que no tiene ETag igual.
app.use(( _req , res , next )=>{
    res.setHeader("Cache-Control", "no-store");
    next();
});



import logger from "./utils/logger";

 
app.use(cors({
    origin: (origin, callback) => {
        const frontendUrl = process.env.URL_CLIENTE?.replace(/\/+$/, '');
        const allowedOrigins = [
            frontendUrl,
            'http://localhost:5173',
            'http://127.0.0.1:5173',
            'http://192.168.1.12:5173'
        ].filter(Boolean) as string[];

        const isAllowed = !origin
            || allowedOrigins.includes(origin)
            || origin.endsWith('.vercel.app')
            || origin.endsWith('.up.railway.app')
            || origin.endsWith('elphis.lat')
            || origin.includes('localhost')
            || origin.includes('127.0.0.1')
            || origin.includes('192.168.');

        if (isAllowed) {
            callback(null, origin);
        } else {
            callback(new Error('Bloqueado por CORS'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
/** 
app.use(cors({
    origin: "https://academias-client-production.up.railway.app",
    credentials: true,
}));
*/

app.use(express.json());
app.use(cookieParser());

// Keep-Alive para Render (cron externo cron-job.org): público, sin auth, sin BD.
// Se registra ANTES del middleware de logging para no generar fila en logs_eventos
// en cada ping (cada 10 min) y mantener el endpoint realmente ligero.
app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});


app.set("trust proxy", 1);
app.use(globalLimiter);


// Registra TODA petición en `logs_eventos` (sale de acá solo el método, la ruta,
// el estado y la duración; nunca headers, cookies ni body)
app.use(registroPeticion);

app.use(alumnoRutas);
app.use(tutorRutas);
app.use(profesorRutas)
app.use(adminRutas);
app.use(planesRutas);
app.use(usuarioRutas);
app.use(loginRutas);
app.use(authRutas);
app.use(planesUsuariosRuta);
app.use(nivelRutas);
app.use(salasRutas);
app.use(chatRutas);
app.use(horariosGym);
app.use(tipoRutas);
app.use(asistencias);
app.use(plantillas);
app.use(categoriasCajasRutas);
app.use(cuentasCajaRutas);

app.use(cajasRutas);

app.use(inscripciones);
app.use(horarios);
app.use(metricas);
app.use(protectRutas);
app.use(listaCajas)
app.use(historial);
app.use(flayer);

// RUTAS ALUMNOS

app.use(principalAlumnos);

// RUTAS ADMINISTRADOR

app.use(administradorPlanes);
app.use(subcripciones);
app.use(usuarioAdmin);
app.use(saludRuta);

// RUTA DE EVENTOS DEL SISTEMA (logs)
app.use(logEventosRutas);

// RUTAS DE LA PLATAFORMA (spec 015): anuncios y empresas
app.use(anuncioRuta);
app.use(empresaRuta);
app.use(registroGratuitoRuta);
// Listado público de escuelas y gimnasios para el tarjetero del Login (spec 054).
app.use(escuelasPublicasRuta);

export const manejadorErrorGlobal = (err : Error , __req : Request, res : Response , __next : NextFunction): void => {

    let statusCode = 500;
    let message = "Error interno del servidor";
    let code = "INTERNAL_SERVER_ERROR";
    let errorsDetails: any[] | undefined = undefined;

    
        if (err instanceof ClientError) {
            statusCode = err.statusCode;
            message = err.message;
            code = err.code;
        }
        else if (err instanceof z.ZodError) {
            statusCode = 400;
            message = "Error de validación de datos";
            code = "VALIDATION_ERROR";

        errorsDetails = (err as z.ZodError).issues.map(zodIssue => ({
            campo: zodIssue.path.join('.'),
            message: zodIssue.message,
            code: zodIssue.code
        }))
        //  intercepta errores de parseo JSON. del body (ej: `{ "id_plan" : , }`)
        }
        else if (err instanceof SyntaxError && (err as any).status === 400 && 'body' in err) {
             statusCode = 400 ,
             message    =  "Error de sintaxis JSON: El cuerpo de la solicitud no es un JSON válido.", 
             code = "INVALID_JSON_SYNTAX"          
        }else{
            // 1. La identidad sale SIEMPRE del token (`req.usuario`, que completa
                //    `permisos.validarPermiso`), nunca del body ni del query: esos
                //    los manda el cliente y en un GET no existen. Sin sesión
                //    (rutas públicas: login, /api/verificar) queda N/A + Anónimo.
                const id_escuela = __req.usuario?.id_escuela ?? null;
                const id_usuario = __req.usuario?.id ?? null;

                // Snapshot del login: así el evento conserva el nombre aunque la
                // cuenta se renombre o se borre después (la tabla no tiene FK)
                const usuarioNom = __req.usuario?.usuario ?? null;

                // 2. Para el texto del mensaje los ausentes se leen mejor así
                const escuelaTexto = id_escuela ?? "N/A";
                const usuarioTexto = usuarioNom ?? "Anónimo";

                // 3. El logger ahora guarda todo el "ADN" del error
                const rutaError = obtenerRuta(__req);

                logger.error(`[${__req.method}] ${rutaError} | Escuela: ${escuelaTexto} | User: ${usuarioTexto}`, { 
                    origen: "peticion",
                    metodo_http: __req.method,
                    ruta: rutaError,
                    id_escuela,
                    id_usuario,
                    usuario_nom: usuarioNom,
                    mensaje: err.message,
                    stack: err.stack 
                });
        };

    // La captura es adicional al logger global: conserva su comportamiento y la respuesta existente.
    if (statusCode === 500) {
        registrarErrorHttp500({
            metodo: __req.method,
            ruta: obtenerRuta(__req),
            mensaje: message,
        });
    }

    enviarResponseError(res, statusCode, message, code, errorsDetails );
};

app.use(manejadorErrorGlobal);

export default app;