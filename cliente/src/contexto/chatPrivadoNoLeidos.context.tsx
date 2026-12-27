import { createContext, useContext } from "react";
import type { ChatConteoIncremento, ChatConteosNoLeidos } from "../servicio/chat.fetch";

export interface ChatNoLeidosContextValue {
  conteos: ChatConteosNoLeidos;
  actualizarConteos: (conteos: ChatConteosNoLeidos) => void;
  incrementarConteo: (incremento: ChatConteoIncremento) => void;
  marcarLecturaGrupal: (salaId: number, hastaMensajeId: number) => void;
  limpiarConteos: () => void;
}

const CONTEOS_VACIOS: ChatConteosNoLeidos = { totalNoLeidos: 0, salas: [] };

export const ChatPrivadoNoLeidosContext = createContext<ChatNoLeidosContextValue>({
  conteos: CONTEOS_VACIOS,
  actualizarConteos: () => {},
  incrementarConteo: () => {},
  marcarLecturaGrupal: () => {},
  limpiarConteos: () => {},
});

export const useChatNoLeidos = () => useContext(ChatPrivadoNoLeidosContext);