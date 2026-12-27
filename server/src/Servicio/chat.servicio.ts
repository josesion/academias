import { createHmac } from "crypto";
import { tryCatchDatos } from "../utils/tryCatchBD";
import { method as dataChat } from "../data/chat.data";
import type {
    ChatCategoriaRow,
    ChatConversacionPrivadaRow,
    ChatIdentidadReceptorRow,
    ChatConteoNoLeidoRow,
    ChatLecturaGrupalReceptorRow,
    ChatMensajePrivadoRow,
    ChatMensajeRow,
    ChatReceptorLote,
    ChatReaccionRow,
    ChatSalaRow,
    ChatSilencioRow
} from "../data/chat.data";
import type { TipadoData } from "../tipados/tipado.data";
import {
    CrearChatSalaSchema,
    HistorialChatSchema,
    IdChatSalaSchema,
    ModificarChatSalaSchema,
    ChatSocketPrivadoMensajeSchema,
    ChatSocketPrivadoLeerSchema,
    ChatSocketPrivadoEstadoSchema,
    ChatSocketGrupalLeerSchema,
    CrearCategoriaChatSchema,
    CrearChatSilencioSchema,
    CrearMensajeComunidadSchema,
    ChatFijadoSchema,
    ChatReaccionSchema,
    HiloChatSchema,
    IdCategoriaChatSchema,
    ModificarCategoriaChatSchema
} from "../squemas/chat";

export interface ChatActor {
    id: number;
    rol: string;
    id_escuela: number;
}

interface ChatReceptorContexto {
    actor: ChatActor;
    dniAlumnoContexto?: number;
}

type ChatReaccionPublica = { emoji: string; cantidad: number; activa: boolean };
type ChatMensajePublico = Omit<ChatMensajeRow, "id_usuario"> & {
    es_propio: boolean;
    eliminado: boolean;
    reacciones: ChatReaccionPublica[];
};
type ChatMensajePrivadoPublico = Omit<ChatMensajePrivadoRow, "id_usuario" | "dni_alumno_contexto"> & { es_propio: boolean };

interface ChatIdentidadPrivada {
    actor: ChatActor;
    dniAlumnoContexto?: number;
}

interface ChatConversacionPrivadaValidada {
    fila: ChatConversacionPrivadaRow;
    participanteA: ChatIdentidadPrivada;
    participanteB: ChatIdentidadPrivada;
    otroParticipante: ChatIdentidadPrivada;
}

interface ChatPrivadoEventoInterno {
    id_chat_privado: number;
    id_chat_sala: number;
    participantes: [ChatIdentidadPrivada, ChatIdentidadPrivada];
}

export interface ChatParticipanteEnLinea {
    indice: number;
    id_usuario: number;
    rol: string;
    dniAlumnoContexto?: number;
    identidadId: string;
    nombre: string;
    apellido: string;
    representado_nombre: string | null;
    representado_apellido: string | null;
}

const validarTitular = (actor: ChatActor): TipadoData<never> | undefined => {
    if (actor.rol !== "usuario") {
        return { error: true, message: "Solo el titular de la academia puede gestionar salas de chat.", code: "PROHIBIDO" };
    }
    if (!Number.isInteger(actor.id_escuela) || actor.id_escuela <= 0) {
        return { error: true, message: "No se pudo identificar la academia del usuario.", code: "ACADEMIA_NO_DISPONIBLE" };
    }
    return undefined;
};

export const identidadConteoChat = (idUsuario: number, dniAlumnoContexto?: number): string => {
    const clave = process.env.JWT_CLAVE;
    if (!clave) throw new Error("No está configurada la clave de identidad del chat.");
    return createHmac("sha256", clave)
        .update(`${idUsuario}:${dniAlumnoContexto ?? 0}`)
        .digest("hex");
};

const validarAlumno = (actor: ChatActor): TipadoData<never> | undefined => {
    if (actor.rol !== "alumno") {
        return { error: true, message: "Solo una cuenta de alumno puede acceder al chat.", code: "PROHIBIDO" };
    }
    return undefined;
};

const listarSalasGestion = async (actor: ChatActor): Promise<TipadoData<ChatSalaRow[]>> => {
    const errorPermiso = validarTitular(actor);
    if (errorPermiso) return errorPermiso;
    const resultado = await dataChat.listarSalasGestion(actor.id_escuela);
    if (resultado.code.startsWith("NO_ACTIVE_")) {
        return { error: false, message: "No hay salas creadas en esta academia.", data: [], code: "CHAT_SALAS_LISTADAS" };
    }
    if (!resultado.error && resultado.data) {
        return { error: false, message: "Salas de chat de la academia.", data: resultado.data, code: "CHAT_SALAS_LISTADAS" };
    }
    return { error: true, message: "No se pudieron cargar las salas.", code: "ERROR_SERVIDOR" };
};

const crearSala = async (parametros: { actor: ChatActor; entrada: unknown }): Promise<TipadoData<{ id_chat_sala: number }>> => {
    const datos = CrearChatSalaSchema.parse(parametros.entrada);
    const actor = parametros.actor;
    const errorPermiso = validarTitular(actor);
    if (errorPermiso) return errorPermiso;
    if (datos.id_categoria !== undefined && datos.id_categoria !== null) {
        const categorias = await dataChat.listarCategoriasGestion(actor.id_escuela);
        if (!categorias.some((categoria) => categoria.id === datos.id_categoria && categoria.activo === 1)) {
            return { error: true, message: "La categoría no existe o está inactiva.", code: "CHAT_CATEGORIA_NO_EXISTE" };
        }
    }
    const id_chat_sala = await dataChat.crearSala({
        id_escuela: actor.id_escuela,
        id_usuario: actor.id,
        nombre: datos.nombre,
        descripcion: datos.descripcion ?? null,
        id_categoria: datos.id_categoria,
        orden: datos.orden,
        solo_lectura: datos.solo_lectura
    });
    if (id_chat_sala > 0) {
        return { error: false, message: "Sala creada correctamente.", data: { id_chat_sala }, code: "CHAT_SALA_CREADA" };
    }
    return { error: true, message: "No se pudo crear la sala.", code: "ERROR_SERVIDOR" };
};

const modificarSala = async (parametros: { actor: ChatActor; id: unknown; entrada: unknown }): Promise<TipadoData<{ id_chat_sala: number }>> => {
    const id_chat_sala = IdChatSalaSchema.parse(parametros.id);
    const datos = ModificarChatSalaSchema.parse(parametros.entrada);
    const actor = parametros.actor;
    const errorPermiso = validarTitular(actor);
    if (errorPermiso) return errorPermiso;
    if (!await dataChat.existeSalaGestion(id_chat_sala, actor.id_escuela)) {
        return { error: true, message: "La sala no existe en esta academia.", code: "SALA_NO_EXISTE" };
    }
    if (datos.id_categoria !== undefined && datos.id_categoria !== null) {
        const categorias = await dataChat.listarCategoriasGestion(actor.id_escuela);
        if (!categorias.some((categoria) => categoria.id === datos.id_categoria && categoria.activo === 1)) {
            return { error: true, message: "La categoría no existe o está inactiva.", code: "CHAT_CATEGORIA_NO_EXISTE" };
        }
    }
    await dataChat.modificarSala({
        id_chat_sala,
        id_escuela: actor.id_escuela,
        nombre: datos.nombre,
        descripcion: datos.descripcion ?? null,
        id_categoria: datos.id_categoria,
        orden: datos.orden,
        solo_lectura: datos.solo_lectura
    });
    if (id_chat_sala > 0) {
        return { error: false, message: "Sala modificada correctamente.", data: { id_chat_sala }, code: "CHAT_SALA_MODIFICADA" };
    }
    return { error: true, message: "No se pudo modificar la sala.", code: "ERROR_SERVIDOR" };
};

const cerrarSala = async (parametros: { actor: ChatActor; id: unknown }): Promise<TipadoData<{ id_chat_sala: number }>> => {
    const id_chat_sala = IdChatSalaSchema.parse(parametros.id);
    const actor = parametros.actor;
    const errorPermiso = validarTitular(actor);
    if (errorPermiso) return errorPermiso;
    if (!await dataChat.existeSalaGestion(id_chat_sala, actor.id_escuela)) {
        return { error: true, message: "La sala no existe en esta academia.", code: "SALA_NO_EXISTE" };
    }
    await dataChat.cerrarSala(id_chat_sala, actor.id_escuela);
    if (id_chat_sala > 0) {
        return { error: false, message: "Sala cerrada correctamente.", data: { id_chat_sala }, code: "CHAT_SALA_CERRADA" };
    }
    return { error: true, message: "No se pudo cerrar la sala.", code: "ERROR_SERVIDOR" };
};

