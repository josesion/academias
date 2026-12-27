import { io, type Socket } from "socket.io-client";
import { apiFetch, type ApiResponse } from "../utils/apiFetch";
import { PAGINA } from "./variables.globales";

export interface ChatSala {
  id_chat_sala: number;
  id_escuela: number;
  nombre: string;
  descripcion: string | null;
  estado: "activos" | "inactivos";
  fecha_creacion: string;
}

export interface ChatMensaje {
  id_chat_mensaje: number;
  id_chat_sala: number;
  contenido: string;
  fecha_creacion: string;
  emisor_nombre: string;
  emisor_apellido: string;
  emisor_rol: string;
  emisor_razon_social: string | null;
  representado_nombre: string | null;
  representado_apellido: string | null;
  es_propio: boolean;
}

export interface ChatParticipanteEnLinea {
  participanteId: string;
  identidadId: string;
  es_propio: boolean;
  rol: string;
  nombre: string;
  apellido: string;
  representado_nombre: string | null;
  representado_apellido: string | null;
}

export interface ChatMensajePrivado {
  id_chat_mensaje_privado: number;
  id_chat_privado: number;
  contenido: string;
  fecha_creacion: string;
  emisor_nombre: string;
  emisor_apellido: string;
  emisor_rol: string;
  emisor_razon_social: string | null;
  representado_nombre: string | null;
  representado_apellido: string | null;
  es_propio: boolean;
}

export interface ChatPrivadoAbierto {
  id_chat_privado: number;
  mensajes: ChatMensajePrivado[];
  bloqueadoPorMi: boolean;
  bloqueadoPorOtro: boolean;
}

export interface ChatPrivadoBloqueo {
  id_chat_privado: number;
  bloqueadoPorMi: boolean;
  bloqueadoPorOtro: boolean;
}

export interface ChatConteoParticipante {
  identidadId: string;
  mensajesGrupalesNoLeidos: number;
  mensajesPrivadosNoLeidos: number;
}

export interface ChatConteosNoLeidos {
  totalNoLeidos: number;
  salas: Array<{
    salaId: number;
    salaNombre: string;
    mensajesNoLeidos: number;
    participantes: ChatConteoParticipante[];
  }>;
}

export interface ChatConteoIncremento {
  salaId: number;
  idMensaje: number;
  salaNombre: string;
  identidadId: string;
  tipo: "grupal";
}

export interface ChatPresenciaSala {
  salaId: number;
  participantes: ChatParticipanteEnLinea[];
}

export interface ChatHistorial {
  mensajes: Omit<ChatMensaje, "id_chat_sala">[];
  siguienteAntes: number | null;
}

export interface ChatSalaInput {
  nombre: string;
  descripcion: string | null;
}

export interface ChatSalaContexto {
  salaId: number;
  dniAlumnoContexto?: number;
}

export interface ChatMensajeInput extends ChatSalaContexto {
  contenido: string;
}

export interface ChatAck<T = unknown> {
  error: boolean;
  message?: string;
  salaId?: number;
  data?: T;
}

interface EventosServidor {
  "chat:mensaje": (mensaje: ChatMensaje) => void;
  "chat:presencia": (presencia: ChatPresenciaSala) => void;
  "chat:privado:mensaje": (mensaje: ChatMensajePrivado) => void;
  "chat:privado:bloqueo": (estado: ChatPrivadoBloqueo) => void;
  "chat:conteos": (conteos: ChatConteosNoLeidos) => void;
  "chat:conteos:incrementar": (incremento: ChatConteoIncremento) => void;
}

interface EventosCliente {
  "chat:unirse": (contexto: ChatSalaContexto, ack?: (respuesta: ChatAck) => void) => void;
  "chat:salir": (contexto: Pick<ChatSalaContexto, "salaId">, ack?: (respuesta: ChatAck) => void) => void;
  "chat:enviar": (mensaje: ChatMensajeInput, ack?: (respuesta: ChatAck<ChatMensaje>) => void) => void;
  "chat:grupo:leer": (entrada: { salaId: number; hastaMensajeId: number }, ack?: (respuesta: ChatAck<{ salaId: number; ultimoMensajeLeido: number }>) => void) => void;
  "chat:privado:abrir": (entrada: { salaId: number; participanteId: string }, ack?: (respuesta: ChatAck<ChatPrivadoAbierto>) => void) => void;
  "chat:privado:historial": (entrada: { salaId: number; idChatPrivado: number }, ack?: (respuesta: ChatAck<ChatPrivadoAbierto>) => void) => void;
  "chat:privado:leer": (entrada: { salaId: number; idChatPrivado: number; hastaMensajeId: number }, ack?: (respuesta: ChatAck<{ ultimoMensajeLeido: number }>) => void) => void;
  "chat:privado:enviar": (entrada: { salaId: number; idChatPrivado: number; contenido: string }, ack?: (respuesta: ChatAck<ChatMensajePrivado>) => void) => void;
  "chat:privado:bloquear": (entrada: { salaId: number; idChatPrivado: number }, ack?: (respuesta: ChatAck<Omit<ChatPrivadoBloqueo, "id_chat_privado">>) => void) => void;
  "chat:privado:desbloquear": (entrada: { salaId: number; idChatPrivado: number }, ack?: (respuesta: ChatAck<Omit<ChatPrivadoBloqueo, "id_chat_privado">>) => void) => void;
}

export type ChatSocket = Socket<EventosServidor, EventosCliente>;

export const listarSalasGestion = (): Promise<ApiResponse<ChatSala[]>> =>
  apiFetch(`${PAGINA}api/chat/salas/gestion`);

export const crearSalaChat = (datos: ChatSalaInput): Promise<ApiResponse<{ id_chat_sala: number }>> =>
  apiFetch(`${PAGINA}api/chat/salas`, { method: "POST", body: datos });

export const modificarSalaChat = (
  salaId: number,
  datos: ChatSalaInput,
): Promise<ApiResponse<{ id_chat_sala: number }>> =>
  apiFetch(`${PAGINA}api/chat/salas/${salaId}`, { method: "PUT", body: datos });

export const cerrarSalaChat = (salaId: number): Promise<ApiResponse<{ id_chat_sala: number }>> =>
  apiFetch(`${PAGINA}api/chat/salas/${salaId}/cerrar`, { method: "PUT" });

export const listarSalasAlumno = (
  dniAlumnoContexto?: number,
): Promise<ApiResponse<ChatSala[]>> => {
  const parametros = new URLSearchParams();
  if (dniAlumnoContexto) parametros.set("dniAlumnoContexto", String(dniAlumnoContexto));
  const consulta = parametros.size > 0 ? `?${parametros.toString()}` : "";
  return apiFetch(`${PAGINA}api/chat/salas${consulta}`);
};

export const obtenerHistorialChat = (
  salaId: number,
  opciones: { dniAlumnoContexto?: number; antes?: number; limite?: number },
): Promise<ApiResponse<ChatHistorial>> => {
  const parametros = new URLSearchParams({ limite: String(opciones.limite ?? 50) });
  if (opciones.dniAlumnoContexto) {
    parametros.set("dniAlumnoContexto", String(opciones.dniAlumnoContexto));
  }
  if (opciones.antes) parametros.set("antes", String(opciones.antes));
  return apiFetch(`${PAGINA}api/chat/salas/${salaId}/mensajes?${parametros.toString()}`);
};

export const conectarChat = (): ChatSocket =>
  io(PAGINA, { autoConnect: false, withCredentials: true }) as ChatSocket;