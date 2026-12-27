import { Server as HttpServer } from "http";
import { randomUUID } from "crypto";
import jwt, { JwtPayload } from "jsonwebtoken";
import { Server, Socket } from "socket.io";
import { z } from "zod";
import { method as dataUsuario } from "../data/usuario.data";
import { ChatActor, identidadConteoChat, method as servicioChat } from "../Servicio/chat.servicio";
import { ClientError } from "../utils/error";
import {
    ChatSocketMensajeSchema,
    ChatSocketPrivadoAbrirSchema,
    ChatSocketPrivadoEstadoSchema,
    ChatSocketPrivadoLeerSchema,
    ChatSocketPrivadoMensajeSchema,
    ChatSocketUnirseSchema,
    ChatSocketGrupalLeerSchema
} from "../squemas/chat";

interface ContextoSala {
    dniAlumnoContexto?: number;
}

interface DestinoPrivado {
    actor: ChatActor;
    dniAlumnoContexto?: number;
}

export const CHAT_ENVIO_LIMITE = {
    mensajes: 5,
    ventanaMs: 10_000
} as const;

type SocketChat = Socket & {
    data: {
        actor: ChatActor;
        chatContextos: Record<string, ContextoSala>;
        chatDestinos: Record<string, Record<string, DestinoPrivado>>;
        chatEnvios: number[];
    };
};

const obtenerTokenCookie = (cookieHeader?: string): string | undefined => {
    if (!cookieHeader) return undefined;
    const cookie = cookieHeader.split(";").map((parte) => parte.trim())
        .find((parte) => parte.startsWith("token="));
    if (!cookie) return undefined;
    return decodeURIComponent(cookie.slice("token=".length));
};

const origenPermitido = (origin?: string): boolean => {
    if (!origin) return true;
    const frontendUrl = process.env.URL_CLIENTE?.replace(/\/+$/, "");
    const origenes = [
        frontendUrl,
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://192.168.1.12:5173"
    ].filter(Boolean) as string[];
    return origenes.includes(origin)
        || origin.endsWith(".vercel.app")
        || origin.endsWith(".up.railway.app")
        || origin.endsWith("elphis.lat")
        || origin.includes("localhost")
        || origin.includes("127.0.0.1")
        || origin.includes("192.168.");
};

const salaSocket = (id_chat_sala: number): string => `chat:${id_chat_sala}`;
const salaAvisosCuenta = (id_usuario: number): string => `chat:avisos:cuenta:${id_usuario}`;

const emitirConteos = async (io: Server, actor: ChatActor): Promise<void> => {
    try {
        const resultado = await servicioChat.listarConteosNoLeidos(actor);
        if (resultado.error || !resultado.data) return;
        io.to(salaAvisosCuenta(actor.id)).emit("chat:conteos", resultado.data);
    } catch (error) {
        console.error("No se pudieron actualizar los conteos de mensajes del chat.", error);
    }
};

const emitirIncrementoConteosGrupales = async (
    io: Server,
    salaId: number,
    idMensaje: number,
    emisor: ChatActor,
    dniAlumnoContexto?: number
): Promise<void> => {
    try {
        const resultado = await servicioChat.listarDestinatariosConteoGrupal(salaId, emisor, dniAlumnoContexto);
        if (resultado.error || !resultado.data) return;
        const conteos = resultado.data;
        const identidadId = identidadConteoChat(emisor.id, dniAlumnoContexto);
        const cuentas = new Set(conteos.destinatarios.map(({ id }) => id));
        cuentas.forEach((idUsuario) => {
            io.to(salaAvisosCuenta(idUsuario)).emit("chat:conteos:incrementar", {
                salaId: conteos.salaId,
                idMensaje,
                salaNombre: conteos.salaNombre,
                identidadId,
                tipo: "grupal"
            });
        });
    } catch (error) {
        console.error("No se pudo actualizar el conteo grupal del chat.", error);
    }
};

const actorDe = (socket: SocketChat): ChatActor => socket.data.actor;
const contextoDe = (socket: SocketChat, salaId: number): ContextoSala | undefined =>
    socket.data.chatContextos[String(salaId)];