/**
 * Elimina una sala y sus conversaciones asociadas de la academia del titular.
 * @async
 * @function eliminarSala
 * @param {{ actor: ChatActor; id: unknown }} parametros Actor autenticado e identificador de sala.
 * @returns {Promise<TipadoData<{ id_chat_sala: number }>>} Resultado de la eliminación.
 * @example await method.eliminarSala({ actor, id: 12 });
 */
const eliminarSala = async (parametros: { actor: ChatActor; id: unknown }): Promise<TipadoData<{ id_chat_sala: number }>> => {
    const id_chat_sala = IdChatSalaSchema.parse(parametros.id);
    const errorPermiso = validarTitular(parametros.actor);
    if (errorPermiso) return errorPermiso;
    if (!await dataChat.existeSalaGestion(id_chat_sala, parametros.actor.id_escuela)) {
        return { error: true, message: "La sala no existe en esta academia.", code: "SALA_NO_EXISTE" };
    }
    await dataChat.eliminarSala(id_chat_sala, parametros.actor.id_escuela);
    if (id_chat_sala > 0) {
        return {
            error: false,
            message: "Sala eliminada permanentemente.",
            data: { id_chat_sala },
            code: "CHAT_SALA_ELIMINADA"
        };
    }
    return { error: true, message: "No se pudo eliminar la sala.", code: "ERROR_SERVIDOR" };
};

const resolverDniAlumno = async (actor: ChatActor, dniAlumnoContexto?: number): Promise<TipadoData<{ dni_alumno: number }>> => {
    const errorPermiso = validarAlumno(actor);
    if (errorPermiso) return errorPermiso;
    const alumno = dniAlumnoContexto === undefined
        ? await dataChat.obtenerAlumnoAdulto(actor.id)
        : await dataChat.verificarMenorTutor(actor.id, dniAlumnoContexto);

    if (!alumno) {
        return {
            error: true,
            message: dniAlumnoContexto === undefined
                ? "No se encontró un alumno adulto vinculado a esta cuenta."
                : "No se verificó un vínculo activo con el menor indicado.",
            code: "ALUMNO_NO_AUTORIZADO"
        };
    }
    if (alumno.dni_alumno > 0) {
        return { error: false, message: "Alumno verificado.", data: { dni_alumno: Number(alumno.dni_alumno) }, code: "ALUMNO_VERIFICADO" };
    }
    return { error: true, message: "No se pudo verificar el alumno.", code: "ERROR_SERVIDOR" };
};

const listarSalasAlumno = async (parametros: { actor: ChatActor; dniAlumnoContexto?: unknown }): Promise<TipadoData<ChatSalaRow[]>> => {
    const contexto = HistorialChatSchema.pick({ dniAlumnoContexto: true }).parse({
        dniAlumnoContexto: parametros.dniAlumnoContexto
    });
    const alumno = await resolverDniAlumno(parametros.actor, contexto.dniAlumnoContexto);
    if (alumno.error || !alumno.data) {
        return { error: true, message: alumno.message, code: alumno.code };
    }
    const resultado = await dataChat.listarSalasAlumno(alumno.data.dni_alumno);
    if (resultado.code.startsWith("NO_ACTIVE_")) {
        return { error: false, message: "No hay salas disponibles para este alumno.", data: [], code: "CHAT_SALAS_ALUMNO" };
    }
    if (!resultado.error && resultado.data) {
        return { error: false, message: "Salas disponibles para el alumno.", data: resultado.data, code: "CHAT_SALAS_ALUMNO" };
    }
    return { error: true, message: "No se pudieron cargar las salas.", code: "ERROR_SERVIDOR" };
};

const listarConteosNoLeidos = async (actor: ChatActor): Promise<TipadoData<{
    totalNoLeidos: number;
    salas: Array<{
        salaId: number;
        salaNombre: string;
        mensajesNoLeidos: number;
        participantes: Array<{
            identidadId: string;
            mensajesGrupalesNoLeidos: number;
            mensajesPrivadosNoLeidos: number;
        }>;
    }>;
}>> => {
    if (actor.rol !== "alumno" && actor.rol !== "usuario") {
        return { error: true, message: "Solo participantes autorizados pueden consultar sus mensajes sin leer.", code: "PROHIBIDO" };
    }
    if (actor.rol === "usuario" && (!Number.isInteger(actor.id_escuela) || actor.id_escuela <= 0)) {
        return { error: true, message: "No se pudo identificar la academia del usuario.", code: "ACADEMIA_NO_DISPONIBLE" };
    }

    const [filasPrivadas, filasGrupales]: [ChatConteoNoLeidoRow[], ChatConteoNoLeidoRow[]] = await Promise.all([
        dataChat.listarConteosPrivadosNoLeidos(actor.id),
        dataChat.listarConteosGrupalesNoLeidos(actor.id)
    ]);
    if (!Array.isArray(filasPrivadas) || !Array.isArray(filasGrupales)) {
        return { error: true, message: "No se pudieron cargar los mensajes sin leer.", code: "ERROR_SERVIDOR" };
    }
    const filas = [
        ...filasPrivadas.map((fila) => ({ ...fila, tipo: "privado" as const })),
        ...filasGrupales.map((fila) => ({ ...fila, tipo: "grupal" as const }))
    ];
    if (filas.length === 0) {
        return { error: false, message: "No hay mensajes sin leer.", data: { totalNoLeidos: 0, salas: [] }, code: "CHAT_CONTEOS_NO_LEIDOS" };
    }

    const salasPorContexto = new Map<number, Set<number>>();
    if (actor.rol === "usuario") {
        const resultadoSalas = await dataChat.listarSalasGestion(actor.id_escuela);
        if (resultadoSalas.error && !resultadoSalas.code.startsWith("NO_ACTIVE_")) {
            return { error: true, message: "No se pudieron validar las salas autorizadas.", code: "ERROR_SERVIDOR" };
        }
        salasPorContexto.set(0, new Set((resultadoSalas.data ?? []).map((sala) => Number(sala.id_chat_sala))));
    } else {
        const contextos = [...new Set(filas.map((fila) => Number(fila.dni_alumno_contexto) || 0))];
        for (const contexto of contextos) {
            const alumno = await resolverDniAlumno(actor, contexto || undefined);
            if (alumno.error || !alumno.data) continue;
            const resultadoSalas = await dataChat.listarSalasAlumno(alumno.data.dni_alumno);
            if (resultadoSalas.error && !resultadoSalas.code.startsWith("NO_ACTIVE_")) {
                return { error: true, message: "No se pudieron validar las salas autorizadas.", code: "ERROR_SERVIDOR" };
            }
            salasPorContexto.set(
                contexto,
                new Set((resultadoSalas.data ?? []).map((sala) => Number(sala.id_chat_sala)))
            );
        }
    }

    const conteosPorSala = new Map<number, {
        salaNombre: string;
        mensajesNoLeidos: number;
        participantes: Map<string, { mensajesGrupalesNoLeidos: number; mensajesPrivadosNoLeidos: number }>;
    }>();
    for (const fila of filas) {
        const salaId = Number(fila.id_chat_sala);
        const contexto = Number(fila.dni_alumno_contexto) || 0;
        const permitidas = salasPorContexto.get(contexto);
        const cantidad = Number(fila.mensajes_no_leidos);
        if (!permitidas?.has(salaId) || !Number.isSafeInteger(cantidad) || cantidad <= 0) continue;
        const idEmisor = Number(fila.id_usuario_emisor);
        const contextoEmisor = Number(fila.dni_alumno_contexto_emisor) || 0;
        if (!Number.isSafeInteger(idEmisor) || idEmisor <= 0) continue;
        const sala = conteosPorSala.get(salaId) ?? {
            salaNombre: fila.nombre_sala,
            mensajesNoLeidos: 0,
            participantes: new Map()
        };
        const identidadId = identidadConteoChat(idEmisor, contextoEmisor || undefined);
        const participante = sala.participantes.get(identidadId) ?? {
            mensajesGrupalesNoLeidos: 0,
            mensajesPrivadosNoLeidos: 0
        };
        if (fila.tipo === "grupal") participante.mensajesGrupalesNoLeidos += cantidad;
        else participante.mensajesPrivadosNoLeidos += cantidad;
        sala.participantes.set(identidadId, participante);
        sala.mensajesNoLeidos += cantidad;
        conteosPorSala.set(salaId, sala);
    }

    const salas = [...conteosPorSala.entries()].map(([salaId, conteo]) => ({
        salaId,
        salaNombre: conteo.salaNombre,
        mensajesNoLeidos: conteo.mensajesNoLeidos,
        participantes: [...conteo.participantes.entries()].map(([identidadId, cantidades]) => ({
            identidadId,
            ...cantidades
        }))
    }));
    return {
        error: false,
        message: "Conteos de mensajes sin leer.",
        data: { totalNoLeidos: salas.reduce((total, sala) => total + sala.mensajesNoLeidos, 0), salas },
        code: "CHAT_CONTEOS_NO_LEIDOS"
    };
};

