import { useCallback, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { ChatConteoIncremento, ChatConteosNoLeidos } from "../servicio/chat.fetch";
import { ChatPrivadoNoLeidosContext } from "./chatPrivadoNoLeidos.context";

const CONTEOS_VACIOS: ChatConteosNoLeidos = { totalNoLeidos: 0, salas: [] };

export const ChatPrivadoNoLeidosProvider = ({ children }: { children: ReactNode }) => {
  const [conteos, setConteos] = useState<ChatConteosNoLeidos>(CONTEOS_VACIOS);
  const cursoresGrupalesLeidosRef = useRef(new Map<number, number>());

  const actualizarConteos = useCallback((nuevosConteos: ChatConteosNoLeidos) => {
    const salas = (Array.isArray(nuevosConteos.salas) ? nuevosConteos.salas : [])
      .filter((sala) => Number.isSafeInteger(sala.salaId) && sala.salaId > 0)
      .map((sala) => {
        const participantes = (Array.isArray(sala.participantes) ? sala.participantes : [])
          .filter((participante) => /^[a-f0-9]{64}$/i.test(participante.identidadId))
          .map((participante) => ({
            identidadId: participante.identidadId,
            mensajesGrupalesNoLeidos: Number.isSafeInteger(participante.mensajesGrupalesNoLeidos)
              ? Math.max(0, participante.mensajesGrupalesNoLeidos)
              : 0,
            mensajesPrivadosNoLeidos: Number.isSafeInteger(participante.mensajesPrivadosNoLeidos)
              ? Math.max(0, participante.mensajesPrivadosNoLeidos)
              : 0,
          }))
          .filter((participante) => participante.mensajesGrupalesNoLeidos + participante.mensajesPrivadosNoLeidos > 0);
        const mensajesNoLeidos = participantes.reduce(
          (total, participante) => total + participante.mensajesGrupalesNoLeidos + participante.mensajesPrivadosNoLeidos,
          0,
        );
        return { salaId: sala.salaId, salaNombre: sala.salaNombre, mensajesNoLeidos, participantes };
      })
      .filter((sala) => sala.mensajesNoLeidos > 0);

    setConteos({
      totalNoLeidos: salas.reduce((total, sala) => total + sala.mensajesNoLeidos, 0),
      salas,
    });
  }, []);

  const incrementarConteo = useCallback((incremento: ChatConteoIncremento) => {
    if (!Number.isSafeInteger(incremento.salaId) || incremento.salaId <= 0
      || !/^[a-f0-9]{64}$/i.test(incremento.identidadId)
      || !Number.isSafeInteger(incremento.idMensaje)
      || incremento.tipo !== "grupal"
      || incremento.idMensaje <= (cursoresGrupalesLeidosRef.current.get(incremento.salaId) ?? -1)) return;

    setConteos((actuales) => {
      const incrementarSala = (sala: ChatConteosNoLeidos["salas"][number]) => {
        const indice = sala.participantes.findIndex((participante) => participante.identidadId === incremento.identidadId);
        const participantes = sala.participantes.slice();
        if (indice >= 0) {
          participantes[indice] = {
            ...participantes[indice],
            mensajesGrupalesNoLeidos: participantes[indice].mensajesGrupalesNoLeidos + 1,
          };
        } else {
          participantes.push({
            identidadId: incremento.identidadId,
            mensajesGrupalesNoLeidos: 1,
            mensajesPrivadosNoLeidos: 0,
          });
        }
        return { ...sala, mensajesNoLeidos: sala.mensajesNoLeidos + 1, participantes };
      };
      const existeSala = actuales.salas.some((sala) => sala.salaId === incremento.salaId);
      const salas = existeSala
        ? actuales.salas.map((sala) => sala.salaId === incremento.salaId ? incrementarSala(sala) : sala)
        : [...actuales.salas, incrementarSala({
          salaId: incremento.salaId,
          salaNombre: incremento.salaNombre,
          mensajesNoLeidos: 0,
          participantes: [],
        })];
      return { totalNoLeidos: actuales.totalNoLeidos + 1, salas };
    });
  }, []);

  const marcarLecturaGrupal = useCallback((salaId: number, hastaMensajeId: number) => {
    if (!Number.isSafeInteger(salaId) || salaId <= 0 || !Number.isSafeInteger(hastaMensajeId) || hastaMensajeId < 0) return;
    const cursorActual = cursoresGrupalesLeidosRef.current.get(salaId) ?? -1;
    if (hastaMensajeId > cursorActual) cursoresGrupalesLeidosRef.current.set(salaId, hastaMensajeId);
  }, []);

  const limpiarConteos = useCallback(() => {
    setConteos(CONTEOS_VACIOS);
    cursoresGrupalesLeidosRef.current.clear();
  }, []);

  return (
    <ChatPrivadoNoLeidosContext.Provider value={{ conteos, actualizarConteos, incrementarConteo, marcarLecturaGrupal, limpiarConteos }}>
      {children}
    </ChatPrivadoNoLeidosContext.Provider>
  );
};