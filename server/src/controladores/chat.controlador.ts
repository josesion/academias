import { Request, Response } from "express";
import { handleControladores } from "../utils/handleControladores";
import { tryCatch } from "../utils/tryCatch";
import { method as servicioChat } from "../Servicio/chat.servicio";
import { MAPA_CHAT } from "../respuestas/chat";
import { difundirEventoChat } from "../tiempoReal/chat.socket";
import type { TipadoData } from "../tipados/tipado.data";

type EventoComunidad = "chat:mensaje" | "chat:hilo" | "chat:fijado" | "chat:reaccion" | "chat:moderacion";

const responderConDifusion = async <T>(
    res: Response,
    id_chat_sala: number,
    evento: EventoComunidad,
    resultado: TipadoData<T>,
    emisor?: { actor: NonNullable<Request["usuario"]>; dniAlumnoContexto?: number }
): Promise<void> => {
    if (!resultado.error && resultado.data && typeof resultado.data === "object") {
        await difundirEventoChat(
            id_chat_sala,
            evento,
            resultado.data as Record<string, unknown>,
            emisor
        );
    }
    await handleControladores(res, {}, async () => resultado, MAPA_CHAT);
};

/** Crea una sala/canal de chat para la escuela del titular. */
const crearSala = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, entrada: req.body },
        servicioChat.crearSala,
        MAPA_CHAT
    );
};

/** Lista las salas disponibles para gestión del titular. */
const listarSalasGestion = async (req: Request, res: Response) => {
    await handleControladores(res, req.usuario!, servicioChat.listarSalasGestion, MAPA_CHAT);
};

/** Actualiza el nombre, categoría, orden o modo de lectura de un canal. */
const modificarSala = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, id: req.params.id, entrada: req.body },
        servicioChat.modificarSala,
        MAPA_CHAT
    );
};

/**
 * Elimina una sala de chat perteneciente a la academia del titular.
 * @async
 * @function eliminarSala
 * @param {Request} req Solicitud autenticada con el identificador de sala.
 * @param {Response} res Respuesta HTTP del resultado.
 * @returns {Promise<void>} Se resuelve al enviar la respuesta HTTP.
 * @example await method.eliminarSala(req, res);
 */
const eliminarSala = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, id: Number(req.params.id) },
        servicioChat.eliminarSala,
        MAPA_CHAT
    );
};

/** Cierra un canal sin eliminar su historial. */
const cerrarSala = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, id: req.params.id },
        servicioChat.cerrarSala,
        MAPA_CHAT
    );
};

/** Lista los canales autorizados para el alumno o menor representado. */
const listarSalasAlumno = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, dniAlumnoContexto: req.query.dniAlumnoContexto },
        servicioChat.listarSalasAlumno,
        MAPA_CHAT
    );
};

/** Lista mensajes raíz paginados para un canal autorizado. */
const historialSala = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, id: req.params.id, query: req.query },
        servicioChat.historialSala,
        MAPA_CHAT
    );
};

/** Devuelve categorías y canales de gestión pertenecientes a la escuela del titular. */
const listarCategoriasGestion = async (req: Request, res: Response) => {
    await handleControladores(res, req.usuario!, servicioChat.listarCategoriasGestion, MAPA_CHAT);
};

/** Devuelve categorías y canales accesibles en el contexto del alumno validado. */
const listarCategoriasAlumno = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, dniAlumnoContexto: req.query.dniAlumnoContexto },
        servicioChat.listarCategoriasAlumno,
        MAPA_CHAT
    );
};

/** Crea una categoría para la escuela del titular. */
const crearCategoria = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, entrada: req.body },
        servicioChat.crearCategoria,
        MAPA_CHAT
    );
};

/** Actualiza el nombre o el orden de una categoría de la escuela. */
const modificarCategoria = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, id: req.params.id, entrada: req.body },
        servicioChat.modificarCategoria,
        MAPA_CHAT
    );
};

/** Desactiva una categoría que no tenga canales activos. */
const desactivarCategoria = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, id: req.params.id },
        servicioChat.desactivarCategoria,
        MAPA_CHAT
    );
};