const validarAccesoSala = async (actor: ChatActor, idEntrada: unknown, dniAlumnoContexto?: number): Promise<TipadoData<{ id_chat_sala: number; dni_alumno?: number }>> => {
    const id_chat_sala = IdChatSalaSchema.parse(idEntrada);
    if (actor.rol === "usuario") {
        if (dniAlumnoContexto !== undefined) {
            return { error: true, message: "El titular no puede enviar en nombre de un alumno.", code: "CONTEXTO_ALUMNO_NO_PERMITIDO" };
        }
        if (!Number.isInteger(actor.id_escuela) || actor.id_escuela <= 0) {
            return { error: true, message: "No se pudo identificar la academia del usuario.", code: "ACADEMIA_NO_DISPONIBLE" };
        }
        if (!await dataChat.titularPuedeAccederSala(id_chat_sala, actor.id_escuela)) {
            return { error: true, message: "La sala no está abierta en tu academia.", code: "CHAT_NO_AUTORIZADO" };
        }
        return { error: false, message: "Acceso a la sala autorizado.", data: { id_chat_sala }, code: "CHAT_ACCESO_AUTORIZADO" };
    }
    if (actor.rol !== "alumno") {
        return { error: true, message: "Solo el titular de la academia o un alumno autorizado puede acceder al chat.", code: "PROHIBIDO" };
    }
    const alumno = await resolverDniAlumno(actor, dniAlumnoContexto);
    if (alumno.error || !alumno.data) {
        return { error: true, message: alumno.message, code: alumno.code };
    }
    const dni_alumno = alumno.data.dni_alumno;
    if (!await dataChat.alumnoPuedeAccederSala(id_chat_sala, dni_alumno)) {
        return { error: true, message: "No tienes acceso a esta sala o tu inscripción ya no está vigente.", code: "CHAT_NO_AUTORIZADO" };
    }
    if (id_chat_sala > 0 && dni_alumno > 0) {
        return { error: false, message: "Acceso a la sala autorizado.", data: { id_chat_sala, dni_alumno }, code: "CHAT_ACCESO_AUTORIZADO" };
    }
    return { error: true, message: "No se pudo validar el acceso a la sala.", code: "ERROR_SERVIDOR" };
};

const validarAccesosSalaEnLote = async (
    idEntrada: unknown,
    receptores: ChatReceptorContexto[]
): Promise<TipadoData<{ indicesAutorizados: number[] }>> => {
    const id_chat_sala = IdChatSalaSchema.parse(idEntrada);
    const candidatos: ChatReceptorLote[] = receptores.flatMap((receptor, indice) => {
        const { actor, dniAlumnoContexto } = receptor;
        if (!Number.isInteger(actor.id) || actor.id <= 0) return [];
        if (actor.rol === "usuario") {
            if (dniAlumnoContexto !== undefined || !Number.isInteger(actor.id_escuela) || actor.id_escuela <= 0) return [];
        } else if (actor.rol === "alumno") {
            if (dniAlumnoContexto !== undefined && (!Number.isInteger(dniAlumnoContexto) || dniAlumnoContexto <= 0)) return [];
        } else {
            return [];
        }
        return [{
            indice,
            id_usuario: actor.id,
            rol: actor.rol,
            id_escuela: actor.id_escuela,
            dni_alumno_contexto: dniAlumnoContexto
        }];
    });
    const indicesAutorizados = await dataChat.validarReceptoresSala(id_chat_sala, candidatos);
    if (Array.isArray(indicesAutorizados)) {
        return {
            error: false,
            message: "Accesos de receptores validados.",
            data: { indicesAutorizados },
            code: "CHAT_ACCESOS_VALIDADOS"
        };
    }
    return { error: true, message: "No se pudieron validar los accesos de la sala.", code: "ERROR_SERVIDOR" };
};

const listarDestinatariosConteoGrupal = async (
    idEntrada: unknown,
    emisor: ChatActor,
    dniAlumnoContextoEmisor?: number
): Promise<TipadoData<{ salaId: number; salaNombre: string; destinatarios: ChatActor[] }>> => {
    const salaId = IdChatSalaSchema.parse(idEntrada);
    const filas: ChatLecturaGrupalReceptorRow[] = await dataChat.listarReceptoresLecturaGrupal(salaId);
    if (!Array.isArray(filas)) {
        return { error: true, message: "No se pudieron validar los receptores del conteo grupal.", code: "ERROR_SERVIDOR" };
    }
    const salaNombre = filas[0]?.nombre_sala;
    const candidatos = new Map<string, ChatReceptorContexto>();
    for (const fila of filas) {
        const idUsuario = Number(fila.id_usuario);
        if (!Number.isSafeInteger(idUsuario) || idUsuario <= 0 || !fila.rol) continue;
        const actor: ChatActor = {
            id: idUsuario,
            rol: fila.rol,
            id_escuela: Number(fila.id_escuela) || 0
        };
        const dniAlumnoContexto = Number(fila.dni_alumno_contexto) || undefined;
        const clave = `${actor.id}:${dniAlumnoContexto ?? 0}`;
        candidatos.set(clave, { actor, dniAlumnoContexto });
    }
    const claveEmisor = `${emisor.id}:${dniAlumnoContextoEmisor ?? 0}`;
    candidatos.delete(claveEmisor);
    if (candidatos.size === 0) {
        return {
            error: false,
            message: "No hay cuentas con acceso previo para actualizar.",
            data: { salaId, salaNombre: salaNombre ?? "", destinatarios: [] },
            code: "CHAT_CONTEOS_DESTINATARIOS"
        };
    }

    const receptores = [...candidatos.values()];
    const autorizacion = await validarAccesosSalaEnLote(salaId, receptores);
    if (autorizacion.error || !autorizacion.data) {
        return { error: true, message: autorizacion.message, code: autorizacion.code };
    }
    const destinatarios = autorizacion.data.indicesAutorizados.flatMap((indice) => {
        const receptor = receptores[indice];
        return receptor ? [receptor.actor] : [];
    });
    return {
        error: false,
        message: "Destinatarios de conteo grupal validados.",
        data: { salaId, salaNombre: salaNombre ?? "", destinatarios },
        code: "CHAT_CONTEOS_DESTINATARIOS"
    };
};

const listarParticipantesEnLinea = async (
    idEntrada: unknown,
    receptores: ChatReceptorContexto[]
): Promise<TipadoData<{ indicesAutorizados: number[]; participantes: ChatParticipanteEnLinea[] }>> => {
    const resultadoAccesos = await validarAccesosSalaEnLote(idEntrada, receptores);
    if (resultadoAccesos.error || !resultadoAccesos.data) {
        return { error: true, message: resultadoAccesos.message, code: resultadoAccesos.code };
    }

    const indicesAutorizados = resultadoAccesos.data.indicesAutorizados;
    const receptoresAutorizados = indicesAutorizados.flatMap((indice): ChatReceptorLote[] => {
        const receptor = receptores[indice];
        if (!receptor) return [];
        return [{
            indice,
            id_usuario: receptor.actor.id,
            rol: receptor.actor.rol,
            id_escuela: receptor.actor.id_escuela,
            dni_alumno_contexto: receptor.dniAlumnoContexto
        }];
    });
    const identidades = await dataChat.listarIdentidadReceptoresSala(receptoresAutorizados);
    if (Array.isArray(identidades)) {
        const identidadPorIndice = new Map<number, ChatIdentidadReceptorRow>(
            identidades.map((identidad) => [identidad.indice, identidad])
        );
        const vistos = new Set<string>();
        const participantes = indicesAutorizados.flatMap((indice): ChatParticipanteEnLinea[] => {
            const receptor = receptores[indice];
            if (!receptor) return [];
            const clave = `${receptor.actor.id}:${receptor.dniAlumnoContexto ?? ""}`;
            if (vistos.has(clave)) return [];
            vistos.add(clave);
            const identidad = identidadPorIndice.get(indice);
            return [{
                indice,
                id_usuario: receptor.actor.id,
                rol: receptor.actor.rol,
                dniAlumnoContexto: receptor.dniAlumnoContexto,
                identidadId: identidadConteoChat(receptor.actor.id, receptor.dniAlumnoContexto),
                nombre: identidad?.nombre ?? "Participante",
                apellido: identidad?.apellido ?? "",
                representado_nombre: identidad?.representado_nombre ?? null,
                representado_apellido: identidad?.representado_apellido ?? null
            }];
        });
        return {
            error: false,
            message: "Participantes en línea.",
            data: { indicesAutorizados, participantes },
            code: "CHAT_PRESENCIA_LISTADA"
        };
    }
    return { error: true, message: "No se pudieron cargar los participantes de la sala.", code: "ERROR_SERVIDOR" };
};