const identidadCoincide = (
    socket: SocketChat,
    contexto: ContextoSala,
    participante: DestinoPrivado
): boolean => socket.data.actor.id === participante.actor.id
    && (contexto.dniAlumnoContexto ?? 0) === (participante.dniAlumnoContexto ?? 0);

const validarCupoEnvio = (socket: SocketChat): void => {
    const ahora = Date.now();
    const enviosRecientes = socket.data.chatEnvios.filter((fecha: number) => ahora - fecha < CHAT_ENVIO_LIMITE.ventanaMs);
    if (enviosRecientes.length >= CHAT_ENVIO_LIMITE.mensajes) {
        socket.data.chatEnvios = enviosRecientes;
        throw new ClientError("Alcanzaste el límite de mensajes. Espera un momento antes de volver a enviar.", 429, "CHAT_LIMITE_ENVIO");
    }
    enviosRecientes.push(ahora);
    socket.data.chatEnvios = enviosRecientes;
};

const actualizarPresenciaSala = async (io: Server, id_chat_sala: number): Promise<void> => {
    const sala = salaSocket(id_chat_sala);
    try {
        const miembrosRaw = await io.in(sala).fetchSockets();
        const miembros: Array<{ socket: SocketChat; contexto: ContextoSala }> = [];
        for (const miembroRaw of miembrosRaw) {
            const miembro = miembroRaw as unknown as SocketChat;
            const contexto = miembro.data.chatContextos?.[String(id_chat_sala)];
            if (!contexto) {
                delete miembro.data.chatContextos?.[String(id_chat_sala)];
                delete miembro.data.chatDestinos?.[String(id_chat_sala)];
                await miembro.leave(sala);
                continue;
            }
            miembros.push({ socket: miembro, contexto });
        }

        const resultado = await servicioChat.listarParticipantesEnLinea(
            id_chat_sala,
            miembros.map(({ socket, contexto }) => ({
                actor: actorDe(socket),
                dniAlumnoContexto: contexto.dniAlumnoContexto
            }))
        );
        if (resultado.error || !resultado.data) return;

        const indicesAutorizados = new Set(resultado.data.indicesAutorizados);
        for (const [indice, { socket: miembro }] of miembros.entries()) {
            if (!indicesAutorizados.has(indice)) {
                delete miembro.data.chatContextos[String(id_chat_sala)];
                delete miembro.data.chatDestinos[String(id_chat_sala)];
                await miembro.leave(sala);
            }
        }

        for (const [indice, { socket: miembro }] of miembros.entries()) {
            if (indicesAutorizados.has(indice)) {
                const directorio: Record<string, DestinoPrivado> = {};
                const participantes = resultado.data.participantes.flatMap((participante) => {
                    const destino = miembros[participante.indice];
                    if (!destino) return [];
                    const esPropio = participante.id_usuario === actorDe(miembro).id;
                    const participanteId = randomUUID();
                    if (!esPropio) {
                        directorio[participanteId] = {
                            actor: actorDe(destino.socket),
                            dniAlumnoContexto: destino.contexto.dniAlumnoContexto
                        };
                    }
                    const {
                        indice: _indice,
                        id_usuario: _idUsuario,
                        dniAlumnoContexto: _dniAlumnoContexto,
                        ...identidad
                    } = participante;
                        return [{ ...identidad, identidadId: identidadConteoChat(_idUsuario, _dniAlumnoContexto), participanteId, es_propio: esPropio }];
                });
                miembro.data.chatDestinos[String(id_chat_sala)] = directorio;
                miembro.emit("chat:presencia", { salaId: id_chat_sala, participantes });
            }
        }
    } catch (error) {
        console.error("No se pudo actualizar la presencia de la sala de chat.", error);
    }
};

