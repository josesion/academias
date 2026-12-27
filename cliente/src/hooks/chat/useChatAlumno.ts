import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, type Dispatch, type RefObject, type SetStateAction } from "react";
import { useSearchParams } from "react-router-dom";
import {
  conectarChat,
  enviarMensajeChat,
  listarSalasAlumno,
  obtenerHistorialChat,
  type ChatMensaje,
  type ChatMensajePrivado,
  type ChatParticipanteEnLinea,
  type ChatPrivadoBloqueo,
  type ChatPresenciaSala,
  type ChatSala,
  type ChatSocket,
} from "../../servicio/chat.fetch";
import { misAlumnos } from "../../servicio/principal.alumnos.fetch";
import { useChatNoLeidos } from "../../contexto/chatPrivadoNoLeidos.context";
import type { MensajeChatVista } from "../../componentes/generales/Chat/ListaMensajesChat";
import {
  chatAlumnoReducer,
  crearEstadoChatAlumno,
  type ChatAlumnoAccion,
  type ChatAlumnoEstado,
  type ChatPrivadoActivo,
  type HistorialChatFallido,
} from "../../reducers/chatAlumno.reducer";

export interface ChatAlumnoProps {
  salaTitular?: ChatSala;
  salasTitular?: ChatSala[];
  onVolverGestion?: () => void;
  onSeleccionarSalaTitular?: (sala: ChatSala) => void;
}

const unirMensajes = (actuales: ChatMensaje[], nuevos: ChatMensaje[]): ChatMensaje[] => {
  const porId = new Map<number, ChatMensaje>();
  [...actuales, ...nuevos].forEach((mensaje) => porId.set(mensaje.id_chat_mensaje, mensaje));
  return [...porId.values()].sort((a, b) => a.id_chat_mensaje - b.id_chat_mensaje);
};

const unirMensajesPrivados = (actuales: ChatMensajePrivado[], nuevos: ChatMensajePrivado[]): ChatMensajePrivado[] => {
  const porId = new Map<number, ChatMensajePrivado>();
  [...actuales, ...nuevos].forEach((mensaje) => porId.set(mensaje.id_chat_mensaje_privado, mensaje));
  return [...porId.values()].sort((a, b) => a.id_chat_mensaje_privado - b.id_chat_mensaje_privado);
};

const nombreVisibleEmisor = (
  mensaje: Pick<ChatMensaje | ChatMensajePrivado, "emisor_nombre" | "emisor_apellido" | "emisor_rol" | "emisor_razon_social">,
): string => {
  const apellido = mensaje.emisor_apellido.trim();
  const razonSocial = mensaje.emisor_razon_social?.trim();
  if (mensaje.emisor_rol === "usuario" && razonSocial) return `${razonSocial} ${apellido}`.trim();
  return `${mensaje.emisor_nombre} ${apellido}`.trim();
};

const mensajeGrupalAVista = (mensaje: ChatMensaje): MensajeChatVista => ({
  id: mensaje.id_chat_mensaje,
  contenido: mensaje.contenido,
  fechaCreacion: mensaje.fecha_creacion,
  nombreEmisor: nombreVisibleEmisor(mensaje),
  esPropio: mensaje.es_propio,
  esAdministracion: mensaje.emisor_rol === "usuario",
  representadoNombre: mensaje.representado_nombre,
  representadoApellido: mensaje.representado_apellido,
});

const mensajePrivadoAVista = (mensaje: ChatMensajePrivado): MensajeChatVista => ({
  id: mensaje.id_chat_mensaje_privado,
  contenido: mensaje.contenido,
  fechaCreacion: mensaje.fecha_creacion,
  nombreEmisor: nombreVisibleEmisor(mensaje),
  esPropio: mensaje.es_propio,
  esAdministracion: mensaje.emisor_rol === "usuario",
  representadoNombre: mensaje.representado_nombre,
  representadoApellido: mensaje.representado_apellido,
});