const historialSala = async (parametros: { actor: ChatActor; id: unknown; query: unknown }): Promise<TipadoData<{ mensajes: ChatMensajePublico[]; siguienteAntes: number | null }>> => {
    const query = HistorialChatSchema.parse(parametros.query);
    const acceso = await validarAccesoSala(
        parametros.actor,
        parametros.id,
        query.dniAlumnoContexto
    );
    if (acceso.error || !acceso.data) {
        return { error: true, message: acceso.message, code: acceso.code };
    }
    const resultado = parametros.actor.rol === "usuario"
        ? await dataChat.listarMensajesGestionAutorizados(
            acceso.data.id_chat_sala,
            parametros.actor.id_escuela,
            query.limite + 1,
            query.antes
        )
        : await dataChat.listarMensajesAutorizados(
            acceso.data.id_chat_sala,
            acceso.data.dni_alumno!,
            query.limite + 1,
            query.antes
        );
    const hayMas = resultado.length > query.limite;
    const mensajes = await convertirMensajesPublicos(
        resultado.slice(0, query.limite),
        parametros.actor.id
    );
    if (Array.isArray(mensajes)) {
        return {
            error: false,
            message: "Historial de la sala.",
            data: {
                mensajes,
                siguienteAntes: hayMas && mensajes.length > 0
                    ? mensajes[mensajes.length - 1].id_chat_mensaje
                    : null
            },
            code: "CHAT_HISTORIAL"
        };
    }
    return { error: true, message: "No se pudo cargar el historial.", code: "ERROR_SERVIDOR" };
};


const marcarSalaGrupalLeida = async (
    actor: ChatActor,
    dniAlumnoContexto: number | undefined,
    entrada: unknown
): Promise<TipadoData<{ salaId: number; ultimoMensajeLeido: number }>> => {
    const datos = ChatSocketGrupalLeerSchema.parse(entrada);
    const acceso = await validarAccesoSala(actor, datos.salaId, dniAlumnoContexto);
    if (acceso.error || !acceso.data) {
        return { error: true, message: acceso.message, code: acceso.code };
    }
    const ultimoMensajeLeido = await dataChat.marcarMensajesGrupalesLeidos(
        acceso.data.id_chat_sala,
        actor.id,
        contextoPrivado(dniAlumnoContexto),
        datos.hastaMensajeId
    );
    return {
        error: false,
        message: "Mensajes grupales marcados como leídos.",
        data: { salaId: acceso.data.id_chat_sala, ultimoMensajeLeido },
        code: "CHAT_GRUPAL_LEIDO"
    };
};

const errorPrivadoNoAutorizado = (): TipadoData<never> => ({
    error: true,
    message: "No tienes acceso a esta conversación privada.",
    code: "CHAT_PRIVADO_NO_AUTORIZADO"
});

const contextoPrivado = (dniAlumnoContexto?: number): number => dniAlumnoContexto ?? 0;

const convertirMensajesPublicos = async (
    mensajes: ChatMensajeRow[],
    id_usuario: number
): Promise<ChatMensajePublico[]> => {
    const reacciones = await dataChat.listarReaccionesMensajes(
        mensajes.map((mensaje) => mensaje.id_chat_mensaje),
        id_usuario
    );
    const porMensaje = new Map<number, ChatReaccionPublica[]>();
    for (const reaccion of reacciones) {
        const idMensaje = Number(reaccion.id_mensaje);
        const lista = porMensaje.get(idMensaje) ?? [];
        lista.push({
            emoji: reaccion.emoji,
            cantidad: Number(reaccion.cantidad),
            activa: Number(reaccion.activa) === 1
        });
        porMensaje.set(idMensaje, lista);
    }
    return mensajes.map(({ id_usuario: idEmisor, ...mensaje }) => ({
        ...mensaje,
        es_propio: idEmisor === id_usuario,
        eliminado: Boolean(mensaje.fecha_borrado),
        reacciones: porMensaje.get(Number(mensaje.id_chat_mensaje)) ?? []
    }));
};

const resolverActorPrivado = async (id_usuario: number): Promise<ChatActor | undefined> => {
    const fila = await dataChat.buscarActorPrivado(id_usuario);
    if (!fila || Number(fila.id_usuario) !== id_usuario || !["usuario", "alumno"].includes(fila.rol)) return undefined;
    return {
        id: Number(fila.id_usuario),
        rol: fila.rol,
        id_escuela: Number(fila.id_escuela) || 0
    };
};

const validarAccesoParticipantesPrivados = async (
    salaId: number,
    emisor: ChatActor,
    dniEmisor?: number,
    destino?: ChatIdentidadPrivada
): Promise<TipadoData<{ emisor: ChatIdentidadPrivada; destino: ChatIdentidadPrivada }>> => {
    if (!destino || emisor.id === destino.actor.id) return errorPrivadoNoAutorizado();

    const actorActual = await resolverActorPrivado(emisor.id);
    const destinoActual = await resolverActorPrivado(destino.actor.id);
    if (!actorActual || !destinoActual || actorActual.rol !== emisor.rol
        || (destino.actor.rol !== "" && destinoActual.rol !== destino.actor.rol)) {
        return errorPrivadoNoAutorizado();
    }

    const emisorActual: ChatIdentidadPrivada = { actor: actorActual, dniAlumnoContexto: dniEmisor };
    const destinoActualizado: ChatIdentidadPrivada = {
        actor: destinoActual,
        dniAlumnoContexto: destino.dniAlumnoContexto
    };
    const [accesoEmisor, accesoDestino] = await Promise.all([
        validarAccesoSala(actorActual, salaId, dniEmisor),
        validarAccesoSala(destinoActual, salaId, destino.dniAlumnoContexto)
    ]);
    if (accesoEmisor.error || accesoDestino.error) return errorPrivadoNoAutorizado();
    return {
        error: false,
        message: "Participantes autorizados.",
        data: { emisor: emisorActual, destino: destinoActualizado },
        code: "CHAT_PRIVADO_PARTICIPANTES_AUTORIZADOS"
    };
};

const validarConversacionPrivada = async (
    actor: ChatActor,
    dniAlumnoContexto: number | undefined,
    entrada: unknown
): Promise<TipadoData<ChatConversacionPrivadaValidada>> => {
    const { idChatPrivado, salaId } = ChatSocketPrivadoEstadoSchema.parse(entrada);
    const fila = await dataChat.buscarConversacionPrivada(idChatPrivado);
    if (!fila || Number(fila.id_chat_sala) !== salaId) return errorPrivadoNoAutorizado();

    const idUsuarioA = Number(fila.id_usuario_a);
    const idUsuarioB = Number(fila.id_usuario_b);
    const contextoA = Number(fila.dni_alumno_contexto_a) || 0;
    const contextoB = Number(fila.dni_alumno_contexto_b) || 0;
    const esA = actor.id === idUsuarioA && contextoPrivado(dniAlumnoContexto) === contextoA;
    const esB = actor.id === idUsuarioB && contextoPrivado(dniAlumnoContexto) === contextoB;
    if (!esA && !esB) return errorPrivadoNoAutorizado();

    const emisor: ChatIdentidadPrivada = {
        actor,
        dniAlumnoContexto: esA ? (contextoA || undefined) : (contextoB || undefined)
    };
    const otro: ChatIdentidadPrivada = {
        actor: { id: esA ? idUsuarioB : idUsuarioA, rol: "", id_escuela: 0 },
        dniAlumnoContexto: esA ? (contextoB || undefined) : (contextoA || undefined)
    };
    const accesos = await validarAccesoParticipantesPrivados(fila.id_chat_sala, emisor.actor, emisor.dniAlumnoContexto, otro);
    if (accesos.error || !accesos.data) return errorPrivadoNoAutorizado();

    const participanteA = esA ? accesos.data.emisor : accesos.data.destino;
    const participanteB = esA ? accesos.data.destino : accesos.data.emisor;
    return {
        error: false,
        message: "Acceso privado autorizado.",
        data: { fila, participanteA, participanteB, otroParticipante: esA ? participanteB : participanteA },
        code: "CHAT_PRIVADO_ACCESO_AUTORIZADO"
    };
};

