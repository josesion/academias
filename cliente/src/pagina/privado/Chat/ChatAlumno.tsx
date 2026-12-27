import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useReducer,
  type SetStateAction,
  type RefObject,
} from "react";
import { useSearchParams } from "react-router-dom";
import {
  LuArrowLeft,
  LuCircleAlert,
  LuLock,
  LuLockOpen,
  LuMessageCircle,
  LuRefreshCw,
  LuUsers,
  LuWifiOff,
} from "react-icons/lu";
import {
  conectarChat,
  listarSalasAlumno,
  obtenerHistorialChat,
  type ChatMensaje,
  type ChatMensajePrivado,
  type ChatParticipanteEnLinea,
  type ChatPrivadoAbierto,
  type ChatPrivadoBloqueo,
  type ChatPresenciaSala,
  type ChatSala,
  type ChatSocket,
} from "../../../servicio/chat.fetch";
import {
  alumnosEscuelas,
  misAlumnos,
} from "../../../servicio/principal.alumnos.fetch";
import { RutasProtegidasContext } from "../../../contexto/protectRutas";
import { useChatNoLeidos } from "../../../contexto/chatPrivadoNoLeidos.context";
import {
  ListaMensajesChat,
  type MensajeChatVista,
} from "../../../componentes/generales/Chat/ListaMensajesChat";
import { CompositorChat } from "../../../componentes/generales/Chat/CompositorChat";
import {
  chatAlumnoReducer,
  crearEstadoChatAlumno,
  type ChatAlumnoAccion,
  type ChatAlumnoEstado,
} from "../../../reducers/chatAlumno.reducer";
import "./chat.css";
import "../../../componentes/generales/Chat/chat_interfaz.css";

/** Une mensajes grupales evitando duplicados y ordenados por id. */
const unirMensajes = (
  actuales: ChatMensaje[],
  nuevos: ChatMensaje[],
): ChatMensaje[] => {
  const porId = new Map<number, ChatMensaje>();
  [...actuales, ...nuevos].forEach((mensaje) =>
    porId.set(mensaje.id_chat_mensaje, mensaje),
  );
  return [...porId.values()].sort(
    (a, b) => a.id_chat_mensaje - b.id_chat_mensaje,
  );
};

/** Une mensajes privados evitando duplicados y ordenados por id. */
const unirMensajesPrivados = (
  actuales: ChatMensajePrivado[],
  nuevos: ChatMensajePrivado[],
): ChatMensajePrivado[] => {
  const porId = new Map<number, ChatMensajePrivado>();
  [...actuales, ...nuevos].forEach((mensaje) =>
    porId.set(mensaje.id_chat_mensaje_privado, mensaje),
  );
  return [...porId.values()].sort(
    (a, b) => a.id_chat_mensaje_privado - b.id_chat_mensaje_privado,
  );
};

/**
 * Devuelve el nombre visible del emisor, identificando al titular por su
 * razón social y apellido sin inferir el rol a partir del nombre.
 */
const nombreVisibleEmisor = (
  mensaje: Pick<
    ChatMensaje | ChatMensajePrivado,
    "emisor_nombre" | "emisor_apellido" | "emisor_rol" | "emisor_razon_social"
  >,
): string => {
  const apellido = mensaje.emisor_apellido.trim();
  const razonSocial = mensaje.emisor_razon_social?.trim();
  if (mensaje.emisor_rol === "usuario" && razonSocial)
    return `${razonSocial} ${apellido}`.trim();
  return `${mensaje.emisor_nombre} ${apellido}`.trim();
};

/** Devuelve las iniciales de la razón social para el avatar sin logo. */
const inicialesEscuela = (razonSocial: string): string =>
  razonSocial
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((palabra) => palabra.charAt(0))
    .join("")
    .toUpperCase();

/** Convierte un mensaje grupal del contrato de la API a la vista presentacional. */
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

/** Convierte un mensaje privado del contrato de la API a la vista presentacional. */
const mensajePrivadoAVista = (
  mensaje: ChatMensajePrivado,
): MensajeChatVista => ({
  id: mensaje.id_chat_mensaje_privado,
  contenido: mensaje.contenido,
  fechaCreacion: mensaje.fecha_creacion,
  nombreEmisor: nombreVisibleEmisor(mensaje),
  esPropio: mensaje.es_propio,
  esAdministracion: mensaje.emisor_rol === "usuario",
  representadoNombre: mensaje.representado_nombre,
  representadoApellido: mensaje.representado_apellido,
});

/**
 * Mantiene actualizada la variable CSS `--chat-alto-visible` del contenedor
 * del chat con el alto visible real (`visualViewport` si existe o
 * `window.innerHeight` como fallback) para acompañar al teclado virtual.
 */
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
        const alto = Math.max(280, Math.round(altoVisible - top));
        nodo.style.setProperty("--chat-alto-visible", `${alto}px`);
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

interface ChatPrivadoActivo extends ChatPrivadoAbierto {
  participante: ChatParticipanteEnLinea;
}

interface ChatAlumnoProps {
  salaTitular?: ChatSala;
  salasTitular?: ChatSala[];
  onVolverGestion?: () => void;
  onSeleccionarSalaTitular?: (sala: ChatSala) => void;
}

