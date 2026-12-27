import type {
  ChatMensaje,
  ChatParticipanteEnLinea,
  ChatCategoria,
  ChatSala,
  ChatSilencio,
} from "../servicio/chat.fetch";
import type {
  AlumnoVinculado,
  EscuelaAlumnoRow,
} from "../servicio/principal.alumnos.fetch";

export interface ChatPrivadoActivo {
  id_chat_privado: number;
  mensajes: import("../servicio/chat.fetch").ChatMensajePrivado[];
  bloqueadoPorMi: boolean;
  bloqueadoPorOtro: boolean;
  participante: ChatParticipanteEnLinea;
}

export interface HistorialChatFallido {
  salaId: number;
  dniContexto: number | undefined;
  antes?: number;
}

export interface ChatAlumnoEstado {
  alumnosVinculados: AlumnoVinculado[];
  escuelas: EscuelaAlumnoRow[];
  cargandoVinculos: boolean;
  errorVinculos: string | null;
  salas: ChatSala[];
  categorias: ChatCategoria[];
  cargandoSalas: boolean;
  salaActiva: ChatSala | null;
  mensajes: ChatMensaje[];
  cargandoHistorial: boolean;
  cargandoAnteriores: boolean;
  siguienteAntes: number | null;
  hiloActivo: ChatMensaje | null;
  mensajesHilo: Omit<ChatMensaje, "id_chat_sala">[];
  cargandoHilo: boolean;
  borradorHilo: string;
  errorHilo: string | null;
  fijados: Omit<ChatMensaje, "id_chat_sala">[];
  cargandoFijados: boolean;
  silencios: ChatSilencio[];
  dniSilencio: string;
  cargandoSilencios: boolean;
  errorModeracion: string | null;
  historialFallido: HistorialChatFallido | null;
  participantesEnLinea: ChatParticipanteEnLinea[];
  mostrarParticipantes: boolean;
  participantePrivado: ChatParticipanteEnLinea | null;
  chatPrivado: ChatPrivadoActivo | null;
  cargandoPrivado: boolean;
  enviandoPrivado: boolean;
  borradorPrivado: string;
  errorPrivado: string | null;
  conectado: boolean;
  enviando: boolean;
  borrador: string;
  error: string | null;
  errorSocket: string | null;
}

export type ChatAlumnoAccion = {
  [K in keyof ChatAlumnoEstado]: {
    type: "ESTABLECER_CAMPO";
    campo: K;
    valor: ChatAlumnoEstado[K] | ((anterior: ChatAlumnoEstado[K]) => ChatAlumnoEstado[K]);
  };
}[keyof ChatAlumnoEstado]
  | { type: "REINICIAR_SALA" }
  | { type: "ABRIR_PRIVADO"; participante: ChatParticipanteEnLinea }
  | { type: "VOLVER_A_GRUPO" };

export const crearEstadoChatAlumno = (mostrarParticipantes: boolean): ChatAlumnoEstado => ({
  alumnosVinculados: [],
  escuelas: [],
  cargandoVinculos: true,
  errorVinculos: null,
  salas: [],
  categorias: [],
  cargandoSalas: false,
  salaActiva: null,
  mensajes: [],
  cargandoHistorial: false,
  cargandoAnteriores: false,
  siguienteAntes: null,
  hiloActivo: null,
  mensajesHilo: [],
  cargandoHilo: false,
  borradorHilo: "",
  errorHilo: null,
  fijados: [],
  cargandoFijados: false,
  silencios: [],
  dniSilencio: "",
  cargandoSilencios: false,
  errorModeracion: null,
  historialFallido: null,
  participantesEnLinea: [],
  mostrarParticipantes,
  participantePrivado: null,
  chatPrivado: null,
  cargandoPrivado: false,
  enviandoPrivado: false,
  borradorPrivado: "",
  errorPrivado: null,
  conectado: false,
  enviando: false,
  borrador: "",
  error: null,
  errorSocket: null,
});

/** Actualiza en conjunto el estado temporal que pertenece a una sala. */
export const chatAlumnoReducer = (
  estado: ChatAlumnoEstado,
  accion: ChatAlumnoAccion,
): ChatAlumnoEstado => {
  if (accion.type === "ESTABLECER_CAMPO") {
    const valor = accion.valor;
    const nuevoValor = typeof valor === "function"
      ? (valor as (anterior: unknown) => unknown)(estado[accion.campo])
      : valor;
    return { ...estado, [accion.campo]: nuevoValor } as ChatAlumnoEstado;
  }

  if (accion.type === "REINICIAR_SALA") {
    return {
      ...estado,
      cargandoHistorial: true,
      cargandoAnteriores: false,
      historialFallido: null,
      mensajes: [],
      hiloActivo: null,
      mensajesHilo: [],
      cargandoHilo: false,
      borradorHilo: "",
      errorHilo: null,
      fijados: [],
      cargandoFijados: false,
      silencios: [],
      dniSilencio: "",
      cargandoSilencios: false,
      errorModeracion: null,
      siguienteAntes: null,
      participantesEnLinea: [],
      mostrarParticipantes: true,
      participantePrivado: null,
      chatPrivado: null,
      cargandoPrivado: false,
      enviandoPrivado: false,
      borradorPrivado: "",
      errorPrivado: null,
      borrador: "",
      error: null,
    };
  }

  if (accion.type === "ABRIR_PRIVADO") {
    return {
      ...estado,
      participantePrivado: accion.participante,
      hiloActivo: null,
      mensajesHilo: [],
      errorHilo: null,
      chatPrivado: null,
      cargandoPrivado: true,
      errorPrivado: null,
      borradorPrivado: "",
      mostrarParticipantes: false,
    };
  }

  return {
    ...estado,
    participantePrivado: null,
    chatPrivado: null,
    cargandoPrivado: false,
    enviandoPrivado: false,
    borradorPrivado: "",
    errorPrivado: null,
    mostrarParticipantes: true,
  };
};