const mensajePrivadoPublico = (mensaje: ChatMensajePrivadoRow, actor: ChatActor, dniAlumnoContexto?: number): ChatMensajePrivadoPublico => {
    const { id_usuario, dni_alumno_contexto, ...mensajePublico } = mensaje;
    return {
        ...mensajePublico,
        es_propio: Number(id_usuario) === actor.id && Number(dni_alumno_contexto) === contextoPrivado(dniAlumnoContexto)
    };
};

const historialChatPrivado = async (
    actor: ChatActor,
    dniAlumnoContexto: number | undefined,
    entrada: unknown
): Promise<TipadoData<{
    id_chat_privado: number;
    mensajes: ChatMensajePrivadoPublico[];
    bloqueadoPorMi: boolean;
    bloqueadoPorOtro: boolean;
}>> => {
    const conversacion = await validarConversacionPrivada(actor, dniAlumnoContexto, entrada);
    if (conversacion.error || !conversacion.data) return errorPrivadoNoAutorizado();
    const id_chat_privado = Number(conversacion.data.fila.id_chat_privado);
    const mensajesRaw = await dataChat.listarMensajesPrivadosAutorizados(
        id_chat_privado,
        actor.id,
        contextoPrivado(dniAlumnoContexto)
    );
    const ultimoMensajeVisible = mensajesRaw.reduce(
        (ultimo, mensaje) => Math.max(ultimo, Number(mensaje.id_chat_mensaje_privado)),
        0
    );
    await dataChat.marcarMensajesPrivadosLeidos(
        id_chat_privado,
        actor.id,
        contextoPrivado(dniAlumnoContexto),
        ultimoMensajeVisible
    );
    const estado = await dataChat.obtenerEstadoBloqueoPrivado(
        Number(conversacion.data.fila.id_chat_sala),
        actor.id,
        conversacion.data.otroParticipante.actor.id
    );
    if (Array.isArray(mensajesRaw) && typeof estado.bloqueadoPorMi === "boolean"
        && typeof estado.bloqueadoPorOtro === "boolean") {
        return {
            error: false,
            message: "Historial privado cargado.",
            data: {
                id_chat_privado,
                mensajes: mensajesRaw.slice().reverse().map((mensaje) =>
                    mensajePrivadoPublico(mensaje, actor, dniAlumnoContexto)
                ),
                bloqueadoPorMi: estado.bloqueadoPorMi,
                bloqueadoPorOtro: estado.bloqueadoPorOtro
            },
            code: "CHAT_PRIVADO_HISTORIAL"
        };
    }
    return { error: true, message: "Error en el servidor: No se pudo recuperar el historial privado.", code: "ERROR_SERVIDOR" };
};

const marcarChatPrivadoLeido = async (
    actor: ChatActor,
    dniAlumnoContexto: number | undefined,
    entrada: unknown
): Promise<TipadoData<{ id_chat_privado: number; ultimoMensajeLeido: number }>> => {
    const datos = ChatSocketPrivadoLeerSchema.parse(entrada);
    const conversacion = await validarConversacionPrivada(actor, dniAlumnoContexto, datos);
    if (conversacion.error || !conversacion.data) return errorPrivadoNoAutorizado();

    const id_chat_privado = Number(conversacion.data.fila.id_chat_privado);
    const ultimoMensajeLeido = await dataChat.marcarMensajesPrivadosLeidos(
        id_chat_privado,
        actor.id,
        contextoPrivado(dniAlumnoContexto),
        datos.hastaMensajeId
    );
    return {
        error: false,
        message: "Lectura privada actualizada.",
        data: { id_chat_privado, ultimoMensajeLeido },
        code: "CHAT_PRIVADO_LEIDO"
    };
};

const abrirChatPrivado = async (parametros: {
    actor: ChatActor;
    salaId: unknown;
    dniAlumnoContexto?: number;
    destino: ChatIdentidadPrivada;
}): Promise<TipadoData<{
    id_chat_privado: number;
    mensajes: ChatMensajePrivadoPublico[];
    bloqueadoPorMi: boolean;
    bloqueadoPorOtro: boolean;
}>> => {
    const salaId = IdChatSalaSchema.parse(parametros.salaId);
    const accesos = await validarAccesoParticipantesPrivados(
        salaId,
        parametros.actor,
        parametros.dniAlumnoContexto,
        parametros.destino
    );
    if (accesos.error || !accesos.data) return errorPrivadoNoAutorizado();

    const participantes = [accesos.data.emisor, accesos.data.destino]
        .sort((a, b) => a.actor.id - b.actor.id);
    const participanteA = participantes[0];
    const participanteB = participantes[1];
    const id_chat_privado = await dataChat.obtenerOCrearConversacionPrivada({
        id_chat_sala: salaId,
        participante_a: {
            id_usuario: participanteA.actor.id,
            dni_alumno_contexto: contextoPrivado(participanteA.dniAlumnoContexto)
        },
        participante_b: {
            id_usuario: participanteB.actor.id,
            dni_alumno_contexto: contextoPrivado(participanteB.dniAlumnoContexto)
        }
    });
    const mensajesRaw = await dataChat.listarMensajesPrivadosAutorizados(
        id_chat_privado,
        parametros.actor.id,
        contextoPrivado(parametros.dniAlumnoContexto)
    );
    const ultimoMensajeVisible = mensajesRaw.reduce(
        (ultimo, mensaje) => Math.max(ultimo, Number(mensaje.id_chat_mensaje_privado)),
        0
    );
    await dataChat.marcarMensajesPrivadosLeidos(
        id_chat_privado,
        parametros.actor.id,
        contextoPrivado(parametros.dniAlumnoContexto),
        ultimoMensajeVisible
    );
    const estado = await dataChat.obtenerEstadoBloqueoPrivado(
        salaId,
        parametros.actor.id,
        accesos.data.destino.actor.id
    );
    const mensajes = mensajesRaw.slice().reverse().map((mensaje) =>
        mensajePrivadoPublico(mensaje, parametros.actor, parametros.dniAlumnoContexto)
    );
    if (Number.isSafeInteger(id_chat_privado) && id_chat_privado > 0 && Array.isArray(mensajes)
        && typeof estado.bloqueadoPorMi === "boolean" && typeof estado.bloqueadoPorOtro === "boolean") {
        return {
            error: false,
            message: "Conversación privada abierta.",
            data: {
                id_chat_privado,
                mensajes,
                bloqueadoPorMi: estado.bloqueadoPorMi,
                bloqueadoPorOtro: estado.bloqueadoPorOtro
            },
            code: "CHAT_PRIVADO_ABIERTO"
        };
    }
    return { error: true, message: "Error en el servidor: No se pudo abrir la conversación.", code: "ERROR_SERVIDOR" };
};

const enviarMensajePrivado = async (
    actor: ChatActor,
    dniAlumnoContexto: number | undefined,
    entrada: unknown
): Promise<TipadoData<ChatPrivadoEventoInterno & {
    mensaje: ChatMensajePrivadoPublico;
}>> => {
    const datos = ChatSocketPrivadoMensajeSchema.parse(entrada);
    const conversacion = await validarConversacionPrivada(actor, dniAlumnoContexto, datos);
    if (conversacion.error || !conversacion.data) return errorPrivadoNoAutorizado();

    const estado = await dataChat.obtenerEstadoBloqueoPrivado(
        conversacion.data.fila.id_chat_sala,
        actor.id,
        conversacion.data.otroParticipante.actor.id
    );
    if (estado.bloqueadoPorMi || estado.bloqueadoPorOtro) {
        return { error: true, message: "No puedes enviar mensajes en esta conversación mientras exista un bloqueo.", code: "CHAT_PRIVADO_BLOQUEADO" };
    }

    const mensaje = await dataChat.crearMensajePrivado({
        id_chat_privado: datos.idChatPrivado,
        id_usuario: actor.id,
        dni_alumno_contexto: contextoPrivado(dniAlumnoContexto),
        contenido: datos.contenido
    });
    if (Number.isSafeInteger(mensaje.id_chat_mensaje_privado) && mensaje.id_chat_mensaje_privado > 0) {
        return {
            error: false,
            message: "Mensaje privado enviado.",
            data: {
                id_chat_privado: datos.idChatPrivado,
                id_chat_sala: conversacion.data.fila.id_chat_sala,
                participantes: [conversacion.data.participanteA, conversacion.data.participanteB],
                mensaje: mensajePrivadoPublico(mensaje, actor, dniAlumnoContexto)
            },
            code: "CHAT_PRIVADO_MENSAJE_CREADO"
        };
    }
    return { error: true, message: "Error en el servidor: No se pudo guardar el mensaje privado.", code: "ERROR_SERVIDOR" };
};