const useAltoVisibleChat = (contenedorRef: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    const contenedor = contenedorRef.current;
    if (!contenedor) return;
    let frame = 0;
    const actualizar = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const nodo = contenedorRef.current;
        if (!nodo) return;
        const altoVisible = window.visualViewport?.height ?? window.innerHeight;
        const top = nodo.getBoundingClientRect().top;
        nodo.style.setProperty("--chat-alto-visible", `${Math.max(280, Math.round(altoVisible - top))}px`);
      });
    };
    actualizar();
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", actualizar);
    viewport?.addEventListener("scroll", actualizar);
    window.addEventListener("resize", actualizar);
    window.addEventListener("orientationchange", actualizar);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      viewport?.removeEventListener("resize", actualizar);
      viewport?.removeEventListener("scroll", actualizar);
      window.removeEventListener("resize", actualizar);
      window.removeEventListener("orientationchange", actualizar);
    };
  }, [contenedorRef]);
};

const crearSetters = (dispatch: Dispatch<ChatAlumnoAccion>) => {
  const establecer = <K extends keyof ChatAlumnoEstado>(campo: K) =>
    (valor: SetStateAction<ChatAlumnoEstado[K]>) => {
      dispatch({ type: "ESTABLECER_CAMPO", campo, valor } as ChatAlumnoAccion);
    };
  return {
    setAlumnosVinculados: establecer("alumnosVinculados"),
    setCargandoVinculos: establecer("cargandoVinculos"),
    setErrorVinculos: establecer("errorVinculos"),
    setSalas: establecer("salas"),
    setCargandoSalas: establecer("cargandoSalas"),
    setSalaActiva: establecer("salaActiva"),
    setMensajes: establecer("mensajes"),
    setCargandoHistorial: establecer("cargandoHistorial"),
    setCargandoAnteriores: establecer("cargandoAnteriores"),
    setSiguienteAntes: establecer("siguienteAntes"),
    setHistorialFallido: establecer("historialFallido"),
    setParticipantesEnLinea: establecer("participantesEnLinea"),
    setMostrarParticipantes: establecer("mostrarParticipantes"),
    setParticipantePrivado: establecer("participantePrivado"),
    setChatPrivado: establecer("chatPrivado"),
    setCargandoPrivado: establecer("cargandoPrivado"),
    setEnviandoPrivado: establecer("enviandoPrivado"),
    setBorradorPrivado: establecer("borradorPrivado"),
    setErrorPrivado: establecer("errorPrivado"),
    setConectado: establecer("conectado"),
    setEnviando: establecer("enviando"),
    setBorrador: establecer("borrador"),
    setError: establecer("error"),
    setErrorSocket: establecer("errorSocket"),
  };
};

