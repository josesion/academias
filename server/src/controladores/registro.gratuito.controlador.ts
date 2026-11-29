import { Request, Response } from "express";
import { handleControladores } from "../utils/handleControladores";
import { tryCatch } from "../utils/tryCatch";
import { method as servicioRegistro } from "../Servicio/registro.gratuito.servicio";
import { MAPA_REGISTRO_GRATUITO } from "../respuestas/registro.gratuito";

const disponibilidadUsuario = async (req: Request, res: Response) => {
    const data = { usuario: req.params.usuario };
    await handleControladores(res, data, servicioRegistro.disponibilidadUsuario, MAPA_REGISTRO_GRATUITO);
};

/**
 * Registra una escuela y adapta la portada multipart opcional al contrato del Servicio.
 *
 * @async
 * @function registroGratuito
 * @param req - Petición multipart con los datos de registro y la portada opcional.
 * @param res - Respuesta HTTP de Express.
 * @returns {Promise<void>} Resuelve cuando el Servicio responde.
 * @example
 * await handleControladores(res, data, servicioRegistro.registroGratuito, MAPA_REGISTRO_GRATUITO);
 */
const registroGratuito = async (req: Request, res: Response) => {
    const portada = req.file
        ? {
            buffer: req.file.buffer,
            tipo: req.file.mimetype,
            size: req.file.size,
            nombre: req.file.originalname,
        }
        : undefined;
    const data = { ...req.body, portada };
    await handleControladores(res, data, servicioRegistro.registroGratuito, MAPA_REGISTRO_GRATUITO);
};

export const method = {
    disponibilidadUsuario: tryCatch(disponibilidadUsuario),
    registroGratuito: tryCatch(registroGratuito),
};