const bloquearChatPrivado = async (
    actor: ChatActor,
    dniAlumnoContexto: number | undefined,
    entrada: unknown
): Promise<TipadoData<ChatPrivadoEventoInterno & { bloqueadoPorMi: boolean; bloqueadoPorOtro: boolean }>> => {
    const conversacion = await validarConversacionPrivada(actor, dniAlumnoContexto, entrada);
    if (conversacion.error || !conversacion.data) return errorPrivadoNoAutorizado();
    await dataChat.crearBloqueoPrivado({
        id_chat_sala: conversacion.data.fila.id_chat_sala,
        id_usuario_bloqueador: actor.id,
        id_usuario_bloqueado: conversacion.data.otroParticipante.actor.id
    });
    const estado = await dataChat.obtenerEstadoBloqueoPrivado(
        conversacion.data.fila.id_chat_sala,
        actor.id,
        conversacion.data.otroParticipante.actor.id
    );
    if (typeof estado.bloqueadoPorMi === "boolean" && typeof estado.bloqueadoPorOtro === "boolean") {
        return {
            error: false,
            message: "Participante bloqueado.",
            data: {
                id_chat_privado: conversacion.data.fila.id_chat_privado,
                id_chat_sala: conversacion.data.fila.id_chat_sala,
                participantes: [conversacion.data.participanteA, conversacion.data.participanteB],
                bloqueadoPorMi: estado.bloqueadoPorMi,
                bloqueadoPorOtro: estado.bloqueadoPorOtro
            },
            code: "CHAT_PRIVADO_BLOQUEADO_ACTUALIZADO"
        };
    }
    return { error: true, message: "Error en el servidor: No se pudo confirmar el bloqueo.", code: "ERROR_SERVIDOR" };
};

const desbloquearChatPrivado = async (
    actor: ChatActor,
    dniAlumnoContexto: number | undefined,
    entrada: unknown
): Promise<TipadoData<ChatPrivadoEventoInterno & { bloqueadoPorMi: boolean; bloqueadoPorOtro: boolean }>> => {
    const conversacion = await validarConversacionPrivada(actor, dniAlumnoContexto, entrada);
    if (conversacion.error || !conversacion.data) return errorPrivadoNoAutorizado();
    const estadoActual = await dataChat.obtenerEstadoBloqueoPrivado(
        conversacion.data.fila.id_chat_sala,
        actor.id,
        conversacion.data.otroParticipante.actor.id
    );
    if (!estadoActual.bloqueadoPorMi) {
        return { error: true, message: "Solo puedes quitar un bloqueo que hayas iniciado.", code: "CHAT_PRIVADO_SIN_BLOQUEO_PROPIO" };
    }
    await dataChat.eliminarBloqueoPrivado({
        id_chat_sala: conversacion.data.fila.id_chat_sala,
        id_usuario_bloqueador: actor.id,
        id_usuario_bloqueado: conversacion.data.otroParticipante.actor.id
    });
    const estado = await dataChat.obtenerEstadoBloqueoPrivado(
        conversacion.data.fila.id_chat_sala,
        actor.id,
        conversacion.data.otroParticipante.actor.id
    );
    if (typeof estado.bloqueadoPorMi === "boolean" && typeof estado.bloqueadoPorOtro === "boolean") {
        return {
            error: false,
            message: "Bloqueo quitado.",
            data: {
                id_chat_privado: conversacion.data.fila.id_chat_privado,
                id_chat_sala: conversacion.data.fila.id_chat_sala,
                participantes: [conversacion.data.participanteA, conversacion.data.participanteB],
                bloqueadoPorMi: estado.bloqueadoPorMi,
                bloqueadoPorOtro: estado.bloqueadoPorOtro
            },
            code: "CHAT_PRIVADO_BLOQUEO_QUITADO"
        };
    }
    return { error: true, message: "Error en el servidor: No se pudo confirmar el desbloqueo.", code: "ERROR_SERVIDOR" };
};

const listarCategoriasGestion = async (actor: ChatActor): Promise<TipadoData<{
    categorias: ChatCategoriaRow[];
    canales: ChatSalaRow[];
}>> => {
    const errorPermiso = validarTitular(actor);
    if (errorPermiso) return errorPermiso;
    const [categorias, resultadoCanales] = await Promise.all([
        dataChat.listarCategoriasGestion(actor.id_escuela),
        dataChat.listarSalasGestion(actor.id_escuela)
    ]);
    if (!Array.isArray(categorias) || resultadoCanales.error && !resultadoCanales.code.startsWith("NO_ACTIVE_")) {
        return { error: true, message: "No se pudieron cargar las categorías de chat.", code: "ERROR_SERVIDOR" };
    }
    return {
        error: false,
        message: "Categorías y canales de la escuela.",
        data: { categorias, canales: resultadoCanales.data ?? [] },
        code: "CHAT_CATEGORIAS_LISTADAS"
    };
};

const listarCategoriasAlumno = async (parametros: {
    actor: ChatActor;
    dniAlumnoContexto?: unknown;
}): Promise<TipadoData<{ categorias: ChatCategoriaRow[]; canales: ChatSalaRow[] }>> => {
    const contexto = HistorialChatSchema.pick({ dniAlumnoContexto: true }).parse({
        dniAlumnoContexto: parametros.dniAlumnoContexto
    });
    const alumno = await resolverDniAlumno(parametros.actor, contexto.dniAlumnoContexto);
    if (alumno.error || !alumno.data) {
        return { error: true, message: alumno.message, code: alumno.code };
    }
    const [categorias, resultadoCanales] = await Promise.all([
        dataChat.listarCategoriasAlumno(alumno.data.dni_alumno),
        dataChat.listarSalasAlumno(alumno.data.dni_alumno)
    ]);
    if (!Array.isArray(categorias)) {
        return { error: true, message: "No se pudieron cargar las categorías.", code: "ERROR_SERVIDOR" };
    }
    if (resultadoCanales.error && !resultadoCanales.code.startsWith("NO_ACTIVE_")) {
        return { error: true, message: "No se pudieron cargar los canales.", code: "ERROR_SERVIDOR" };
    }
    return {
        error: false,
        message: "Categorías y canales disponibles.",
        data: { categorias, canales: resultadoCanales.data ?? [] },
        code: "CHAT_CATEGORIAS_LISTADAS"
    };
};

const crearCategoria = async (parametros: {
    actor: ChatActor;
    entrada: unknown;
}): Promise<TipadoData<{ id: number; nombre: string; orden: number; activo: boolean }>> => {
    const datos = CrearCategoriaChatSchema.parse(parametros.entrada);
    const errorPermiso = validarTitular(parametros.actor);
    if (errorPermiso) return errorPermiso;
    const id = await dataChat.crearCategoria({
        id_escuela: parametros.actor.id_escuela,
        nombre: datos.nombre,
        orden: datos.orden
    });
    if (id > 0) {
        return {
            error: false,
            message: "Categoría creada.",
            data: { id, nombre: datos.nombre, orden: datos.orden, activo: true },
            code: "CHAT_CATEGORIA_CREADA"
        };
    }
    return { error: true, message: "No se pudo crear la categoría.", code: "ERROR_SERVIDOR" };
};

const modificarCategoria = async (parametros: {
    actor: ChatActor;
    id: unknown;
    entrada: unknown;
}): Promise<TipadoData<{ id: number }>> => {
    const id = IdCategoriaChatSchema.parse(parametros.id);
    const datos = ModificarCategoriaChatSchema.parse(parametros.entrada);
    const errorPermiso = validarTitular(parametros.actor);
    if (errorPermiso) return errorPermiso;
    if (!await dataChat.existeCategoriaGestion(id, parametros.actor.id_escuela)) {
        return { error: true, message: "La categoría no existe en esta escuela.", code: "CHAT_CATEGORIA_NO_EXISTE" };
    }
    await dataChat.modificarCategoria({ id, id_escuela: parametros.actor.id_escuela, ...datos });
    return { error: false, message: "Categoría modificada.", data: { id }, code: "CHAT_CATEGORIA_MODIFICADA" };
};

