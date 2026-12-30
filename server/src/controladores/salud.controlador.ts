import { Request, Response } from "express";
import { handleControladores } from "../utils/handleControladores";
import { tryCatch } from "../utils/tryCatch";
import { method as servicioSalud } from "../Servicio/salud.servicio";
import { MAPA_SALUD } from "../respuestas/salud";

/** Envía al cliente el diagnóstico de salud mediante el mapa de respuestas común. */
const obtenerSalud = async (_req: Request, res: Response): Promise<void> => {
    await handleControladores(res, {}, servicioSalud.obtenerSalud, MAPA_SALUD);
};

/** Solicita la limpieza de los buffers en memoria y entrega la respuesta estándar. */
const limpiarAlertas = async (_req: Request, res: Response): Promise<void> => {
    await handleControladores(res, {}, servicioSalud.limpiarAlertas, MAPA_SALUD);
};

export const method = {
    obtenerSalud: tryCatch(obtenerSalud),
    limpiarAlertas: tryCatch(limpiarAlertas),
};