/** Coordina carga, historial y eventos de chat, dejando la página a cargo del JSX. */
export const useChatAlumno = ({
  salaTitular,
  salasTitular,
  onVolverGestion,
  onSeleccionarSalaTitular,
}: ChatAlumnoProps) => {
  const esTitular = Boolean(salaTitular);
  const { conteos, marcarLecturaGrupal: registrarLecturaGrupal } = useChatNoLeidos();
  const [searchParams, setSearchParams] = useSearchParams();
  const dniSolicitado = searchParams.get("dni_alumno") ?? "";
  const [estado, dispatch] = useReducer(chatAlumnoReducer, esTitular, crearEstadoChatAlumno);
  const setters = useMemo(() => crearSetters(dispatch), [dispatch]);
  const {
    alumnosVinculados,
    cargandoVinculos,
    errorVinculos,
    salas,
    cargandoSalas,
    salaActiva,
    mensajes,
    cargandoHistorial,
    cargandoAnteriores,
    siguienteAntes,
    historialFallido,
    participantesEnLinea,
    mostrarParticipantes,
    participantePrivado,
    chatPrivado,
    cargandoPrivado,
    enviandoPrivado,
    borradorPrivado,
    errorPrivado,
    conectado,
    enviando,
    borrador,
    error,
    errorSocket,
  } = estado;
  const {
    setAlumnosVinculados,
    setCargandoVinculos,
    setErrorVinculos,
    setSalas,
    setCargandoSalas,
    setSalaActiva,
    setMensajes,
    setCargandoHistorial,
    setCargandoAnteriores,
    setSiguienteAntes,
    setHistorialFallido,
    setParticipantesEnLinea,
    setMostrarParticipantes,
    setParticipantePrivado,
    setChatPrivado,
    setCargandoPrivado,
    setEnviandoPrivado,
    setBorradorPrivado,
    setErrorPrivado,
    setConectado,
    setEnviando,
    setBorrador,
    setError,
    setErrorSocket,
  } = setters;

  const socketRef = useRef<ChatSocket | null>(null);
  const salaActivaRef = useRef<ChatSala | null>(null);
  const contextoDniRef = useRef<number | undefined>(undefined);
  const solicitudIngresoRef = useRef(0);
  const solicitudHistorialRef = useRef(0);
  const solicitudPrivadaRef = useRef(0);
  const listaMensajesRef = useRef<HTMLDivElement>(null);
  const listaMensajesPrivadosRef = useRef<HTMLDivElement>(null);
  const chatPageRef = useRef<HTMLElement>(null);
  const botonParticipantesRef = useRef<HTMLButtonElement>(null);
  const chatPrivadoRef = useRef<ChatPrivadoActivo | null>(null);
  const participantePrivadoRef = useRef<ChatParticipanteEnLinea | null>(null);
  const cursoresGrupalesMarcadosRef = useRef(new Map<number, number>());
  const alturaAntesRef = useRef(0);
  const anteponiendoRef = useRef(false);
  const bajarAlFinalRef = useRef(true);

  const marcarGrupalLeido = useCallback((salaId: number, hastaMensajeId: number) => {
    const socket = socketRef.current;
    if (!socket?.connected || !Number.isSafeInteger(hastaMensajeId) || hastaMensajeId < 0) return;
    const cursorAnterior = cursoresGrupalesMarcadosRef.current.get(salaId) ?? -1;
    if (hastaMensajeId <= cursorAnterior) return;
    cursoresGrupalesMarcadosRef.current.set(salaId, hastaMensajeId);
    socket.emit("chat:grupo:leer", { salaId, hastaMensajeId }, (respuesta) => {
      if (respuesta.error && cursoresGrupalesMarcadosRef.current.get(salaId) === hastaMensajeId) {
        cursoresGrupalesMarcadosRef.current.set(salaId, cursorAnterior);
      } else if (!respuesta.error && respuesta.data) {
        registrarLecturaGrupal(salaId, respuesta.data.ultimoMensajeLeido);
      }
    });
  }, [registrarLecturaGrupal]);

  const dniAlumnoContexto = useMemo(() => {
    const alumno = alumnosVinculados.find((item) => String(item.dni_alumno) === dniSolicitado);
    return alumno ? Number(alumno.dni_alumno) : undefined;
  }, [alumnosVinculados, dniSolicitado]);
  const contextoPendiente = !cargandoVinculos
    && !errorVinculos
    && alumnosVinculados.length > 0
    && dniAlumnoContexto === undefined;
  const salasDelPanel = esTitular ? salasTitular ?? (salaTitular ? [salaTitular] : []) : salas;

  salaActivaRef.current = salaActiva;
  contextoDniRef.current = dniAlumnoContexto;
  chatPrivadoRef.current = chatPrivado;
  participantePrivadoRef.current = participantePrivado;

  const mensajesVista = useMemo(() => mensajes.map(mensajeGrupalAVista), [mensajes]);
  const mensajesPrivadosVista = useMemo(
    () => (chatPrivado?.mensajes ?? []).map(mensajePrivadoAVista),
    [chatPrivado?.mensajes],
  );
  useAltoVisibleChat(chatPageRef);

  useEffect(() => {
    if (esTitular) {
      setAlumnosVinculados([]);
      setCargandoVinculos(false);
      return;
    }
    const controlador = new AbortController();
    const cargarVinculos = async () => {
      setCargandoVinculos(true);
      try {
        const respuesta = await misAlumnos({}, controlador.signal);
        if (controlador.signal.aborted) return;
        if (respuesta.error && respuesta.code !== "CUENTA_SIN_ALUMNOS") {
          setErrorVinculos(respuesta.message);
          return;
        }
        setAlumnosVinculados(respuesta.error ? [] : respuesta.data ?? []);
      } catch (errorDesconocido) {
        if (!controlador.signal.aborted) {
          setErrorVinculos(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudo validar el alumno representado.");
        }
      } finally {
        if (!controlador.signal.aborted) setCargandoVinculos(false);
      }
    };
    void cargarVinculos();
    return () => controlador.abort();
  }, [esTitular, setAlumnosVinculados, setCargandoVinculos, setErrorVinculos]);

  useEffect(() => {
    if (esTitular || cargandoVinculos || errorVinculos || alumnosVinculados.length === 0) return;
    const seleccionValida = alumnosVinculados.some((alumno) => String(alumno.dni_alumno) === dniSolicitado);
    if (!seleccionValida) {
      const parametros = new URLSearchParams(searchParams);
      parametros.set("dni_alumno", String(alumnosVinculados[0].dni_alumno));
      setSearchParams(parametros, { replace: true });
    }
  }, [alumnosVinculados, cargandoVinculos, dniSolicitado, errorVinculos, esTitular, searchParams, setSearchParams]);

  const cargarSalas = useCallback(async (reiniciarConversacion = false) => {
    setCargandoSalas(true);
    setError(null);
    if (reiniciarConversacion) {
      setSalaActiva(null);
      setMensajes([]);
      setSiguienteAntes(null);
      setBorrador("");
    }
    if (salaTitular) {
      setSalas(salasTitular ?? [salaTitular]);
      setSalaActiva(salaTitular);
      setCargandoSalas(false);
      return;
    }
    try {
      const respuesta = await listarSalasAlumno(dniAlumnoContexto);
      if (respuesta.error) {
        setError(respuesta.message);
        setSalas([]);
        return;
      }
      setSalas(respuesta.data ?? []);
    } catch (errorDesconocido) {
      setError(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudieron cargar las salas.");
      setSalas([]);
    } finally {
      setCargandoSalas(false);
    }
  }, [dniAlumnoContexto, salaTitular, salasTitular, setBorrador, setCargandoSalas, setError, setMensajes, setSalaActiva, setSalas, setSiguienteAntes]);

  useEffect(() => {
    if (esTitular) {
      void cargarSalas(true);
      return;
    }
    if (!cargandoVinculos && !errorVinculos && !contextoPendiente) void cargarSalas(true);
  }, [cargarSalas, cargandoVinculos, contextoPendiente, errorVinculos, esTitular]);

  const cargarHistorial = useCallback(async (
    salaId: number,
    dniContexto: number | undefined,
    antes?: number,
  ): Promise<void> => {
    if (salaActivaRef.current?.id_chat_sala !== salaId || contextoDniRef.current !== dniContexto) return;
    const solicitud = ++solicitudHistorialRef.current;
    const esSolicitudActual = () => solicitudHistorialRef.current === solicitud
      && salaActivaRef.current?.id_chat_sala === salaId
      && contextoDniRef.current === dniContexto;
    if (antes === undefined) setCargandoHistorial(true);
    else setCargandoAnteriores(true);
    try {
      const respuesta = await obtenerHistorialChat(salaId, {
        dniAlumnoContexto: dniContexto,
        antes,
        limite: 50,
      });
      if (!esSolicitudActual()) return;
      if (respuesta.error) {
        setError(respuesta.message);
        setHistorialFallido({ salaId, dniContexto, antes });
        if (antes !== undefined) anteponiendoRef.current = false;
        return;
      }
      const recientesPrimero = respuesta.data?.mensajes ?? [];
      const cronologicos = recientesPrimero.slice().reverse().map((mensaje) => ({ ...mensaje, id_chat_sala: salaId }));
      setMensajes((actuales) => unirMensajes(actuales, cronologicos));
      setSiguienteAntes(respuesta.data?.siguienteAntes ?? null);
      setError(null);
      setHistorialFallido(null);
      if (antes === undefined && !participantePrivadoRef.current) {
        const hastaMensajeId = recientesPrimero.reduce((ultimo, mensaje) => Math.max(ultimo, mensaje.id_chat_mensaje), 0);
        marcarGrupalLeido(salaId, hastaMensajeId);
      }
    } catch (errorDesconocido) {
      if (!esSolicitudActual()) return;
      if (antes !== undefined) anteponiendoRef.current = false;
      setError(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudo cargar el historial.");
      setHistorialFallido({ salaId, dniContexto, antes });
    } finally {
      if (esSolicitudActual()) {
        if (antes === undefined) setCargandoHistorial(false);
        else setCargandoAnteriores(false);
      }
    }
  }, [marcarGrupalLeido, setCargandoAnteriores, setCargandoHistorial, setError, setHistorialFallido, setMensajes, setSiguienteAntes]);

  const ingresarSala = useCallback((socket: ChatSocket, sala: ChatSala, dniContexto: number | undefined) => {
    if (salaActivaRef.current?.id_chat_sala !== sala.id_chat_sala || contextoDniRef.current !== dniContexto) return;
    const solicitud = ++solicitudIngresoRef.current;
    socket.emit("chat:unirse", { salaId: sala.id_chat_sala, dniAlumnoContexto: dniContexto }, (respuesta) => {
      if (solicitudIngresoRef.current !== solicitud
        || salaActivaRef.current?.id_chat_sala !== sala.id_chat_sala
        || contextoDniRef.current !== dniContexto) return;
      if (respuesta.error) {
        setError(respuesta.message ?? "No tienes acceso a esta sala.");
        setSalaActiva(null);
        return;
      }
      setError(null);
      void cargarHistorial(sala.id_chat_sala, dniContexto);
      const privado = chatPrivadoRef.current;
      if (privado) {
        const solicitudPrivada = solicitudPrivadaRef.current;
        socket.emit("chat:privado:historial", {
          salaId: sala.id_chat_sala,
          idChatPrivado: privado.id_chat_privado,
        }, (respuestaPrivada) => {
          if (solicitudPrivadaRef.current !== solicitudPrivada
            || salaActivaRef.current?.id_chat_sala !== sala.id_chat_sala
            || chatPrivadoRef.current?.id_chat_privado !== privado.id_chat_privado) return;
          if (respuestaPrivada.error || !respuestaPrivada.data) {
            setErrorPrivado(respuestaPrivada.message ?? "No se pudo actualizar el chat privado.");
            return;
          }
          const actualizado = { ...privado, ...respuestaPrivada.data, participante: privado.participante };
          chatPrivadoRef.current = actualizado;
          setChatPrivado(actualizado);
        });
      }
    });
  }, [cargarHistorial, setChatPrivado, setError, setErrorPrivado, setSalaActiva]);

  useEffect(() => {
    const socket = conectarChat();
    socketRef.current = socket;
    const alConectar = () => {
      setConectado(true);
      setErrorSocket(null);
      const sala = salaActivaRef.current;
      if (sala) ingresarSala(socket, sala, contextoDniRef.current);
    };
    const alDesconectar = () => {
      setConectado(false);
      setParticipantesEnLinea([]);
    };
    const alFallarConexion = () => {
      setConectado(false);
      setParticipantesEnLinea([]);
      setErrorSocket("Conexión en pausa. Se intentará reconectar automáticamente.");
    };
    const alRecibirMensaje = (mensaje: ChatMensaje) => {
      if (mensaje.id_chat_sala !== salaActivaRef.current?.id_chat_sala) return;
      const contenedor = listaMensajesRef.current;
      const estabaAlFinal = !contenedor || contenedor.scrollHeight - contenedor.scrollTop - contenedor.clientHeight < 100;
      bajarAlFinalRef.current = estabaAlFinal;
      setMensajes((actuales) => unirMensajes(actuales, [mensaje]));
      if (estabaAlFinal && !participantePrivadoRef.current && socket.connected) {
        marcarGrupalLeido(mensaje.id_chat_sala, mensaje.id_chat_mensaje);
      }
    };
    const alRecibirPresencia = ({ salaId, participantes }: ChatPresenciaSala) => {
      if (salaId === salaActivaRef.current?.id_chat_sala) setParticipantesEnLinea(participantes);
    };
    const alRecibirMensajePrivado = (mensaje: ChatMensajePrivado) => {
      const privado = chatPrivadoRef.current;
      if (!privado || mensaje.id_chat_privado !== privado.id_chat_privado) return;
      const salaId = salaActivaRef.current?.id_chat_sala;
      if (!mensaje.es_propio && salaId && socket.connected) {
        socket.emit("chat:privado:leer", {
          salaId,
          idChatPrivado: mensaje.id_chat_privado,
          hastaMensajeId: mensaje.id_chat_mensaje_privado,
        });
      }
      setChatPrivado((actual) => {
        if (!actual || actual.id_chat_privado !== mensaje.id_chat_privado) return actual;
        const actualizado = { ...actual, mensajes: unirMensajesPrivados(actual.mensajes, [mensaje]) };
        chatPrivadoRef.current = actualizado;
        return actualizado;
      });
    };
    const alRecibirBloqueoPrivado = (bloqueo: ChatPrivadoBloqueo) => {
      const privado = chatPrivadoRef.current;
      if (!privado || bloqueo.id_chat_privado !== privado.id_chat_privado) return;
      setChatPrivado((actual) => {
        if (!actual || actual.id_chat_privado !== bloqueo.id_chat_privado) return actual;
        const actualizado = { ...actual, bloqueadoPorMi: bloqueo.bloqueadoPorMi, bloqueadoPorOtro: bloqueo.bloqueadoPorOtro };
        chatPrivadoRef.current = actualizado;
        return actualizado;
      });
    };

    socket.on("connect", alConectar);
    socket.on("disconnect", alDesconectar);
    socket.on("connect_error", alFallarConexion);
    socket.on("chat:mensaje", alRecibirMensaje);
    socket.on("chat:presencia", alRecibirPresencia);
    socket.on("chat:privado:mensaje", alRecibirMensajePrivado);
    socket.on("chat:privado:bloqueo", alRecibirBloqueoPrivado);
    return () => {
      const sala = salaActivaRef.current;
      if (sala && socket.connected) socket.emit("chat:salir", { salaId: sala.id_chat_sala });
      socket.off("connect", alConectar);
      socket.off("disconnect", alDesconectar);
      socket.off("connect_error", alFallarConexion);
      socket.off("chat:mensaje", alRecibirMensaje);
      socket.off("chat:presencia", alRecibirPresencia);
      socket.off("chat:privado:mensaje", alRecibirMensajePrivado);
      socket.off("chat:privado:bloqueo", alRecibirBloqueoPrivado);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [ingresarSala, marcarGrupalLeido, setChatPrivado, setConectado, setErrorSocket, setMensajes, setParticipantesEnLinea]);

  useEffect(() => {
    if (!salaActiva) return;
    bajarAlFinalRef.current = true;
    dispatch({ type: "REINICIAR_SALA" });
    solicitudPrivadaRef.current += 1;
    chatPrivadoRef.current = null;
    participantePrivadoRef.current = null;
    const socket = socketRef.current;
    if (socket?.connected) ingresarSala(socket, salaActiva, dniAlumnoContexto);
    else socket?.connect();
    return () => {
      solicitudIngresoRef.current += 1;
      solicitudHistorialRef.current += 1;
      if (socket?.connected) {
        socket.emit("chat:salir", { salaId: salaActiva.id_chat_sala });
        socket.disconnect();
      }
    };
  }, [dniAlumnoContexto, ingresarSala, salaActiva]);

  useLayoutEffect(() => {
    const lista = listaMensajesRef.current;
    if (!lista) return;
    if (anteponiendoRef.current) {
      lista.scrollTop += lista.scrollHeight - alturaAntesRef.current;
      anteponiendoRef.current = false;
      return;
    }
    if (bajarAlFinalRef.current) lista.scrollTop = lista.scrollHeight;
  }, [mensajes]);

  useLayoutEffect(() => {
    if (listaMensajesPrivadosRef.current) {
      listaMensajesPrivadosRef.current.scrollTop = listaMensajesPrivadosRef.current.scrollHeight;
    }
  }, [chatPrivado?.mensajes]);

  useEffect(() => {
    if (!mostrarParticipantes || !salaActiva) return;
    const cerrarConEscape = (evento: KeyboardEvent) => {
      if (evento.key !== "Escape" || !window.matchMedia("(max-width: 760px)").matches) return;
      setMostrarParticipantes(false);
      window.requestAnimationFrame(() => botonParticipantesRef.current?.focus());
    };
    document.addEventListener("keydown", cerrarConEscape);
    return () => document.removeEventListener("keydown", cerrarConEscape);
  }, [mostrarParticipantes, salaActiva, setMostrarParticipantes]);

  const cargarAnteriores = () => {
    if (!salaActiva || !siguienteAntes || cargandoAnteriores) return;
    const lista = listaMensajesRef.current;
    if (lista) alturaAntesRef.current = lista.scrollHeight;
    anteponiendoRef.current = true;
    void cargarHistorial(salaActiva.id_chat_sala, dniAlumnoContexto, siguienteAntes);
  };

  const reintentarHistorial = () => {
    if (!salaActiva) return;
    const fallo = historialFallido;
    const antes = fallo?.salaId === salaActiva.id_chat_sala && fallo.dniContexto === dniAlumnoContexto
      ? fallo.antes
      : undefined;
    if (antes !== undefined) {
      const lista = listaMensajesRef.current;
      if (lista) alturaAntesRef.current = lista.scrollHeight;
      anteponiendoRef.current = true;
    }
    void cargarHistorial(salaActiva.id_chat_sala, dniAlumnoContexto, antes);
  };

  const alDesplazarMensajes = () => {
    const lista = listaMensajesRef.current;
    if (!lista) return;
    const alFinal = lista.scrollHeight - lista.scrollTop - lista.clientHeight < 100;
    bajarAlFinalRef.current = alFinal;
    if (!alFinal || participantePrivadoRef.current) return;
    const sala = salaActivaRef.current;
    const hastaMensajeId = mensajes[mensajes.length - 1]?.id_chat_mensaje ?? 0;
    if (sala) marcarGrupalLeido(sala.id_chat_sala, hastaMensajeId);
  };

  /** Persiste el mensaje grupal por REST y deja Socket.IO para notificaciones. */
  const enviarMensaje = async () => {
    const contenido = borrador.trim();
    const sala = salaActiva;
    if (!contenido || !sala || enviando) return;
    setEnviando(true);
    setError(null);
    try {
      const respuesta = await enviarMensajeChat(sala.id_chat_sala, { contenido }, dniAlumnoContexto);
      if (respuesta.error || !respuesta.data) {
        setError(respuesta.message ?? "No se pudo enviar el mensaje.");
        return;
      }
      setMensajes((actuales) => unirMensajes(actuales, [respuesta.data!]));
      setBorrador("");
    } catch (errorDesconocido) {
      setError(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudo enviar el mensaje.");
    } finally {
      setEnviando(false);
    }
  };

  const abrirChatPrivado = (participante: ChatParticipanteEnLinea) => {
    const sala = salaActiva;
    const socket = socketRef.current;
    if (!sala || !socket?.connected || participante.es_propio) return;
    const solicitud = ++solicitudPrivadaRef.current;
    chatPrivadoRef.current = null;
    participantePrivadoRef.current = participante;
    dispatch({ type: "ABRIR_PRIVADO", participante });
    socket.emit("chat:privado:abrir", { salaId: sala.id_chat_sala, participanteId: participante.participanteId }, (respuesta) => {
      if (solicitudPrivadaRef.current !== solicitud || salaActivaRef.current?.id_chat_sala !== sala.id_chat_sala) return;
      setCargandoPrivado(false);
      if (respuesta.error || !respuesta.data) {
        setErrorPrivado(respuesta.message ?? "No se pudo abrir el chat privado.");
        return;
      }
      const abierto: ChatPrivadoActivo = { ...respuesta.data, participante };
      chatPrivadoRef.current = abierto;
      setChatPrivado(abierto);
    });
  };

  const volverAlChatGrupal = () => {
    const sala = salaActivaRef.current;
    const hastaMensajeId = mensajes[mensajes.length - 1]?.id_chat_mensaje ?? 0;
    solicitudPrivadaRef.current += 1;
    chatPrivadoRef.current = null;
    participantePrivadoRef.current = null;
    bajarAlFinalRef.current = true;
    if (sala) {
      const lista = listaMensajesRef.current;
      if (lista) lista.scrollTop = lista.scrollHeight;
      marcarGrupalLeido(sala.id_chat_sala, hastaMensajeId);
    }
    dispatch({ type: "VOLVER_A_GRUPO" });
  };

  const enviarMensajePrivado = () => {
    const contenido = borradorPrivado.trim();
    const sala = salaActiva;
    const socket = socketRef.current;
    const privado = chatPrivado;
    if (!contenido || !sala || !privado || !socket?.connected || enviandoPrivado
      || privado.bloqueadoPorMi || privado.bloqueadoPorOtro) return;
    const solicitud = solicitudPrivadaRef.current;
    setEnviandoPrivado(true);
    setErrorPrivado(null);
    socket.emit("chat:privado:enviar", {
      salaId: sala.id_chat_sala,
      idChatPrivado: privado.id_chat_privado,
      contenido,
    }, (respuesta) => {
      if (solicitudPrivadaRef.current !== solicitud) return;
      if (respuesta.error) setErrorPrivado(respuesta.message ?? "No se pudo enviar el mensaje privado.");
      else setBorradorPrivado("");
      setEnviandoPrivado(false);
    });
  };

  const cambiarBloqueoPrivado = () => {
    const sala = salaActiva;
    const socket = socketRef.current;
    if (!sala || !chatPrivado || !socket?.connected || enviandoPrivado) return;
    const solicitud = solicitudPrivadaRef.current;
    setEnviandoPrivado(true);
    setErrorPrivado(null);
    const evento = chatPrivado.bloqueadoPorMi ? "chat:privado:desbloquear" : "chat:privado:bloquear";
    socket.emit(evento, { salaId: sala.id_chat_sala, idChatPrivado: chatPrivado.id_chat_privado }, (respuesta) => {
      if (solicitudPrivadaRef.current !== solicitud) return;
      if (respuesta.error) setErrorPrivado(respuesta.message ?? "No se pudo actualizar el bloqueo.");
      else {
        setChatPrivado((actual) => {
          if (!actual || actual.id_chat_privado !== chatPrivado.id_chat_privado) return actual;
          const actualizado = { ...actual, ...respuesta.data };
          chatPrivadoRef.current = actualizado;
          return actualizado;
        });
      }
      setEnviandoPrivado(false);
    });
  };

  const cambiarAlumno = (dni: string) => {
    solicitudIngresoRef.current += 1;
    solicitudHistorialRef.current += 1;
    solicitudPrivadaRef.current += 1;
    chatPrivadoRef.current = null;
    participantePrivadoRef.current = null;
    setChatPrivado(null);
    setParticipantePrivado(null);
    const parametros = new URLSearchParams(searchParams);
    if (dni) parametros.set("dni_alumno", dni);
    else parametros.delete("dni_alumno");
    setSearchParams(parametros);
  };

  const salaSeleccionada = (sala: ChatSala) => {
    solicitudIngresoRef.current += 1;
    solicitudHistorialRef.current += 1;
    solicitudPrivadaRef.current += 1;
    chatPrivadoRef.current = null;
    participantePrivadoRef.current = null;
    setChatPrivado(null);
    setParticipantePrivado(null);
    setMostrarParticipantes(true);
    if (esTitular && sala.id_chat_sala !== salaTitular?.id_chat_sala) {
      onSeleccionarSalaTitular?.(sala);
      return;
    }
    bajarAlFinalRef.current = true;
    setHistorialFallido(null);
    setCargandoHistorial(true);
    setCargandoAnteriores(false);
    setMensajes([]);
    setSiguienteAntes(null);
    setSalaActiva(sala);
    setError(null);
  };

  const volverDeConversacion = () => {
    solicitudIngresoRef.current += 1;
    solicitudHistorialRef.current += 1;
    solicitudPrivadaRef.current += 1;
    chatPrivadoRef.current = null;
    participantePrivadoRef.current = null;
    setChatPrivado(null);
    setParticipantePrivado(null);
    if (esTitular) onVolverGestion?.();
    else setSalaActiva(null);
  };

  const deshabilitadoPrivado = !conectado || !chatPrivado
    || Boolean(chatPrivado.bloqueadoPorMi || chatPrivado.bloqueadoPorOtro);
  const placeholderPrivado = !conectado
    ? "Sin conexión…"
    : chatPrivado?.bloqueadoPorMi || chatPrivado?.bloqueadoPorOtro
      ? "Los mensajes están bloqueados"
      : "Escribí un mensaje privado…";

  return {
    esTitular,
    conteos,
    dniSolicitado,
    alumnosVinculados,
    cargandoVinculos,
    errorVinculos,
    salas,
    salasDelPanel,
    cargandoSalas,
    salaActiva,
    mensajes,
    mensajesVista,
    mensajesPrivadosVista,
    cargandoHistorial,
    cargandoAnteriores,
    siguienteAntes,
    participantesEnLinea,
    mostrarParticipantes,
    participantePrivado,
    chatPrivado,
    cargandoPrivado,
    enviandoPrivado,
    borradorPrivado,
    errorPrivado,
    conectado,
    enviando,
    borrador,
    error,
    errorSocket,
    dniAlumnoContexto,
    socketRef,
    listaMensajesRef,
    listaMensajesPrivadosRef,
    chatPageRef,
    botonParticipantesRef,
    setMostrarParticipantes,
    setBorradorPrivado,
    setBorrador,
    cargarSalas,
    reintentarHistorial,
    cargarAnteriores,
    alDesplazarMensajes,
    enviarMensaje,
    abrirChatPrivado,
    volverAlChatGrupal,
    enviarMensajePrivado,
    cambiarBloqueoPrivado,
    cambiarAlumno,
    salaSeleccionada,
    volverDeConversacion,
    deshabilitadoPrivado,
    placeholderPrivado,
    historialFallido: estado.historialFallido as HistorialChatFallido | null,
  };
};