const desactivarCategoria = async (parametros: {
    actor: ChatActor;
    id: unknown;
}): Promise<TipadoData<{ id: number; activo: false }>> => {
    const id = IdCategoriaChatSchema.parse(parametros.id);
    const errorPermiso = validarTitular(parametros.actor);
    if (errorPermiso) return errorPermiso;
    if (!await dataChat.existeCategoriaGestion(id, parametros.actor.id_escuela)) {
        return { error: true, message: "La categoría no existe en esta escuela.", code: "CHAT_CATEGORIA_NO_EXISTE" };
    }
    if (await dataChat.categoriaTieneSalasActivas(id, parametros.actor.id_escuela)) {
        return { error: true, message: "Reasigna o cierra los canales activos antes de desactivar la categoría.", code: "CHAT_CATEGORIA_CON_SALAS" };
    }
    await dataChat.desactivarCategoria(id, parametros.actor.id_escuela);
    return { error: false, message: "Categoría desactivada.", data: { id, activo: false }, code: "CHAT_CATEGORIA_DESACTIVADA" };
};

const crearMensajeComunidad = async (parametros: {
    actor: ChatActor;
    id: unknown;
    query: unknown;
    entrada: unknown;
}): Promise<TipadoData<ChatMensajePublico & { id_chat_sala: number }>> => {
    const id_chat_sala = IdChatSalaSchema.parse(parametros.id);
    const query = HistorialChatSchema.pick({ dniAlumnoContexto: true }).parse(parametros.query);
    const datos = CrearMensajeComunidadSchema.parse(parametros.entrada);
    const acceso = await validarAccesoSala(parametros.actor, id_chat_sala, query.dniAlumnoContexto);
    if (acceso.error || !acceso.data) {
        return { error: true, message: acceso.message, code: acceso.code };
    }
    const sala = await dataChat.obtenerSalaComunidad(id_chat_sala);
    if (!sala || sala.estado !== "activos") {
        return { error: true, message: "El canal no está disponible.", code: "CHAT_NO_AUTORIZADO" };
    }
    if (parametros.actor.rol === "alumno") {
        if (Number(sala.solo_lectura) === 1) {
            return { error: true, message: "Este canal es de solo lectura.", code: "CHAT_SOLO_LECTURA" };
        }
        if (await dataChat.estaSilenciado(id_chat_sala, acceso.data.dni_alumno!)) {
            return { error: true, message: "No puedes escribir en este canal.", code: "CHAT_USUARIO_SILENCIADO" };
        }
        if (/(^|\s)@todos\b/iu.test(datos.contenido)) {
            return { error: true, message: "Solo el titular puede mencionar a todos.", code: "PROHIBIDO" };
        }
    }
    if (datos.id_mensaje_padre !== undefined) {
        const padre = await dataChat.obtenerMensajeSala(id_chat_sala, datos.id_mensaje_padre);
        if (!padre || padre.id_mensaje_padre !== null || padre.fecha_borrado !== null) {
            return { error: true, message: "El mensaje padre no existe en este canal o ya fue eliminado.", code: "CHAT_MENSAJE_NO_EXISTE" };
        }
    }
    const mensaje = await dataChat.crearMensaje({
        id_chat_sala,
        id_usuario: parametros.actor.id,
        dni_alumno_contexto: parametros.actor.rol === "alumno" ? acceso.data.dni_alumno ?? null : null,
        contenido: datos.contenido,
        id_mensaje_padre: datos.id_mensaje_padre ?? null
    });
    const [publico] = await convertirMensajesPublicos([mensaje], parametros.actor.id);
    return {
        error: false,
        message: "Mensaje enviado.",
        data: { ...publico, id_chat_sala },
        code: "CHAT_MENSAJE_CREADO"
    };
};

const listarHilo = async (parametros: {
    actor: ChatActor;
    id: unknown;
    idMensaje: unknown;
    query: unknown;
}): Promise<TipadoData<{
    padre: ChatMensajePublico;
    mensajes: ChatMensajePublico[];
    siguienteAntes: number | null;
}>> => {
    const id_chat_sala = IdChatSalaSchema.parse(parametros.id);
    const query = HiloChatSchema.parse({ ...parametros.query as object, id_mensaje_padre: parametros.idMensaje });
    const acceso = await validarAccesoSala(parametros.actor, id_chat_sala, query.dniAlumnoContexto);
    if (acceso.error || !acceso.data) {
        return { error: true, message: acceso.message, code: acceso.code };
    }
    const padre = await dataChat.obtenerMensajeCompleto(id_chat_sala, query.id_mensaje_padre);
    if (!padre || padre.id_mensaje_padre !== null) {
        return { error: true, message: "El hilo no existe en este canal.", code: "CHAT_MENSAJE_NO_EXISTE" };
    }
    const resultado = await dataChat.listarHiloAutorizado(
        id_chat_sala,
        query.id_mensaje_padre,
        query.limite + 1,
        query.antes
    );
    const hayMas = resultado.length > query.limite;
    const [padrePublico] = await convertirMensajesPublicos([padre], parametros.actor.id);
    const paginaCronologica = resultado.slice(0, query.limite).reverse();
    const mensajes = await convertirMensajesPublicos(paginaCronologica, parametros.actor.id);
    return {
        error: false,
        message: "Respuestas del hilo.",
        data: {
            padre: padrePublico,
            mensajes,
            siguienteAntes: hayMas && resultado.length > 0
                ? resultado[Math.min(query.limite, resultado.length) - 1].id_chat_mensaje
                : null
        },
        code: "CHAT_HILO_LISTADO"
    };
};

const listarFijados = async (parametros: {
    actor: ChatActor;
    id: unknown;
    query: unknown;
}): Promise<TipadoData<ChatMensajePublico[]>> => {
    const id_chat_sala = IdChatSalaSchema.parse(parametros.id);
    const query = HistorialChatSchema.pick({ dniAlumnoContexto: true }).parse(parametros.query);
    const acceso = await validarAccesoSala(parametros.actor, id_chat_sala, query.dniAlumnoContexto);
    if (acceso.error || !acceso.data) return { error: true, message: acceso.message, code: acceso.code };
    const filas = await dataChat.listarFijadosAutorizados(id_chat_sala);
    return {
        error: false,
        message: "Mensajes fijados.",
        data: await convertirMensajesPublicos(filas, parametros.actor.id),
        code: "CHAT_FIJADOS_LISTADOS"
    };
};

const actualizarFijado = async (parametros: {
    actor: ChatActor;
    id: unknown;
    idMensaje: unknown;
    entrada: unknown;
}): Promise<TipadoData<{ id_chat_mensaje: number; es_fijado: boolean }>> => {
    const id_chat_sala = IdChatSalaSchema.parse(parametros.id);
    const id_chat_mensaje = IdChatSalaSchema.parse(parametros.idMensaje);
    const { es_fijado } = ChatFijadoSchema.parse(parametros.entrada);
    const errorPermiso = validarTitular(parametros.actor);
    if (errorPermiso) return errorPermiso;
    if (!await dataChat.existeSalaGestion(id_chat_sala, parametros.actor.id_escuela)) {
        return { error: true, message: "El canal no existe en esta escuela.", code: "CHAT_NO_AUTORIZADO" };
    }
    const mensaje = await dataChat.obtenerMensajeSala(id_chat_sala, id_chat_mensaje);
    if (!mensaje || mensaje.fecha_borrado !== null) {
        return { error: true, message: "El mensaje no existe o fue eliminado.", code: "CHAT_MENSAJE_NO_EXISTE" };
    }
    await dataChat.actualizarFijado({
        id_chat_sala,
        id_escuela: parametros.actor.id_escuela,
        id_chat_mensaje,
        es_fijado
    });
    return {
        error: false,
        message: es_fijado ? "Mensaje fijado." : "Fijado quitado.",
        data: { id_chat_mensaje, es_fijado },
        code: "CHAT_FIJADO_ACTUALIZADO"
    };
};

