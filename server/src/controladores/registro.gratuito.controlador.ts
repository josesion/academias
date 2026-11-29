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
 * Registra una escuela y adapta el logo y la portada multipart opcionales al contrato del Servicio.
 *
 * @async
 * @function registroGratuito
 * @param req - Petición multipart con los datos de registro, el logo y la portada opcionales.
 * @param res - Respuesta HTTP de Express.
 * @returns {Promise<void>} Resuelve cuando el Servicio responde.
 * @example
 * await handleControladores(res, data, servicioRegistro.registroGratuito, MAPA_REGISTRO_GRATUITO);
 */
const registroGratuito = async (req: Request, res: Response) => {
    const archivos = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
    const archivoImagen = archivos?.imagen?.[0];
    const archivoPortada = archivos?.portada?.[0];
    const mapearArchivo = (archivo: Express.Multer.File) => ({
        buffer: archivo.buffer,
        tipo: archivo.mimetype,
        size: archivo.size,
        nombre: archivo.originalname,
    });
    const data = {
        ...req.body,
        imagen: archivoImagen ? mapearArchivo(archivoImagen) : undefined,
        portada: archivoPortada ? mapearArchivo(archivoPortada) : undefined,
    };
    await handleControladores(res, data, servicioRegistro.registroGratuito, MAPA_REGISTRO_GRATUITO);
};

export const method = {
    disponibilidadUsuario: tryCatch(disponibilidadUsuario),
    registroGratuito: tryCatch(registroGratuito),
};
