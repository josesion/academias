import { performance } from "perf_hooks";
import { NextFunction, Request, Response } from "express";
import { registrarRespuestaHttp } from "../Servicio/telemetria.servicio";
import { obtenerRuta } from "./registroPeticion";

/** Crea el middleware que mide una respuesta hasta que Express emite `finish`. */
export const crearTelemetriaHttp = (
    ahora: () => number = () => performance.now(),
) => (req: Request, res: Response, next: NextFunction): void => {
    const inicio = ahora();

    res.on("finish", () => {
        const idEscuela = req.usuario?.id_escuela;

        registrarRespuestaHttp({
            metodo: req.method,
            ruta: obtenerRuta(req),
            statusCode: res.statusCode,
            duracionMs: ahora() - inicio,
            ...(idEscuela === undefined ? {} : { id_escuela: idEscuela }),
        });
    });

    next();
};

/** Instancia global instalada antes del limitador y de las rutas de la aplicación. */
export const telemetriaHttp = crearTelemetriaHttp();