/** Persiste y difunde un mensaje raíz o una respuesta en hilo. */
const crearMensajeComunidad = async (req: Request, res: Response) => {
    const resultado = await servicioChat.crearMensajeComunidad({
        actor: req.usuario!,
        id: req.params.id,
        query: req.query,
        entrada: req.body
    });
    const id_chat_sala = Number(req.params.id);
    const idMensajePadre = Number(resultado.data?.id_mensaje_padre);
    const dniAlumnoContexto = req.query.dniAlumnoContexto === undefined
        ? undefined
        : Number(req.query.dniAlumnoContexto);
    await responderConDifusion(
        res,
        id_chat_sala,
        idMensajePadre > 0 ? "chat:hilo" : "chat:mensaje",
        resultado,
        { actor: req.usuario!, dniAlumnoContexto }
    );
};

/** Obtiene el mensaje padre y las respuestas de un hilo autorizado. */
const listarHilo = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, id: req.params.id, idMensaje: req.params.idMensaje, query: req.query },
        servicioChat.listarHilo,
        MAPA_CHAT
    );
};

/** Lista los mensajes fijados en un canal autorizado. */
const listarFijados = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, id: req.params.id, query: req.query },
        servicioChat.listarFijados,
        MAPA_CHAT
    );
};

/** Actualiza y difunde el estado de fijado de un mensaje. */
const actualizarFijado = async (req: Request, res: Response) => {
    const resultado = await servicioChat.actualizarFijado({
        actor: req.usuario!,
        id: req.params.id,
        idMensaje: req.params.idMensaje,
        entrada: req.body
    });
    await responderConDifusion(res, Number(req.params.id), "chat:fijado", resultado);
};

/** Oculta lógicamente un mensaje y difunde el tombstone del canal. */
const borrarMensajeComunidad = async (req: Request, res: Response) => {
    const resultado = await servicioChat.borrarMensajeComunidad({
        actor: req.usuario!,
        id: req.params.id,
        idMensaje: req.params.idMensaje
    });
    await responderConDifusion(res, Number(req.params.id), "chat:moderacion", resultado);
};

/** Alterna la reacción del actor y difunde los conteos persistidos. */
const alternarReaccion = async (req: Request, res: Response) => {
    const resultado = await servicioChat.alternarReaccion({
        actor: req.usuario!,
        id: req.params.id,
        idMensaje: req.params.idMensaje,
        query: req.query,
        entrada: req.body
    });
    await responderConDifusion(res, Number(req.params.id), "chat:reaccion", resultado);
};

/** Lista silencios activos del canal del titular. */
const listarSilencios = async (req: Request, res: Response) => {
    await handleControladores(
        res,
        { actor: req.usuario!, id: req.params.id },
        servicioChat.listarSilencios,
        MAPA_CHAT
    );
};

/** Silencia a un alumno en un canal y difunde el cambio. */
const crearSilencio = async (req: Request, res: Response) => {
    const resultado = await servicioChat.crearSilencio({
        actor: req.usuario!,
        id: req.params.id,
        entrada: req.body
    });
    await responderConDifusion(res, Number(req.params.id), "chat:moderacion", resultado);
};

/** Levanta el silencio de un alumno en un canal y difunde el cambio. */
const quitarSilencio = async (req: Request, res: Response) => {
    const resultado = await servicioChat.quitarSilencio({
        actor: req.usuario!,
        id: req.params.id,
        dniAlumno: req.params.dniAlumno
    });
    await responderConDifusion(res, Number(req.params.id), "chat:moderacion", resultado);
};

export const method = {
    crearSala: tryCatch(crearSala),
    listarSalasGestion: tryCatch(listarSalasGestion),
    modificarSala: tryCatch(modificarSala),
    eliminarSala: tryCatch(eliminarSala),
    cerrarSala: tryCatch(cerrarSala),
    listarSalasAlumno: tryCatch(listarSalasAlumno),
    historialSala: tryCatch(historialSala),
    listarCategoriasGestion: tryCatch(listarCategoriasGestion),
    listarCategoriasAlumno: tryCatch(listarCategoriasAlumno),
    crearCategoria: tryCatch(crearCategoria),
    modificarCategoria: tryCatch(modificarCategoria),
    desactivarCategoria: tryCatch(desactivarCategoria),
    crearMensajeComunidad: tryCatch(crearMensajeComunidad),
    listarHilo: tryCatch(listarHilo),
    listarFijados: tryCatch(listarFijados),
    actualizarFijado: tryCatch(actualizarFijado),
    borrarMensajeComunidad: tryCatch(borrarMensajeComunidad),
    alternarReaccion: tryCatch(alternarReaccion),
    listarSilencios: tryCatch(listarSilencios),
    crearSilencio: tryCatch(crearSilencio),
    quitarSilencio: tryCatch(quitarSilencio)
};