export const ChatAlumno = ({
  salaTitular,
  salasTitular,
  onVolverGestion,
  onSeleccionarSalaTitular,
}: ChatAlumnoProps) => {
  const esTitular = Boolean(salaTitular);
  const { rol } = useContext(RutasProtegidasContext);
  const idTituloConversacion = useId();
  const { conteos, marcarLecturaGrupal: registrarLecturaGrupal } =
    useChatNoLeidos();
  const [searchParams, setSearchParams] = useSearchParams();
  const dniSolicitado = searchParams.get("dni_alumno") ?? "";
  const [estado, dispatch] = useReducer(
    chatAlumnoReducer,
    Boolean(salaTitular),
    crearEstadoChatAlumno,
  );
  const setters = useMemo(() => {
    const establecer = <K extends keyof ChatAlumnoEstado>(campo: K) =>
      (valor: SetStateAction<ChatAlumnoEstado[K]>) => {
        dispatch({ type: "ESTABLECER_CAMPO", campo, valor } as ChatAlumnoAccion);
      };
    return {
      setAlumnosVinculados: establecer("alumnosVinculados"),
      setEscuelas: establecer("escuelas"),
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
  }, [dispatch]);
  const {
    alumnosVinculados,
    escuelas,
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
    setEscuelas,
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

  const marcarGrupalLeido = useCallback(
    (salaId: number, hastaMensajeId: number) => {
      const socket = socketRef.current;
      if (
        !socket?.connected ||
        !Number.isSafeInteger(hastaMensajeId) ||
        hastaMensajeId < 0
      )
        return;
      const cursorAnterior =
        cursoresGrupalesMarcadosRef.current.get(salaId) ?? -1;
      if (hastaMensajeId <= cursorAnterior) return;
      cursoresGrupalesMarcadosRef.current.set(salaId, hastaMensajeId);
      socket.emit(
        "chat:grupo:leer",
        { salaId, hastaMensajeId },
        (respuesta) => {
          if (
            respuesta.error &&
            cursoresGrupalesMarcadosRef.current.get(salaId) === hastaMensajeId
          ) {
            cursoresGrupalesMarcadosRef.current.set(salaId, cursorAnterior);
          } else if (!respuesta.error && respuesta.data) {
            registrarLecturaGrupal(salaId, respuesta.data.ultimoMensajeLeido);
          }
        },
      );
    },
    [registrarLecturaGrupal],
  );

  const dniAlumnoContexto = useMemo(() => {
    const alumno = alumnosVinculados.find(
      (item) => String(item.dni_alumno) === dniSolicitado,
    );
    return alumno ? Number(alumno.dni_alumno) : undefined;
  }, [alumnosVinculados, dniSolicitado]);
  const contextoPendiente =
    !cargandoVinculos &&
    !errorVinculos &&
    alumnosVinculados.length > 0 &&
    dniAlumnoContexto === undefined;
  const escuelasPorId = useMemo(
    () => new Map(escuelas.map((escuela) => [escuela.id_escuela, escuela])),
    [escuelas],
  );
  const salasDelPanel = esTitular
    ? (salasTitular ?? (salaTitular ? [salaTitular] : []))
    : salas;

  salaActivaRef.current = salaActiva;
  contextoDniRef.current = dniAlumnoContexto;
  chatPrivadoRef.current = chatPrivado;
  participantePrivadoRef.current = participantePrivado;

  const mensajesVista = useMemo(
    () => mensajes.map(mensajeGrupalAVista),
    [mensajes],
  );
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
        setAlumnosVinculados(respuesta.error ? [] : (respuesta.data ?? []));
      } catch (errorDesconocido) {
        if (!controlador.signal.aborted) {
          setErrorVinculos(
            errorDesconocido instanceof Error
              ? errorDesconocido.message
              : "No se pudo validar el alumno representado.",
          );
        }
      } finally {
        if (!controlador.signal.aborted) setCargandoVinculos(false);
      }
    };
    void cargarVinculos();
    return () => controlador.abort();
  }, [esTitular, setAlumnosVinculados, setCargandoVinculos, setErrorVinculos]);

  useEffect(() => {
    if (
      esTitular ||
      !rol?.usuario ||
      cargandoVinculos ||
      errorVinculos ||
      contextoPendiente
    ) {
      setEscuelas([]);
      return;
    }

    setEscuelas([]);
    let cancelado = false;
    const cargarEscuelas = async () => {
      try {
        const respuesta = await alumnosEscuelas({
          correo: rol.usuario,
          dni_alumno: dniAlumnoContexto ? String(dniAlumnoContexto) : undefined,
        });
        if (cancelado) return;
        setEscuelas(
          respuesta.error ? [] : (respuesta.data?.escuelas ?? []),
        );
      } catch {
        if (!cancelado) setEscuelas([]);
      }
    };

    void cargarEscuelas();
    return () => {
      cancelado = true;
    };
  }, [
    cargandoVinculos,
    contextoPendiente,
    dniAlumnoContexto,
    errorVinculos,
    esTitular,
    rol?.usuario,
    setEscuelas,
  ]);

  useEffect(() => {
    if (esTitular) return;
    if (cargandoVinculos || errorVinculos || alumnosVinculados.length === 0)
      return;
    const seleccionValida = alumnosVinculados.some(
      (alumno) => String(alumno.dni_alumno) === dniSolicitado,
    );
    if (!seleccionValida) {
      const parametros = new URLSearchParams(searchParams);
      parametros.set("dni_alumno", String(alumnosVinculados[0].dni_alumno));
      setSearchParams(parametros, { replace: true });
    }
  }, [
    alumnosVinculados,
    cargandoVinculos,
    dniSolicitado,
    errorVinculos,
    esTitular,
    searchParams,
    setSearchParams,
  ]);

  const cargarSalas = useCallback(
    async (reiniciarConversacion = false) => {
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
        setError(
          errorDesconocido instanceof Error
            ? errorDesconocido.message
            : "No se pudieron cargar las salas.",
        );
        setSalas([]);
      } finally {
        setCargandoSalas(false);
      }
    },
    [
      dniAlumnoContexto,
      salaTitular,
      salasTitular,
      setBorrador,
      setCargandoSalas,
      setError,
      setMensajes,
      setSalaActiva,
      setSalas,
      setSiguienteAntes,
    ],
  );

  useEffect(() => {
    if (esTitular) {
      void cargarSalas(true);
      return;
    }
    if (!cargandoVinculos && !errorVinculos && !contextoPendiente)
      void cargarSalas(true);
  }, [
    cargarSalas,
    cargandoVinculos,
    contextoPendiente,
    errorVinculos,
    esTitular,
  ]);

  const cargarHistorial = useCallback(
    async (
      salaId: number,
      dniContexto: number | undefined,
      antes?: number,
    ): Promise<void> => {
      if (
        salaActivaRef.current?.id_chat_sala !== salaId ||
        contextoDniRef.current !== dniContexto
      )
        return;
      const solicitud = ++solicitudHistorialRef.current;
      const esSolicitudActual = () =>
        solicitudHistorialRef.current === solicitud &&
        salaActivaRef.current?.id_chat_sala === salaId &&
        contextoDniRef.current === dniContexto;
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
        const cronologicos = recientesPrimero
          .slice()
          .reverse()
          .map((mensaje) => ({
            ...mensaje,
            id_chat_sala: salaId,
          }));
        setMensajes((actuales) => unirMensajes(actuales, cronologicos));
        setSiguienteAntes(respuesta.data?.siguienteAntes ?? null);
        setError(null);
        setHistorialFallido(null);
        if (antes === undefined && !participantePrivadoRef.current) {
          const hastaMensajeId = recientesPrimero.reduce(
            (ultimo, mensaje) => Math.max(ultimo, mensaje.id_chat_mensaje),
            0,
          );
          marcarGrupalLeido(salaId, hastaMensajeId);
        }
      } catch (errorDesconocido) {
        if (!esSolicitudActual()) return;
        if (antes !== undefined) anteponiendoRef.current = false;
        setError(
          errorDesconocido instanceof Error
            ? errorDesconocido.message
            : "No se pudo cargar el historial.",
        );
        setHistorialFallido({ salaId, dniContexto, antes });
      } finally {
        if (esSolicitudActual()) {
          if (antes === undefined) setCargandoHistorial(false);
          else setCargandoAnteriores(false);
        }
      }
    },
    [
      marcarGrupalLeido,
      setCargandoAnteriores,
      setCargandoHistorial,
      setError,
      setHistorialFallido,
      setMensajes,
      setSiguienteAntes,
    ],
  );

  const ingresarSala = useCallback(
    (socket: ChatSocket, sala: ChatSala, dniContexto: number | undefined) => {
      if (
        salaActivaRef.current?.id_chat_sala !== sala.id_chat_sala ||
        contextoDniRef.current !== dniContexto
      )
        return;
      const solicitud = ++solicitudIngresoRef.current;
      socket.emit(
        "chat:unirse",
        {
          salaId: sala.id_chat_sala,
          dniAlumnoContexto: dniContexto,
        },
        (respuesta) => {
          if (
            solicitudIngresoRef.current !== solicitud ||
            salaActivaRef.current?.id_chat_sala !== sala.id_chat_sala ||
            contextoDniRef.current !== dniContexto
          )
            return;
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
            socket.emit(
              "chat:privado:historial",
              {
                salaId: sala.id_chat_sala,
                idChatPrivado: privado.id_chat_privado,
              },
              (respuesta) => {
                if (
                  solicitudPrivadaRef.current !== solicitudPrivada ||
                  salaActivaRef.current?.id_chat_sala !== sala.id_chat_sala ||
                  chatPrivadoRef.current?.id_chat_privado !==
                    privado.id_chat_privado
                )
                  return;
                if (respuesta.error || !respuesta.data) {
                  setErrorPrivado(
                    respuesta.message ??
                      "No se pudo actualizar el chat privado.",
                  );
                  return;
                }
                const actualizado = {
                  ...privado,
                  ...respuesta.data,
                  participante: privado.participante,
                };
                chatPrivadoRef.current = actualizado;
                setChatPrivado(actualizado);
              },
            );
          }
        },
      );
    },
    [cargarHistorial, setChatPrivado, setError, setErrorPrivado, setSalaActiva],
  );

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
      setErrorSocket(
        "Conexión en pausa. Se intentará reconectar automáticamente.",
      );
    };
    const alRecibirMensaje = (mensaje: ChatMensaje) => {
      if (mensaje.id_chat_sala !== salaActivaRef.current?.id_chat_sala) return;
      const contenedor = listaMensajesRef.current;
      const estabaAlFinal =
        !contenedor ||
        contenedor.scrollHeight -
          contenedor.scrollTop -
          contenedor.clientHeight <
          100;
      bajarAlFinalRef.current = estabaAlFinal;
      setMensajes((actuales) => unirMensajes(actuales, [mensaje]));
      if (
        estabaAlFinal &&
        !participantePrivadoRef.current &&
        socket.connected
      ) {
        marcarGrupalLeido(mensaje.id_chat_sala, mensaje.id_chat_mensaje);
      }
    };
    const alRecibirPresencia = ({
      salaId,
      participantes,
    }: ChatPresenciaSala) => {
      if (salaId !== salaActivaRef.current?.id_chat_sala) return;
      setParticipantesEnLinea(participantes);
    };
    const alRecibirMensajePrivado = (mensaje: ChatMensajePrivado) => {
      const privado = chatPrivadoRef.current;
      if (!privado || mensaje.id_chat_privado !== privado.id_chat_privado)
        return;
      const salaId = salaActivaRef.current?.id_chat_sala;
      if (!mensaje.es_propio && salaId && socket.connected) {
        socket.emit("chat:privado:leer", {
          salaId,
          idChatPrivado: mensaje.id_chat_privado,
          hastaMensajeId: mensaje.id_chat_mensaje_privado,
        });
      }
      setChatPrivado((actual) => {
        if (!actual || actual.id_chat_privado !== mensaje.id_chat_privado)
          return actual;
        const actualizado = {
          ...actual,
          mensajes: unirMensajesPrivados(actual.mensajes, [mensaje]),
        };
        chatPrivadoRef.current = actualizado;
        return actualizado;
      });
    };
    const alRecibirBloqueoPrivado = (estado: ChatPrivadoBloqueo) => {
      const privado = chatPrivadoRef.current;
      if (!privado || estado.id_chat_privado !== privado.id_chat_privado)
        return;
      setChatPrivado((actual) => {
        if (!actual || actual.id_chat_privado !== estado.id_chat_privado)
          return actual;
        const actualizado = {
          ...actual,
          bloqueadoPorMi: estado.bloqueadoPorMi,
          bloqueadoPorOtro: estado.bloqueadoPorOtro,
        };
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
      if (sala && socket.connected)
        socket.emit("chat:salir", { salaId: sala.id_chat_sala });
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
  }, [
    ingresarSala,
    marcarGrupalLeido,
    setChatPrivado,
    setConectado,
    setErrorSocket,
    setMensajes,
    setParticipantesEnLinea,
  ]);

  useEffect(() => {
    if (!salaActiva) return;
    bajarAlFinalRef.current = true;
    setCargandoHistorial(true);
    setCargandoAnteriores(false);
    setHistorialFallido(null);
    setMensajes([]);
    setSiguienteAntes(null);
    setParticipantesEnLinea([]);
    setMostrarParticipantes(true);
    solicitudPrivadaRef.current += 1;
    chatPrivadoRef.current = null;
    participantePrivadoRef.current = null;
    setParticipantePrivado(null);
    setChatPrivado(null);
    setCargandoPrivado(false);
    setEnviandoPrivado(false);
    setBorradorPrivado("");
    setErrorPrivado(null);
    setBorrador("");
    setError(null);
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
  }, [
    dniAlumnoContexto,
    ingresarSala,
    salaActiva,
    setBorrador,
    setBorradorPrivado,
    setCargandoAnteriores,
    setCargandoHistorial,
    setCargandoPrivado,
    setChatPrivado,
    setEnviandoPrivado,
    setError,
    setErrorPrivado,
    setHistorialFallido,
    setMensajes,
    setMostrarParticipantes,
    setParticipantePrivado,
    setParticipantesEnLinea,
    setSiguienteAntes,
  ]);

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
      listaMensajesPrivadosRef.current.scrollTop =
        listaMensajesPrivadosRef.current.scrollHeight;
    }
  }, [chatPrivado?.mensajes]);

  useEffect(() => {
    if (!mostrarParticipantes || !salaActiva) return;
    const cerrarConEscape = (evento: KeyboardEvent) => {
      if (evento.key !== "Escape") return;
      if (!window.matchMedia("(max-width: 760px)").matches) return;
      setMostrarParticipantes(false);
      window.requestAnimationFrame(() =>
        botonParticipantesRef.current?.focus(),
      );
    };
    document.addEventListener("keydown", cerrarConEscape);
    return () => document.removeEventListener("keydown", cerrarConEscape);
  }, [mostrarParticipantes, salaActiva, setMostrarParticipantes]);

  const cargarAnteriores = () => {
    if (!salaActiva || !siguienteAntes || cargandoAnteriores) return;
    const lista = listaMensajesRef.current;
    if (lista) alturaAntesRef.current = lista.scrollHeight;
    anteponiendoRef.current = true;
    void cargarHistorial(
      salaActiva.id_chat_sala,
      dniAlumnoContexto,
      siguienteAntes,
    );
  };

  /**
   * Reintenta la última carga de historial fallida: si falló la carga de
   * mensajes anteriores reutiliza su `antes`; si falló la carga inicial (o el
   * error proviene de otra operación, como el envío) recarga el historial
   * inicial. Los errores de envío no se resuelven desde este botón.
   */
  const reintentarHistorial = () => {
    const sala = salaActiva;
    if (!sala) return;
    const fallido = historialFallido;
    const antes =
      fallido &&
      fallido.salaId === sala.id_chat_sala &&
      fallido.dniContexto === dniAlumnoContexto
        ? fallido.antes
        : undefined;
    if (antes !== undefined) {
      const lista = listaMensajesRef.current;
      if (lista) alturaAntesRef.current = lista.scrollHeight;
      anteponiendoRef.current = true;
    }
    void cargarHistorial(sala.id_chat_sala, dniAlumnoContexto, antes);
  };

  const alDesplazarMensajes = () => {
    const lista = listaMensajesRef.current;
    if (!lista) return;
    const alFinal =
      lista.scrollHeight - lista.scrollTop - lista.clientHeight < 100;
    bajarAlFinalRef.current = alFinal;
    if (!alFinal || participantePrivadoRef.current) return;
    const sala = salaActivaRef.current;
    const hastaMensajeId = mensajes[mensajes.length - 1]?.id_chat_mensaje ?? 0;
    if (sala) marcarGrupalLeido(sala.id_chat_sala, hastaMensajeId);
  };

  const enviarMensaje = () => {
    const contenido = borrador.trim();
    const sala = salaActiva;
    const socket = socketRef.current;
    if (!contenido || !sala || !socket?.connected || enviando) return;

    setEnviando(true);
    setError(null);
    socket.emit(
      "chat:enviar",
      {
        salaId: sala.id_chat_sala,
        contenido,
        dniAlumnoContexto: dniAlumnoContexto,
      },
      (respuesta) => {
        if (respuesta.error) {
          setError(respuesta.message ?? "No se pudo enviar el mensaje.");
        } else {
          setBorrador("");
        }
        setEnviando(false);
      },
    );
  };

  const abrirChatPrivado = (participante: ChatParticipanteEnLinea) => {
    const sala = salaActiva;
    const socket = socketRef.current;
    if (!sala || !socket?.connected || participante.es_propio) return;
    const solicitud = ++solicitudPrivadaRef.current;
    chatPrivadoRef.current = null;
    participantePrivadoRef.current = participante;
    setParticipantePrivado(participante);
    setChatPrivado(null);
    setCargandoPrivado(true);
    setErrorPrivado(null);
    setBorradorPrivado("");
    setMostrarParticipantes(false);
    socket.emit(
      "chat:privado:abrir",
      {
        salaId: sala.id_chat_sala,
        participanteId: participante.participanteId,
      },
      (respuesta) => {
        if (
          solicitudPrivadaRef.current !== solicitud ||
          salaActivaRef.current?.id_chat_sala !== sala.id_chat_sala
        )
          return;
        setCargandoPrivado(false);
        if (respuesta.error || !respuesta.data) {
          setErrorPrivado(
            respuesta.message ?? "No se pudo abrir el chat privado.",
          );
          return;
        }
        const abierto: ChatPrivadoActivo = { ...respuesta.data, participante };
        chatPrivadoRef.current = abierto;
        setChatPrivado(abierto);
      },
    );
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
    setChatPrivado(null);
    setParticipantePrivado(null);
    setCargandoPrivado(false);
    setEnviandoPrivado(false);
    setBorradorPrivado("");
    setErrorPrivado(null);
    setMostrarParticipantes(true);
  };

  const enviarMensajePrivado = () => {
    const contenido = borradorPrivado.trim();
    const sala = salaActiva;
    const socket = socketRef.current;
    const privado = chatPrivado;
    if (
      !contenido ||
      !sala ||
      !privado ||
      !socket?.connected ||
      enviandoPrivado ||
      privado.bloqueadoPorMi ||
      privado.bloqueadoPorOtro
    )
      return;

    const solicitud = solicitudPrivadaRef.current;
    setEnviandoPrivado(true);
    setErrorPrivado(null);
    socket.emit(
      "chat:privado:enviar",
      {
        salaId: sala.id_chat_sala,
        idChatPrivado: privado.id_chat_privado,
        contenido,
      },
      (respuesta) => {
        if (solicitudPrivadaRef.current !== solicitud) return;
        if (respuesta.error)
          setErrorPrivado(
            respuesta.message ?? "No se pudo enviar el mensaje privado.",
          );
        else setBorradorPrivado("");
        setEnviandoPrivado(false);
      },
    );
  };

  const cambiarBloqueoPrivado = () => {
    const sala = salaActiva;
    const socket = socketRef.current;
    if (!sala || !chatPrivado || !socket?.connected || enviandoPrivado) return;
    const solicitud = solicitudPrivadaRef.current;
    setEnviandoPrivado(true);
    setErrorPrivado(null);
    const evento = chatPrivado.bloqueadoPorMi
      ? "chat:privado:desbloquear"
      : "chat:privado:bloquear";
    socket.emit(
      evento,
      {
        salaId: sala.id_chat_sala,
        idChatPrivado: chatPrivado.id_chat_privado,
      },
      (respuesta) => {
        if (solicitudPrivadaRef.current !== solicitud) return;
        if (respuesta.error)
          setErrorPrivado(
            respuesta.message ?? "No se pudo actualizar el bloqueo.",
          );
        else {
          setChatPrivado((actual) => {
            if (
              !actual ||
              actual.id_chat_privado !== chatPrivado.id_chat_privado
            )
              return actual;
            const actualizado = { ...actual, ...respuesta.data };
            chatPrivadoRef.current = actualizado;
            return actualizado;
          });
        }
        setEnviandoPrivado(false);
      },
    );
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

  const deshabilitadoPrivado =
    !conectado ||
    !chatPrivado ||
    Boolean(chatPrivado?.bloqueadoPorMi || chatPrivado?.bloqueadoPorOtro);
  const placeholderPrivado = !conectado
    ? "Sin conexión…"
    : chatPrivado?.bloqueadoPorMi || chatPrivado?.bloqueadoPorOtro
      ? "Los mensajes están bloqueados"
      : "Escribí un mensaje privado…";

  const avisoReconexion = !conectado ? (
    <div className="chat-reconexion" role="status" aria-live="polite">
      <LuWifiOff aria-hidden="true" size={17} />
      <p>{errorSocket ?? "Sin conexión. Reconectando…"}</p>
      <button
        className="chat-boton chat-boton--secundario chat-reconexion__boton"
        type="button"
        onClick={() => socketRef.current?.connect()}
        aria-label="Reintentar conexión ahora"
      >
        <LuRefreshCw aria-hidden="true" size={15} />
        <span>Reintentar ahora</span>
      </button>
    </div>
  ) : null;

  const panelParticipantes = salaActiva ? (
    <section
      className="chat-presencia"
      id="chat-participantes-en-linea"
      aria-label="Participantes conectados a esta sala"
      hidden={!mostrarParticipantes}
    >
      <div className="chat-presencia__encabezado">
        <span
          className={`chat-conexion${conectado ? " chat-conexion--activa" : ""}`}
          role="status"
        >
          <span aria-hidden="true" />
          {conectado ? "En línea" : "Conectando"}
        </span>
        <span className="chat-presencia__cantidad">
          <LuUsers aria-hidden="true" size={15} />
          {participantesEnLinea.length}{" "}
          {participantesEnLinea.length === 1 ? "participante" : "participantes"}
        </span>
      </div>
      {participantesEnLinea.length === 0 ? (
        <div className="chat-presencia__vacio">
          <LuUsers aria-hidden="true" size={22} />
          <p>No hay participantes conectados en este momento.</p>
        </div>
      ) : (
        <ul className="chat-presencia__lista">
          {participantesEnLinea.map((participante) => {
            const conteoParticipante = conteos.salas
              .find((conteo) => conteo.salaId === salaActiva.id_chat_sala)
              ?.participantes.find(
                (conteo) => conteo.identidadId === participante.identidadId,
              );
            const mensajesGrupalesNoLeidos =
              conteoParticipante?.mensajesGrupalesNoLeidos ?? 0;
            const mensajesPrivadosNoLeidos =
              conteoParticipante?.mensajesPrivadosNoLeidos ?? 0;
            const totalNoLeidos =
              mensajesGrupalesNoLeidos + mensajesPrivadosNoLeidos;
            const detalleNoLeidos = [
              mensajesGrupalesNoLeidos > 0 &&
                `${mensajesGrupalesNoLeidos} grupal${mensajesGrupalesNoLeidos === 1 ? "" : "es"}`,
              mensajesPrivadosNoLeidos > 0 &&
                `${mensajesPrivadosNoLeidos} privado${mensajesPrivadosNoLeidos === 1 ? "" : "s"}`,
            ]
              .filter(Boolean)
              .join(" y ");
            return (
              <li
                className="chat-presencia__participante"
                key={participante.participanteId}
              >
                <div className="chat-presencia__identidad">
                  <strong>
                    {participante.nombre} {participante.apellido}
                  </strong>
                  <span>
                    {participante.rol === "usuario"
                      ? "Administración"
                      : participante.representado_nombre
                        ? "Tutor/a"
                        : "Alumno/a"}
                  </span>
                  {participante.representado_nombre && (
                    <small>
                      Participa por {participante.representado_nombre}{" "}
                      {participante.representado_apellido}
                    </small>
                  )}
                </div>
                {totalNoLeidos > 0 && (
                  <span
                    className="chat-presencia__contador"
                    aria-label={`${totalNoLeidos} mensaje${totalNoLeidos === 1 ? "" : "s"} sin leer: ${detalleNoLeidos}`}
                    title={`${totalNoLeidos} sin leer · ${detalleNoLeidos}`}
                  >
                    {totalNoLeidos > 99 ? "99+" : totalNoLeidos}
                  </span>
                )}
                {participante.es_propio ? (
                  <span className="chat-presencia__propio">Vos</span>
                ) : (
                  <button
                    className="chat-presencia__accion"
                    type="button"
                    onClick={() => abrirChatPrivado(participante)}
                    disabled={!conectado || cargandoPrivado}
                    aria-label={`Abrir chat privado con ${participante.nombre} ${participante.apellido}`}
                  >
                    Chat privado
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  ) : null;

  return (
    <section
      ref={chatPageRef}
      className={`chat-page chat-page--alumno${esTitular ? " chat-page--titular" : ""}${salaActiva ? " chat-page--conversacion" : ""}`}
      aria-labelledby="chat-alumno-titulo"
    >
      <header className="chat-page__encabezado chat-page__encabezado--alumno">
        <div>
          <h1 id="chat-alumno-titulo">
            {esTitular ? "Conversación de la sala" : "Chat"}
          </h1>
          <p>
            {esTitular
              ? "Revisá los mensajes y quiénes están conectados a esta sala."
              : "Entrá a las salas habilitadas para tu inscripción o para el alumno que representás."}
          </p>
        </div>
        {!esTitular && alumnosVinculados.length > 0 && (
          <label className="chat-campo chat-campo--alumno">
            <span>Participar como</span>
            <select
              value={dniAlumnoContexto ? String(dniAlumnoContexto) : ""}
              onChange={(evento) => cambiarAlumno(evento.target.value)}
            >
              {alumnosVinculados.map((alumno) => (
                <option
                  key={alumno.dni_alumno}
                  value={String(alumno.dni_alumno)}
                >
                  {alumno.nombre} {alumno.apellido}
                </option>
              ))}
            </select>
          </label>
        )}
      </header>

      {errorVinculos && (
        <div className="chat-error chat-alerta" role="alert">
          <LuCircleAlert aria-hidden="true" size={18} />
          <p>{errorVinculos}</p>
        </div>
      )}
      {error && (!salaActiva || Boolean(participantePrivado)) && (
        <div className="chat-error chat-alerta" role="alert">
          <LuCircleAlert aria-hidden="true" size={18} />
          <p>{error}</p>
          <button
            className="chat-boton chat-boton--secundario"
            type="button"
            onClick={() => {
              if (salaActiva) reintentarHistorial();
              else void cargarSalas();
            }}
          >
            <LuRefreshCw aria-hidden="true" size={15} />
            <span>Reintentar</span>
          </button>
        </div>
      )}

      {cargandoVinculos || (cargandoSalas && !salaActiva) ? (
        <div
          className="chat-esqueleto chat-esqueleto--pagina"
          aria-busy="true"
          role="status"
        >
          <span className="visually-hidden">Cargando tus salas…</span>
          <div className="chat-esqueleto__panel" aria-hidden="true">
            <span className="chat-esqueleto__bloque" />
            <span className="chat-esqueleto__bloque" />
            <span className="chat-esqueleto__bloque" />
          </div>
          <div className="chat-esqueleto__conversacion" aria-hidden="true">
            <span className="chat-esqueleto__bloque chat-esqueleto__bloque--ajeno" />
            <span className="chat-esqueleto__bloque chat-esqueleto__bloque--propio" />
            <span className="chat-esqueleto__bloque chat-esqueleto__bloque--ajeno chat-esqueleto__bloque--corto" />
          </div>
        </div>
      ) : (
        !errorVinculos && (
          <div className="chat-alumno__layout">
            <aside
              className={`chat-panel-salas${salaActiva ? " chat-panel-salas--oculto-movil" : ""}`}
              aria-label={
                esTitular ? "Salas de chat" : "Salas disponibles"
              }
            >
              <div className="chat-panel-salas__encabezado">
                <div>
                  <h2>Salas</h2>
                  <p>
                    {esTitular
                      ? `${salasDelPanel.filter((sala) => sala.estado === "activos").length} abiertas`
                      : `${salasDelPanel.length} disponibles`}
                  </p>
                </div>
                {!esTitular && (
                  <button
                    className="chat-icono-boton"
                    type="button"
                    onClick={() => void cargarSalas()}
                    aria-label="Actualizar salas"
                    disabled={cargandoSalas}
                  >
                    <LuRefreshCw aria-hidden="true" size={17} />
                  </button>
                )}
              </div>
              {salasDelPanel.length === 0 ? (
                <div className="chat-panel-salas__vacio">
                  <LuMessageCircle aria-hidden="true" size={22} />
                  <p>
                    {esTitular
                      ? "Todavía no hay salas para mostrar. Creá una desde Gestión."
                      : "No hay salas disponibles. Se muestran cuando tienes una inscripción activa y vigente."}
                  </p>
                </div>
              ) : (
                <ul className="chat-salas-alumno">
                  {salasDelPanel.map((sala) => {
                    const escuela = escuelasPorId.get(sala.id_escuela);
                    const nombreEscuela = escuela?.razon_social.trim();
                    const mensajesNoLeidos =
                      conteos.salas.find(
                        (conteo) => conteo.salaId === sala.id_chat_sala,
                      )?.mensajesNoLeidos ?? 0;
                    const etiquetaMensajesNoLeidos = `${mensajesNoLeidos} mensaje${mensajesNoLeidos === 1 ? "" : "s"} sin leer`;
                    return (
                      <li key={sala.id_chat_sala}>
                        <button
                          className={`chat-sala-alumno${salaActiva?.id_chat_sala === sala.id_chat_sala ? " chat-sala-alumno--activa" : ""}${sala.estado !== "activos" ? " chat-sala-alumno--cerrada" : ""}`}
                          type="button"
                          onClick={() => salaSeleccionada(sala)}
                          disabled={sala.estado !== "activos"}
                          aria-pressed={
                            salaActiva?.id_chat_sala === sala.id_chat_sala
                          }
                          aria-label={`${sala.nombre}${nombreEscuela ? `, ${nombreEscuela}` : ""}, ${sala.estado === "activos" ? "abierta" : "cerrada"}${mensajesNoLeidos > 0 ? `, ${etiquetaMensajesNoLeidos}` : ""}`}
                        >
                          <span
                            className="chat-sala-alumno__icono"
                            aria-hidden="true"
                          >
                            {nombreEscuela ? (
                              <span className="chat-sala-alumno__iniciales">
                                {inicialesEscuela(nombreEscuela)}
                              </span>
                            ) : (
                              <LuMessageCircle size={18} />
                            )}
                            {escuela?.url_imagen && (
                              <img
                                className="chat-sala-alumno__logo"
                                src={escuela.url_imagen}
                                alt=""
                                aria-hidden="true"
                                onError={(evento) => evento.currentTarget.remove()}
                              />
                            )}
                          </span>
                          <span className="chat-sala-alumno__texto">
                            <span className="chat-sala-alumno__fila">
                              <strong>{sala.nombre}</strong>
                              <span
                                className={`chat-sala-alumno__estado${sala.estado === "activos" ? "" : " chat-sala-alumno__estado--cerrada"}`}
                              >
                                {sala.estado === "activos"
                                  ? "Abierta"
                                  : "Cerrada"}
                              </span>
                            </span>
                            <span className="chat-sala-alumno__descripcion">
                              {sala.estado === "activos"
                                ? sala.descripcion ||
                                  "Conversación grupal"
                                : "Sala cerrada"}
                            </span>
                            {nombreEscuela && (
                              <span className="chat-sala-alumno__organizacion">
                                {inicialesEscuela(nombreEscuela)} · {nombreEscuela}
                              </span>
                            )}
                          </span>
                          {mensajesNoLeidos > 0 && (
                            <span
                              className="chat-sala-alumno__contador"
                              aria-hidden="true"
                            >
                              {mensajesNoLeidos > 99 ? "99+" : mensajesNoLeidos}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </aside>

            <section
              className={`chat-conversacion${salaActiva ? " chat-conversacion--abierta" : ""}`}
              aria-label={salaActiva ? undefined : "Conversación"}
              aria-labelledby={salaActiva ? idTituloConversacion : undefined}
            >
              {salaActiva ? (
                <>
                  <header className="chat-conversacion__encabezado">
                    <button
                      className="chat-boton chat-boton--secundario chat-volver-salas"
                      type="button"
                      onClick={volverDeConversacion}
                      aria-label={
                        esTitular
                          ? "Volver a gestión de salas"
                          : "Volver a salas"
                      }
                    >
                      <LuArrowLeft aria-hidden="true" size={17} />
                      <span>{esTitular ? "Gestión" : "Salas"}</span>
                    </button>
                    <div className="chat-conversacion__titulo">
                      <h2 id={idTituloConversacion}>{salaActiva.nombre}</h2>
                      {salaActiva.descripcion && (
                        <p>{salaActiva.descripcion}</p>
                      )}
                    </div>
                    <button
                      ref={botonParticipantesRef}
                      className="chat-presencia__boton"
                      type="button"
                      onClick={() =>
                        setMostrarParticipantes((actual) => !actual)
                      }
                      aria-expanded={mostrarParticipantes}
                      aria-controls="chat-participantes-en-linea"
                      aria-label={
                        mostrarParticipantes
                          ? "Ocultar lista de participantes"
                          : "Ver lista de participantes"
                      }
                    >
                      <LuUsers aria-hidden="true" size={17} />
                      <span>Participantes</span>
                    </button>
                  </header>

                  {participantePrivado ? (
                    <section
                      className="chat-privado"
                      aria-label={`Chat privado con ${participantePrivado.nombre} ${participantePrivado.apellido}`}
                    >
                      <header className="chat-privado__encabezado">
                        <button
                          className="chat-boton chat-boton--secundario"
                          type="button"
                          onClick={volverAlChatGrupal}
                        >
                          <LuArrowLeft aria-hidden="true" size={17} />
                          <span>Volver al grupo</span>
                        </button>
                        <div>
                          <h3>
                            Privado con {participantePrivado.nombre}{" "}
                            {participantePrivado.apellido}
                          </h3>
                          <p>
                            {participantePrivado.representado_nombre
                              ? `Tutor/a por ${participantePrivado.representado_nombre} ${participantePrivado.representado_apellido}`
                              : participantePrivado.rol === "usuario"
                                ? "Administración"
                                : "Alumno/a"}
                          </p>
                        </div>
                      </header>

                      <div className="chat-privado__estado" role="status">
                        <p>
                          {chatPrivado?.bloqueadoPorMi
                            ? "Bloqueaste los mensajes privados de esta persona."
                            : chatPrivado?.bloqueadoPorOtro
                              ? "Esta persona bloqueó los mensajes privados."
                              : "Solo ustedes dos pueden ver este hilo."}
                        </p>
                        <button
                          className="chat-boton chat-boton--secundario"
                          type="button"
                          onClick={cambiarBloqueoPrivado}
                          disabled={
                            !conectado || enviandoPrivado || !chatPrivado
                          }
                        >
                          {chatPrivado?.bloqueadoPorMi ? (
                            <>
                              <LuLockOpen aria-hidden="true" size={16} />
                              <span>Desbloquear</span>
                            </>
                          ) : (
                            <>
                              <LuLock aria-hidden="true" size={16} />
                              <span>
                                {chatPrivado?.bloqueadoPorOtro
                                  ? "Bloquear también"
                                  : "Bloquear"}
                              </span>
                            </>
                          )}
                        </button>
                      </div>

                      {errorPrivado && chatPrivado && (
                        <div
                          className="chat-error chat-alerta chat-privado__error"
                          role="alert"
                        >
                          <LuCircleAlert aria-hidden="true" size={18} />
                          <p>{errorPrivado}</p>
                        </div>
                      )}
                      <div className="chat-privado__cuerpo">
                        {panelParticipantes}
                        <div
                          className="chat-mensajes chat-privado__mensajes"
                          ref={listaMensajesPrivadosRef}
                          role="log"
                          aria-live="polite"
                          aria-relevant="additions text"
                          aria-label={`Mensajes privados con ${participantePrivado.nombre} ${participantePrivado.apellido}`}
                          tabIndex={0}
                        >
                          <ListaMensajesChat
                            mensajes={mensajesPrivadosVista}
                            cargando={
                              cargandoPrivado || (!chatPrivado && !errorPrivado)
                            }
                            error={!chatPrivado ? errorPrivado : null}
                            onReintentar={
                              !chatPrivado && participantePrivado
                                ? () => abrirChatPrivado(participantePrivado)
                                : undefined
                            }
                            variante="privado"
                            textoCargando={
                              cargandoPrivado
                                ? "Cargando conversación privada…"
                                : "Preparando el chat privado…"
                            }
                            textoVacio="Todavía no hay mensajes. Iniciá la conversación privada."
                            textoError="No se pudo abrir el chat privado."
                          />
                        </div>
                      </div>

                      {avisoReconexion}
                      <CompositorChat
                        valor={borradorPrivado}
                        onCambiarValor={setBorradorPrivado}
                        onEnviar={enviarMensajePrivado}
                        deshabilitado={deshabilitadoPrivado}
                        enviando={enviandoPrivado}
                        placeholder={placeholderPrivado}
                        etiquetaCampo="Escribí un mensaje privado"
                        maxLength={2000}
                        textoAyudaAtajos="Enter envía · Shift+Enter agrega un salto de línea"
                      />
                    </section>
                  ) : (
                    <>
                      <div className="chat-conversacion__cuerpo">
                        {panelParticipantes}
                        <div
                          className="chat-mensajes"
                          ref={listaMensajesRef}
                          onScroll={alDesplazarMensajes}
                          role="log"
                          aria-live="polite"
                          aria-relevant="additions text"
                          aria-label={`Mensajes de la sala ${salaActiva.nombre}`}
                          tabIndex={0}
                        >
                          <ListaMensajesChat
                            mensajes={mensajesVista}
                            cargando={
                              cargandoHistorial && mensajes.length === 0
                            }
                            error={error}
                            onReintentar={reintentarHistorial}
                            variante="grupal"
                            textoCargando="Cargando historial…"
                            textoVacio="Esta sala está lista. Escribí el primer mensaje."
                            textoError="No se pudo cargar el historial."
                            hayAnteriores={Boolean(siguienteAntes)}
                            cargandoAnteriores={cargandoAnteriores}
                            onCargarAnteriores={cargarAnteriores}
                          />
                          <div aria-hidden="true" />
                        </div>
                      </div>

                      {avisoReconexion}
                      <CompositorChat
                        valor={borrador}
                        onCambiarValor={setBorrador}
                        onEnviar={enviarMensaje}
                        deshabilitado={!conectado}
                        enviando={enviando}
                        placeholder={
                          conectado ? "Escribí un mensaje…" : "Sin conexión…"
                        }
                        etiquetaCampo="Escribí un mensaje de texto"
                        maxLength={2000}
                        textoAyudaAtajos="Enter envía · Shift+Enter agrega un salto de línea"
                      />
                    </>
                  )}
                </>
              ) : (
                <div className="chat-conversacion__sin-seleccion">
                  <LuMessageCircle aria-hidden="true" size={30} />
                  <h2>Elegí una sala</h2>
                  <p>
                    Seleccioná una conversación para consultar el historial y
                    participar.
                  </p>
                </div>
              )}
            </section>
          </div>
        )
      )}
    </section>
  );
};
