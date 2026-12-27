import { Request, Response } from "express";
import { handleControladores } from "../utils/handleControladores";
import { tryCatch } from "../utils/tryCatch";
import { method as servicioChat } from "../Servicio/chat.servicio";
import { MAPA_CHAT } from "../respuestas/chat";

const crearSala = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, entrada: req.body },
        servicioChat.crearSala,
        MAPA_CHAT
    );
};

const listarSalasGestion = async (req: Request, res: Response) => {
    await handleControladores(res, req.usuario!, servicioChat.listarSalasGestion, MAPA_CHAT);
};

const modificarSala = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, id: req.params.id, entrada: req.body },
        servicioChat.modificarSala,
        MAPA_CHAT
    );
};

const cerrarSala = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, id: req.params.id },
        servicioChat.cerrarSala,
        MAPA_CHAT
    );
};

const listarSalasAlumno = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, dniAlumnoContexto: req.query.dniAlumnoContexto },
        servicioChat.listarSalasAlumno,
        MAPA_CHAT
    );
};

const historialSala = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, id: req.params.id, query: req.query },
        servicioChat.historialSala,
        MAPA_CHAT
    );
};

export const method = {
    crearSala: tryCatch(crearSala),
    listarSalasGestion: tryCatch(listarSalasGestion),
    modificarSala: tryCatch(modificarSala),
    cerrarSala: tryCatch(cerrarSala),
    listarSalasAlumno: tryCatch(listarSalasAlumno),
    historialSala: tryCatch(historialSala)
};