const borrarMensajeComunidad = async (parametros: {
    actor: ChatActor;
    id: unknown;
    idMensaje: unknown;
}): Promise<TipadoData<{ id_chat_mensaje: number; fecha_borrado: string }>> => {
    const id_chat_sala = IdChatSalaSchema.parse(parametros.id);
    const id_chat_mensaje = IdChatSalaSchema.parse(parametros.idMensaje);
    const errorPermiso = validarTitular(parametros.actor);
    if (errorPermiso) return errorPermiso;
    if (!await dataChat.existeSalaGestion(id_chat_sala, parametros.actor.id_escuela)) {
        return { error: true, message: "El canal no existe en esta escuela.", code: "CHAT_NO_AUTORIZADO" };
    }
    const mensaje = await dataChat.obtenerMensajeSala(id_chat_sala, id_chat_mensaje);
    if (!mensaje || mensaje.fecha_borrado !== null) {
        return { error: true, message: "El mensaje no existe o ya fue eliminado.", code: "CHAT_MENSAJE_NO_EXISTE" };
    }
    await dataChat.borrarMensajeLogico({
        id_chat_sala,
        id_escuela: parametros.actor.id_escuela,
        id_chat_mensaje,
        borrado_por: parametros.actor.id
    });
    return {
        error: false,
        message: "Mensaje eliminado.",
        data: { id_chat_mensaje, fecha_borrado: new Date().toISOString() },
        code: "CHAT_MENSAJE_ELIMINADO"
    };
};

const alternarReaccion = async (parametros: {
    actor: ChatActor;
    id: unknown;
    idMensaje: unknown;
    query: unknown;
    entrada: unknown;
}): Promise<TipadoData<{ id_mensaje: number; emoji: string; activa: boolean; conteos: ChatReaccionPublica[] }>> => {
    const id_chat_sala = IdChatSalaSchema.parse(parametros.id);
    const id_chat_mensaje = IdChatSalaSchema.parse(parametros.idMensaje);
    const query = HistorialChatSchema.pick({ dniAlumnoContexto: true }).parse(parametros.query);
    const { emoji } = ChatReaccionSchema.parse(parametros.entrada);
    const acceso = await validarAccesoSala(parametros.actor, id_chat_sala, query.dniAlumnoContexto);
    if (acceso.error || !acceso.data) return { error: true, message: acceso.message, code: acceso.code };
    const mensaje = await dataChat.obtenerMensajeSala(id_chat_sala, id_chat_mensaje);
    if (!mensaje || mensaje.fecha_borrado !== null) {
        return { error: true, message: "No se puede reaccionar a un mensaje eliminado.", code: "CHAT_MENSAJE_NO_EXISTE" };
    }
    const activa = await dataChat.alternarReaccion({
        id_chat_sala,
        id_chat_mensaje,
        id_usuario: parametros.actor.id,
        emoji
    });
    const reacciones: ChatReaccionRow[] = await dataChat.listarReaccionesMensajes([id_chat_mensaje], parametros.actor.id);
    return {
        error: false,
        message: "Reacción actualizada.",
        data: {
            id_mensaje: id_chat_mensaje,
            emoji,
            activa,
            conteos: reacciones.map((reaccion) => ({
                emoji: reaccion.emoji,
                cantidad: Number(reaccion.cantidad),
                activa: Number(reaccion.activa) === 1
            }))
        },
        code: "CHAT_REACCION_ACTUALIZADA"
    };
};

const listarSilencios = async (parametros: { actor: ChatActor; id: unknown }): Promise<TipadoData<ChatSilencioRow[]>> => {
    const id_chat_sala = IdChatSalaSchema.parse(parametros.id);
    const errorPermiso = validarTitular(parametros.actor);
    if (errorPermiso) return errorPermiso;
    if (!await dataChat.existeSalaGestion(id_chat_sala, parametros.actor.id_escuela)) {
        return { error: true, message: "El canal no existe en esta escuela.", code: "CHAT_NO_AUTORIZADO" };
    }
    return {
        error: false,
        message: "Alumnos silenciados en el canal.",
        data: await dataChat.listarSilencios(id_chat_sala),
        code: "CHAT_SILENCIOS_LISTADOS"
    };
};

const crearSilencio = async (parametros: {
    actor: ChatActor;
    id: unknown;
    entrada: unknown;
}): Promise<TipadoData<{ id_chat_sala: number; dni_alumno: number; activo: true }>> => {
    const id_chat_sala = IdChatSalaSchema.parse(parametros.id);
    const { dni_alumno } = CrearChatSilencioSchema.parse(parametros.entrada);
    const errorPermiso = validarTitular(parametros.actor);
    if (errorPermiso) return errorPermiso;
    if (!await dataChat.existeSalaGestion(id_chat_sala, parametros.actor.id_escuela)
        || !await dataChat.alumnoPuedeAccederSala(id_chat_sala, dni_alumno)) {
        return { error: true, message: "El alumno no tiene acceso vigente a este canal de la escuela.", code: "CHAT_NO_AUTORIZADO" };
    }
    await dataChat.crearSilencio({
        id_chat_sala,
        dni_alumno,
        silenciado_por: parametros.actor.id
    });
    return {
        error: false,
        message: "Alumno silenciado en este canal.",
        data: { id_chat_sala, dni_alumno, activo: true },
        code: "CHAT_SILENCIO_ACTUALIZADO"
    };
};

const quitarSilencio = async (parametros: {
    actor: ChatActor;
    id: unknown;
    dniAlumno: unknown;
}): Promise<TipadoData<{ id_chat_sala: number; dni_alumno: number; activo: false }>> => {
    const id_chat_sala = IdChatSalaSchema.parse(parametros.id);
    const { dni_alumno } = CrearChatSilencioSchema.pick({ dni_alumno: true }).parse({ dni_alumno: parametros.dniAlumno });
    const errorPermiso = validarTitular(parametros.actor);
    if (errorPermiso) return errorPermiso;
    if (!await dataChat.existeSalaGestion(id_chat_sala, parametros.actor.id_escuela)) {
        return { error: true, message: "El canal no existe en esta escuela.", code: "CHAT_NO_AUTORIZADO" };
    }
    await dataChat.quitarSilencio(id_chat_sala, dni_alumno);
    return {
        error: false,
        message: "Silencio quitado.",
        data: { id_chat_sala, dni_alumno, activo: false },
        code: "CHAT_SILENCIO_ACTUALIZADO"
    };
};

export const method = {
    listarSalasGestion: tryCatchDatos(listarSalasGestion),
    listarCategoriasGestion: tryCatchDatos(listarCategoriasGestion),
    listarCategoriasAlumno: tryCatchDatos(listarCategoriasAlumno),
    crearSala: tryCatchDatos(crearSala),
    modificarSala: tryCatchDatos(modificarSala),
    eliminarSala: tryCatchDatos(eliminarSala),
    cerrarSala: tryCatchDatos(cerrarSala),
    crearCategoria: tryCatchDatos(crearCategoria),
    modificarCategoria: tryCatchDatos(modificarCategoria),
    desactivarCategoria: tryCatchDatos(desactivarCategoria),
    listarSalasAlumno: tryCatchDatos(listarSalasAlumno),
    listarConteosNoLeidos: tryCatchDatos(listarConteosNoLeidos),
    marcarSalaGrupalLeida: tryCatchDatos(marcarSalaGrupalLeida),
    validarAccesoSala: tryCatchDatos(validarAccesoSala),
    validarAccesosSalaEnLote: tryCatchDatos(validarAccesosSalaEnLote),
    listarDestinatariosConteoGrupal: tryCatchDatos(listarDestinatariosConteoGrupal),
    listarParticipantesEnLinea: tryCatchDatos(listarParticipantesEnLinea),
    historialSala: tryCatchDatos(historialSala),
    crearMensajeComunidad: tryCatchDatos(crearMensajeComunidad),
    listarHilo: tryCatchDatos(listarHilo),
    listarFijados: tryCatchDatos(listarFijados),
    actualizarFijado: tryCatchDatos(actualizarFijado),
    borrarMensajeComunidad: tryCatchDatos(borrarMensajeComunidad),
    alternarReaccion: tryCatchDatos(alternarReaccion),
    listarSilencios: tryCatchDatos(listarSilencios),
    crearSilencio: tryCatchDatos(crearSilencio),
    quitarSilencio: tryCatchDatos(quitarSilencio),
    abrirChatPrivado: tryCatchDatos(abrirChatPrivado),
    historialChatPrivado: tryCatchDatos(historialChatPrivado),
    marcarChatPrivadoLeido: tryCatchDatos(marcarChatPrivadoLeido),
    enviarMensajePrivado: tryCatchDatos(enviarMensajePrivado),
    bloquearChatPrivado: tryCatchDatos(bloquearChatPrivado),
    desbloquearChatPrivado: tryCatchDatos(desbloquearChatPrivado)
};