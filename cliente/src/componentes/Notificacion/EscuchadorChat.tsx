import { useContext, useEffect } from "react";
import { conectarChat, type ChatConteoIncremento, type ChatConteosNoLeidos } from "../../servicio/chat.fetch";
import { RutasProtegidasContext } from "../../contexto/protectRutas";
import { useChatNoLeidos } from "../../contexto/chatPrivadoNoLeidos.context";

export const EscuchadorChat = () => {
  const { autenticado } = useContext(RutasProtegidasContext);
  const { actualizarConteos, incrementarConteo, limpiarConteos } = useChatNoLeidos();

  useEffect(() => {
    if (!autenticado) {
      limpiarConteos();
      return;
    }

    const socket = conectarChat();
    const actualizar = (conteos: ChatConteosNoLeidos) => actualizarConteos(conteos);
    const incrementar = (conteo: ChatConteoIncremento) => incrementarConteo(conteo);

    socket.on("chat:conteos", actualizar);
    socket.on("chat:conteos:incrementar", incrementar);
    socket.connect();

    return () => {
      socket.off("chat:conteos", actualizar);
      socket.off("chat:conteos:incrementar", incrementar);
      socket.disconnect();
    };
  }, [autenticado, actualizarConteos, incrementarConteo, limpiarConteos]);

  return null;
};