const buscarSocketsPrivados = async (
    io: Server,
    salaId: number,
    participantes: [DestinoPrivado, DestinoPrivado]
): Promise<Array<{ socket: SocketChat; contexto: ContextoSala }>> => {
    const sala = salaSocket(salaId);
    const miembrosRaw = await io.in(sala).fetchSockets();
    const miembros: Array<{ socket: SocketChat; contexto: ContextoSala; participante: DestinoPrivado }> = [];
    for (const miembroRaw of miembrosRaw) {
        const miembro = miembroRaw as unknown as SocketChat;
        const contexto = contextoDe(miembro, salaId);
        if (!contexto) {
            delete miembro.data.chatContextos[String(salaId)];
            delete miembro.data.chatDestinos[String(salaId)];
            await miembro.leave(sala);
            continue;
        }
        const participante = participantes.find((identidad) => identidadCoincide(miembro, contexto, identidad));
        if (participante) miembros.push({ socket: miembro, contexto, participante });
    }

    if (miembros.length === 0) return [];
    const resultado = await servicioChat.validarAccesosSalaEnLote(
        salaId,
        miembros.map(({ contexto, participante }) => ({
            actor: participante.actor,
            dniAlumnoContexto: contexto.dniAlumnoContexto
        }))
    );
    if (resultado.error || !resultado.data) return [];
    const indicesAutorizados = new Set(resultado.data.indicesAutorizados);
    let revocado = false;
    for (const [indice, { socket }] of miembros.entries()) {
        if (!indicesAutorizados.has(indice)) {
            delete socket.data.chatContextos[String(salaId)];
            delete socket.data.chatDestinos[String(salaId)];
            await socket.leave(sala);
            revocado = true;
        }
    }
    if (revocado) await actualizarPresenciaSala(io, salaId);
    return miembros.filter((_miembro, indice) => indicesAutorizados.has(indice));
};

export const errorCliente = (error: unknown): string => {
    if (error instanceof ClientError || error instanceof z.ZodError) return error.message;
    const errorBD = error as { code?: unknown; message?: unknown };
    if (errorBD?.code === "ER_NO_SUCH_TABLE" && typeof errorBD.message === "string") {
        if (/chat_lecturas_privadas/i.test(errorBD.message)) {
            return "Falta la tabla de lectura usada por los contadores de mensajes privados. Aplica server/consultas.data/chat_privado_lecturas.sql en la misma base de datos que usa el servidor; no hace falta reiniciarlo.";
        }
        if (/chat_lecturas_grupales/i.test(errorBD.message)) {
            return "Falta la tabla de lectura usada por los contadores de mensajes grupales. Aplica server/consultas.data/chat_grupal_lecturas.sql en la misma base de datos que usa el servidor; no hace falta reiniciarlo.";
        }
        if (/chat_(?:conversaciones_privadas|mensajes_privados|bloqueos_privados)/i.test(errorBD.message)) {
            return "Faltan tablas base del chat privado. Aplica server/consultas.data/chat_privado.sql en la misma base de datos que usa el servidor; no hace falta reiniciarlo.";
        }
    }
    return "No se pudo completar la solicitud de chat.";
};

const responderError = (ack: unknown, error: unknown): void => {
    if (!(error instanceof ClientError) && !(error instanceof z.ZodError)) {
        console.error("Error inesperado al procesar una solicitud de chat.", error);
    }
    if (typeof ack === "function") {
        ack({ error: true, message: errorCliente(error) });
    }
};

export const configurarChatSocket = (servidor: HttpServer): Server => {
    const io = new Server(servidor, {
        cors: {
            origin: (origin, callback) => {
                if (origenPermitido(origin)) callback(null, origin);
                else callback(new Error("Origen no permitido"));
            },
            credentials: true
        }
    });

    io.use(async (socket, next) => {
        try {
            const token = obtenerTokenCookie(socket.handshake.headers.cookie);
            const clave = process.env.JWT_CLAVE;
            if (!token || !clave) return next(new Error("Sesión no válida."));

            const payload = jwt.verify(token, clave);
            if (typeof payload === "string" || !Number.isInteger(payload.id)
                || typeof payload.rol !== "string") {
                return next(new Error("Sesión no válida."));
            }

            const usuario = await dataUsuario.buscarIdUsuario(Number(payload.id));
            if (usuario.error || usuario.data?.rol !== payload.rol) {
                return next(new Error("Sesión no válida."));
            }

            const jwtUsuario = payload as JwtPayload & { id: number; rol: string; id_escuela?: number };
            const socketChat = socket as SocketChat;
            socketChat.data.actor = {
                id: Number(jwtUsuario.id),
                rol: jwtUsuario.rol,
                id_escuela: Number(jwtUsuario.id_escuela) || 0
            };
            socketChat.data.chatContextos = {};
            socketChat.data.chatDestinos = {};
            socketChat.data.chatEnvios = [];
            await socketChat.join(salaAvisosCuenta(socketChat.data.actor.id));
            next();
        } catch {
            next(new Error("Sesión no válida."));
        }
    });

    io.on("connection", (rawSocket) => {
        const socket = rawSocket as SocketChat;
        void emitirConteos(io, actorDe(socket));

        socket.on("chat:unirse", (entrada: unknown, ack?: unknown) => {
            void (async () => {
                const datos = ChatSocketUnirseSchema.parse(entrada);
                const acceso = await servicioChat.validarAccesoSala(
                    actorDe(socket),
                    datos.salaId,
                    datos.dniAlumnoContexto
                );
                if (acceso.error) throw new ClientError(acceso.message, 403, acceso.code);
                const claveSala = String(datos.salaId);
                socket.data.chatContextos[claveSala] = {
                    dniAlumnoContexto: datos.dniAlumnoContexto
                };
                socket.data.chatDestinos[claveSala] ??= {};
                await socket.join(salaSocket(datos.salaId));
                await actualizarPresenciaSala(io, datos.salaId);
                if (typeof ack === "function") ack({ error: false, salaId: datos.salaId });
            })().catch((error: unknown) => responderError(ack, error));
        });

        socket.on("chat:salir", (entrada: unknown, ack?: unknown) => {
            void (async () => {
                const datos = ChatSocketUnirseSchema.pick({ salaId: true }).parse(entrada);
                const claveSala = String(datos.salaId);
                delete socket.data.chatContextos[claveSala];
                delete socket.data.chatDestinos[claveSala];
                await socket.leave(salaSocket(datos.salaId));
                await actualizarPresenciaSala(io, datos.salaId);
                if (typeof ack === "function") ack({ error: false, salaId: datos.salaId });
            })().catch((error: unknown) => responderError(ack, error));
        });

        socket.on("chat:grupo:leer", (entrada: unknown, ack?: unknown) => {
            void (async () => {
                const datos = ChatSocketGrupalLeerSchema.parse(entrada);
                const contexto = contextoDe(socket, datos.salaId);
                if (!contexto) throw new ClientError("Primero debes ingresar a la sala.", 403, "CHAT_NO_UNIDO");
                const resultado = await servicioChat.marcarSalaGrupalLeida(
                    actorDe(socket),
                    contexto.dniAlumnoContexto,
                    datos
                );
                if (resultado.error || !resultado.data) {
                    throw new ClientError(resultado.message, 403, resultado.code);
                }
                await emitirConteos(io, actorDe(socket));
                if (typeof ack === "function") ack({ error: false, data: resultado.data });
            })().catch((error: unknown) => responderError(ack, error));
        });

        socket.on("disconnect", () => {
            const salas = Object.keys(socket.data.chatContextos);
            socket.data.chatContextos = {};
            socket.data.chatDestinos = {};
            salas.forEach((sala) => void actualizarPresenciaSala(io, Number(sala)));
        });

        socket.on("chat:enviar", (entrada: unknown, ack?: unknown) => {
            void (async () => {
                const datos = ChatSocketMensajeSchema.parse(entrada);
                const contexto = socket.data.chatContextos[String(datos.salaId)];
                if (!contexto || contexto.dniAlumnoContexto !== datos.dniAlumnoContexto) {
                    throw new ClientError("Primero debes ingresar a la sala.", 403, "CHAT_NO_UNIDO");
                }

                validarCupoEnvio(socket);

                const resultadoMensaje = await servicioChat.enviarMensaje(actorDe(socket), datos);
                if (resultadoMensaje.error || !resultadoMensaje.data) {
                    throw new ClientError(resultadoMensaje.message, 403, resultadoMensaje.code);
                }
                const mensaje = resultadoMensaje.data;
                const sala = salaSocket(datos.salaId);
                const miembros = await io.in(sala).fetchSockets();
                const miembrosConContexto: Array<{ miembro: SocketChat; contexto: ContextoSala }> = [];
                for (const miembroRaw of miembros) {
                    const miembro = miembroRaw as unknown as SocketChat;
                    const contextoMiembro = miembro.data.chatContextos?.[String(datos.salaId)];
                    if (!contextoMiembro) {
                        delete miembro.data.chatContextos?.[String(datos.salaId)];
                        await miembro.leave(sala);
                        continue;
                    }
                    miembrosConContexto.push({ miembro, contexto: contextoMiembro });
                }

                const resultadoAccesos = await servicioChat.validarAccesosSalaEnLote(
                    datos.salaId,
                    miembrosConContexto.map(({ miembro, contexto }) => ({
                        actor: actorDe(miembro),
                        dniAlumnoContexto: contexto.dniAlumnoContexto
                    }))
                );
                if (resultadoAccesos.error || !resultadoAccesos.data) {
                    throw new ClientError(resultadoAccesos.message, 503, resultadoAccesos.code);
                }
                const indicesAutorizados = new Set(resultadoAccesos.data.indicesAutorizados);
                await emitirIncrementoConteosGrupales(
                    io,
                    datos.salaId,
                    mensaje.id_chat_mensaje,
                    actorDe(socket),
                    contexto.dniAlumnoContexto
                );
                let miembroRevocado = false;
                for (const [indice, { miembro }] of miembrosConContexto.entries()) {
                    if (indicesAutorizados.has(indice)) {
                        miembro.emit("chat:mensaje", {
                            ...mensaje,
                            es_propio: actorDe(miembro).id === actorDe(socket).id
                        });
                    } else {
                        delete miembro.data.chatContextos[String(datos.salaId)];
                        delete miembro.data.chatDestinos[String(datos.salaId)];
                        await miembro.leave(sala);
                        miembroRevocado = true;
                    }
                }
                if (miembroRevocado) await actualizarPresenciaSala(io, datos.salaId);
                if (typeof ack === "function") ack({ error: false, data: mensaje });
            })().catch((error: unknown) => responderError(ack, error));
        });

        socket.on("chat:privado:abrir", (entrada: unknown, ack?: unknown) => {
            void (async () => {
                const datos = ChatSocketPrivadoAbrirSchema.parse(entrada);
                const contexto = contextoDe(socket, datos.salaId);
                const destino = socket.data.chatDestinos[String(datos.salaId)]?.[datos.participanteId];
                if (!contexto || !destino) {
                    throw new ClientError("El participante ya no está disponible en esta sala. Actualiza la lista.", 403, "CHAT_PRIVADO_DESTINO_NO_DISPONIBLE");
                }
                const resultado = await servicioChat.abrirChatPrivado({
                    actor: actorDe(socket),
                    salaId: datos.salaId,
                    dniAlumnoContexto: contexto.dniAlumnoContexto,
                    destino
                });
                if (resultado.error || !resultado.data) {
                    throw new ClientError(resultado.message, 403, resultado.code);
                }
                void emitirConteos(io, actorDe(socket));
                if (typeof ack === "function") ack({ error: false, data: resultado.data });
            })().catch((error: unknown) => responderError(ack, error));
        });

        socket.on("chat:privado:historial", (entrada: unknown, ack?: unknown) => {
            void (async () => {
                const datos = ChatSocketPrivadoEstadoSchema.parse(entrada);
                const contexto = contextoDe(socket, datos.salaId);
                if (!contexto) throw new ClientError("Primero debes ingresar a la sala.", 403, "CHAT_NO_UNIDO");
                const resultado = await servicioChat.historialChatPrivado(
                    actorDe(socket),
                    contexto.dniAlumnoContexto,
                    datos
                );
                if (resultado.error || !resultado.data) {
                    throw new ClientError(resultado.message, 403, resultado.code);
                }
                void emitirConteos(io, actorDe(socket));
                if (typeof ack === "function") ack({ error: false, data: resultado.data });
            })().catch((error: unknown) => responderError(ack, error));
        });

        socket.on("chat:privado:leer", (entrada: unknown, ack?: unknown) => {
            void (async () => {
                const datos = ChatSocketPrivadoLeerSchema.parse(entrada);
                const contexto = contextoDe(socket, datos.salaId);
                if (!contexto) throw new ClientError("Primero debes ingresar a la sala.", 403, "CHAT_NO_UNIDO");
                const resultado = await servicioChat.marcarChatPrivadoLeido(
                    actorDe(socket),
                    contexto.dniAlumnoContexto,
                    datos
                );
                if (resultado.error || !resultado.data) {
                    throw new ClientError(resultado.message, 403, resultado.code);
                }
                void emitirConteos(io, actorDe(socket));
                if (typeof ack === "function") ack({ error: false, data: resultado.data });
            })().catch((error: unknown) => responderError(ack, error));
        });

        socket.on("chat:privado:enviar", (entrada: unknown, ack?: unknown) => {
            void (async () => {
                const datos = ChatSocketPrivadoMensajeSchema.parse(entrada);
                const contexto = contextoDe(socket, datos.salaId);
                if (!contexto) throw new ClientError("Primero debes ingresar a la sala.", 403, "CHAT_NO_UNIDO");
                validarCupoEnvio(socket);
                const resultado = await servicioChat.enviarMensajePrivado(
                    actorDe(socket),
                    contexto.dniAlumnoContexto,
                    datos
                );
                if (resultado.error || !resultado.data) {
                    throw new ClientError(resultado.message, 403, resultado.code);
                }
                const { mensaje, ...conversacion } = resultado.data;
                const destinatario = conversacion.participantes.find(({ actor: actorParticipante, dniAlumnoContexto }) =>
                    actorParticipante.id !== actorDe(socket).id
                    || (dniAlumnoContexto ?? 0) !== (contexto.dniAlumnoContexto ?? 0)
                );
                if (destinatario) await emitirConteos(io, destinatario.actor);
                const receptores = await buscarSocketsPrivados(io, datos.salaId, conversacion.participantes);
                const identidadEmisor: DestinoPrivado = {
                    actor: actorDe(socket),
                    dniAlumnoContexto: contexto.dniAlumnoContexto
                };
                for (const { socket: receptor, contexto: contextoReceptor } of receptores) {
                    receptor.emit("chat:privado:mensaje", {
                        ...mensaje,
                        es_propio: identidadCoincide(receptor, contextoReceptor, identidadEmisor)
                    });
                }
                if (typeof ack === "function") ack({ error: false, data: mensaje });
            })().catch((error: unknown) => responderError(ack, error));
        });

        const actualizarBloqueoPrivado = (accion: "bloquear" | "desbloquear") => (
            entrada: unknown,
            ack?: unknown
        ): void => {
            void (async () => {
                const datos = ChatSocketPrivadoEstadoSchema.parse(entrada);
                const contexto = contextoDe(socket, datos.salaId);
                if (!contexto) throw new ClientError("Primero debes ingresar a la sala.", 403, "CHAT_NO_UNIDO");
                const servicio = accion === "bloquear"
                    ? servicioChat.bloquearChatPrivado
                    : servicioChat.desbloquearChatPrivado;
                const resultado = await servicio(actorDe(socket), contexto.dniAlumnoContexto, datos);
                if (resultado.error || !resultado.data) {
                    throw new ClientError(resultado.message, 403, resultado.code);
                }
                const { bloqueadoPorMi, bloqueadoPorOtro, ...conversacion } = resultado.data;
                const receptores = await buscarSocketsPrivados(io, datos.salaId, conversacion.participantes);
                const identidadEmisor: DestinoPrivado = {
                    actor: actorDe(socket),
                    dniAlumnoContexto: contexto.dniAlumnoContexto
                };
                for (const { socket: receptor, contexto: contextoReceptor } of receptores) {
                    const propio = identidadCoincide(receptor, contextoReceptor, identidadEmisor);
                    receptor.emit("chat:privado:bloqueo", {
                        id_chat_privado: conversacion.id_chat_privado,
                        bloqueadoPorMi: propio ? bloqueadoPorMi : bloqueadoPorOtro,
                        bloqueadoPorOtro: propio ? bloqueadoPorOtro : bloqueadoPorMi
                    });
                }
                if (typeof ack === "function") {
                    ack({ error: false, data: { bloqueadoPorMi, bloqueadoPorOtro } });
                }
            })().catch((error: unknown) => responderError(ack, error));
        };

        socket.on("chat:privado:bloquear", actualizarBloqueoPrivado("bloquear"));
        socket.on("chat:privado:desbloquear", actualizarBloqueoPrivado("desbloquear"));
    });

    return io;
};