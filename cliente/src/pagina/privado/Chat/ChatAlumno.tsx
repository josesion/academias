import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useReducer,
  useState,
  type FormEvent,
  type SetStateAction,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import {
  LuArrowDown,
  LuArrowLeft,
  LuChevronDown,
  LuCircleAlert,
  LuHash,
  LuLock,
  LuLockOpen,
  LuMegaphone,
  LuMessageCircle,
  LuPin,
  LuRefreshCw,
  LuUsers,
  LuWifiOff,
  LuX,
} from "react-icons/lu";
import {
  alternarReaccionChat,
  conectarChat,
  eliminarMensajeChat,
  enviarMensajeChat,
  fijarMensajeChat,
  listarCategoriasAlumno,
  listarFijadosChat,
  listarSilenciosChat,
  obtenerHiloChat,
  obtenerHistorialChat,
  quitarSilencioChat,
  silenciarAlumnoChat,
  type ChatCategoria,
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
import { useModalAccesible } from "../../../hooks/useModalAccesible";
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

/** Límite de la carga inicial de mensajes de sala e hilo. */
const LIMITE_MENSAJES_INICIAL = 10;
/** Límite de cada página de mensajes anteriores de sala e hilo. */
const LIMITE_MENSAJES_ANTERIORES = 20;
/** Distancia máxima al fondo (px) para considerar que el usuario lee al final. */
const UMBRAL_CERCA_DEL_FINAL = 100;
/** Consulta de viewport móvil usada por el layout y los paneles. */
const CONSULTA_VIEWPORT_MOVIL = "(max-width: 760px)";

/** Indica si el viewport actual está en el rango móvil del chat. */
const esViewportMovil = (): boolean =>
  typeof window !== "undefined" &&
  window.matchMedia(CONSULTA_VIEWPORT_MOVIL).matches;

/** Determina si un contenedor scrolleable está cerca de su final. */
const estaCercaDelFinal = (contenedor: HTMLElement | null): boolean =>
  !contenedor ||
  contenedor.scrollHeight -
    contenedor.scrollTop -
    contenedor.clientHeight <
    UMBRAL_CERCA_DEL_FINAL;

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

/** Une respuestas de hilo evitando duplicados y ordenadas por id. */
const unirMensajesHilo = (
  actuales: Omit<ChatMensaje, "id_chat_sala">[],
  nuevos: Omit<ChatMensaje, "id_chat_sala">[],
): Omit<ChatMensaje, "id_chat_sala">[] => {
  const porId = new Map<number, Omit<ChatMensaje, "id_chat_sala">>();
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
  reacciones: mensaje.reacciones,
  respuestas: mensaje.respuestas,
  esFijado: mensaje.es_fijado === 1,
  eliminado: mensaje.eliminado,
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
 * Mantiene actualizada una variable CSS (por defecto `--chat-alto-visible`)
 * con el alto visible real (`visualViewport` si existe o `window.innerHeight`
 * como fallback) para acompañar al teclado virtual en el chat y en el hilo.
 */
const useAltoVisibleChat = (
  contenedorRef: RefObject<HTMLElement | null>,
  variableCss = "--chat-alto-visible",
  altoMinimo = 280,
  activo = true,
) => {
  useEffect(() => {
    if (!activo) return;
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
        const alto = Math.max(altoMinimo, Math.round(altoVisible - top));
        nodo.style.setProperty(variableCss, `${alto}px`);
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
  }, [activo, altoMinimo, contenedorRef, variableCss]);
};

interface ChatPrivadoActivo extends ChatPrivadoAbierto {
  participante: ChatParticipanteEnLinea;
}

interface ChatAlumnoProps {
  salaTitular?: ChatSala;
  salasTitular?: ChatSala[];
  categoriasTitular?: ChatCategoria[];
  onVolverGestion?: () => void;
  onSeleccionarSalaTitular?: (sala: ChatSala) => void;
}

type EnvioChatFallido =
  | { tipo: "grupal"; salaId: number; contenido: string }
  | { tipo: "hilo"; salaId: number; mensajePadreId: number; contenido: string }
  | { tipo: "privado"; salaId: number; chatPrivadoId: number; contenido: string };

interface EnvioChatEnCurso {
  clave: string;
  confirmado: boolean;
}

/** Genera una clave estable para identificar un envío y su destino. */
const claveEnvioChat = (
  tipo: EnvioChatFallido["tipo"],
  salaId: number,
  contenido: string,
  destinoId?: number,
) => JSON.stringify([tipo, salaId, destinoId ?? null, contenido]);

/** Obtiene la clave de un aviso de envío para reconciliarlo con Socket.IO. */
const claveEnvioFallido = (envio: EnvioChatFallido | null) => {
  if (!envio) return null;
  const destinoId = envio.tipo === "hilo"
    ? envio.mensajePadreId
    : envio.tipo === "privado"
      ? envio.chatPrivadoId
      : undefined;
  return claveEnvioChat(envio.tipo, envio.salaId, envio.contenido, destinoId);
};

interface AvisoEnvioFallidoProps {
  enviando: boolean;
  onReintentar: () => void;
}

/** Informa un fallo real de envío y reintenta el mensaje pendiente. */
const AvisoEnvioFallido = ({ enviando, onReintentar }: AvisoEnvioFallidoProps) => (
  <div className="chat-error chat-alerta chat-lista-error" role="alert">
    <LuCircleAlert aria-hidden="true" size={18} />
    <p>No se pudo enviar el mensaje.</p>
    <button
      className="chat-boton chat-boton--secundario"
      type="button"
      onClick={onReintentar}
      disabled={enviando}
    >
      <LuRefreshCw aria-hidden="true" size={15} />
      <span>Reintentar</span>
    </button>
  </div>
);

export const ChatAlumno = ({
  salaTitular,
  salasTitular,
  categoriasTitular,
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
  const [esMovil, setEsMovil] = useState(esViewportMovil);
  const [estado, dispatch] = useReducer(
    chatAlumnoReducer,
    Boolean(salaTitular) && !esViewportMovil(),
    crearEstadoChatAlumno,
  );
  const [envioFallido, setEnvioFallido] = useState<EnvioChatFallido | null>(null);
  const [fijadosAbiertos, setFijadosAbiertos] = useState(() => !esViewportMovil());
  const [fijadoResaltadoId, setFijadoResaltadoId] = useState<number | null>(null);
  const [avisoFijado, setAvisoFijado] = useState<string | null>(null);
  const [siguienteAntesHilo, setSiguienteAntesHilo] = useState<number | null>(null);
  const [cargandoAnterioresHilo, setCargandoAnterioresHilo] = useState(false);
  const [errorHiloAnteriores, setErrorHiloAnteriores] = useState<string | null>(null);
  const [lejosDelFinal, setLejosDelFinal] = useState(false);
  const [nuevosMensajes, setNuevosMensajes] = useState(0);
  const [lejosDelFinalPrivado, setLejosDelFinalPrivado] = useState(false);
  const [nuevosPrivados, setNuevosPrivados] = useState(0);
  const [lejosDelFinalHilo, setLejosDelFinalHilo] = useState(false);
  const [nuevosHilo, setNuevosHilo] = useState(0);
  const enviosEnCursoRef = useRef(new Map<string, EnvioChatEnCurso>());
  /** Confirma o limpia el aviso al recibir la difusión del mensaje propio. */
  const confirmarEnvioDifundido = useCallback((envio: EnvioChatFallido) => {
    const clave = claveEnvioFallido(envio);
    const intento = enviosEnCursoRef.current.get(clave!);
    if (intento) intento.confirmado = true;
    setEnvioFallido((actual) => claveEnvioFallido(actual) === clave ? null : actual);
  }, []);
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
      setCategorias: establecer("categorias"),
      setCargandoSalas: establecer("cargandoSalas"),
      setSalaActiva: establecer("salaActiva"),
      setMensajes: establecer("mensajes"),
      setCargandoHistorial: establecer("cargandoHistorial"),
      setCargandoAnteriores: establecer("cargandoAnteriores"),
      setSiguienteAntes: establecer("siguienteAntes"),
      setHiloActivo: establecer("hiloActivo"),
      setMensajesHilo: establecer("mensajesHilo"),
      setCargandoHilo: establecer("cargandoHilo"),
      setBorradorHilo: establecer("borradorHilo"),
      setErrorHilo: establecer("errorHilo"),
      setFijados: establecer("fijados"),
      setCargandoFijados: establecer("cargandoFijados"),
      setSilencios: establecer("silencios"),
      setDniSilencio: establecer("dniSilencio"),
      setCargandoSilencios: establecer("cargandoSilencios"),
      setErrorModeracion: establecer("errorModeracion"),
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
    categorias,
    cargandoSalas,
    salaActiva,
    mensajes,
    cargandoHistorial,
    cargandoAnteriores,
    siguienteAntes,
    hiloActivo,
    mensajesHilo,
    cargandoHilo,
    borradorHilo,
    errorHilo,
    fijados,
    cargandoFijados,
    silencios,
    dniSilencio,
    cargandoSilencios,
    errorModeracion,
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
    setCategorias,
    setCargandoSalas,
    setSalaActiva,
    setMensajes,
    setCargandoHistorial,
    setCargandoAnteriores,
    setSiguienteAntes,
    setHiloActivo,
    setMensajesHilo,
    setCargandoHilo,
    setBorradorHilo,
    setErrorHilo,
    setFijados,
    setCargandoFijados,
    setSilencios,
    setDniSilencio,
    setCargandoSilencios,
    setErrorModeracion,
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
  const hiloActivoRef = useRef<ChatMensaje | null>(null);
  const solicitudIngresoRef = useRef(0);
  const solicitudHistorialRef = useRef(0);
  const solicitudPrivadaRef = useRef(0);
  const solicitudHiloRef = useRef(0);
  const solicitudFijadosRef = useRef(0);
  const solicitudSilenciosRef = useRef(0);
  const respuestasContadasRef = useRef(new Set<number>());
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
  const hiloAbierto = Boolean(hiloActivo);
  /** Cierra el hilo activo y cancela cualquier carga pendiente. */
  const cerrarHilo = () => {
    solicitudHiloRef.current += 1;
    setHiloActivo(null);
    setMensajesHilo([]);
    setErrorHilo(null);
    setEnvioFallido((actual) => actual?.tipo === "hilo" ? null : actual);
  };
  const { refDialog: refDialogoHilo } = useModalAccesible({
    abierto: hiloAbierto,
    onCerrar: cerrarHilo,
  });

  useEffect(() => {
    if (!hiloAbierto) return;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflowAnterior;
    };
  }, [hiloAbierto]);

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
  const gruposCanales = useMemo(() => {
    const grupos = categorias
      .filter((categoria) => categoria.activo === 1)
      .map((categoria) => ({
        id: categoria.id,
        nombre: categoria.nombre,
        orden: categoria.orden,
        canales: salasDelPanel.filter((sala) => sala.id_categoria === categoria.id),
      }))
      .filter((grupo) => grupo.canales.length > 0);
    const idsCategoria = new Set(grupos.map((grupo) => grupo.id));
    const sinCategoria = salasDelPanel.filter((sala) => !sala.id_categoria || !idsCategoria.has(sala.id_categoria));
    if (sinCategoria.length > 0) {
      grupos.push({
        id: 0,
        nombre: "Otros canales",
        orden: Number.MAX_SAFE_INTEGER,
        canales: sinCategoria,
      });
    }
    return grupos.sort((a, b) => a.orden - b.orden || a.id - b.id);
  }, [categorias, salasDelPanel]);

  salaActivaRef.current = salaActiva;
  contextoDniRef.current = dniAlumnoContexto;
  hiloActivoRef.current = hiloActivo;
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
        solicitudHiloRef.current += 1;
        setSalaActiva(null);
        setMensajes([]);
        setSiguienteAntes(null);
        setBorrador("");
        setHiloActivo(null);
        setMensajesHilo([]);
        setErrorHilo(null);
        setFijados([]);
        setSilencios([]);
      }
      if (salaTitular) {
        setSalas(salasTitular ?? [salaTitular]);
        setCategorias(categoriasTitular ?? []);
        setSalaActiva(salaTitular);
        setCargandoSalas(false);
        return;
      }
      try {
        const respuesta = await listarCategoriasAlumno(dniAlumnoContexto);
        if (respuesta.error) {
          setError(respuesta.message);
          setSalas([]);
          setCategorias([]);
          return;
        }
        setSalas(respuesta.data?.canales ?? []);
        setCategorias(respuesta.data?.categorias ?? []);
      } catch (errorDesconocido) {
        setError(
          errorDesconocido instanceof Error
            ? errorDesconocido.message
            : "No se pudieron cargar las salas.",
        );
        setSalas([]);
        setCategorias([]);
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
      setErrorHilo,
      setCategorias,
      setFijados,
      setHiloActivo,
      setMensajes,
      setMensajesHilo,
      setSalaActiva,
      setSalas,
      setSiguienteAntes,
      setSilencios,
      categoriasTitular,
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
      if (mensaje.es_propio && mensaje.id_mensaje_padre === null) {
        confirmarEnvioDifundido({
          tipo: "grupal",
          salaId: mensaje.id_chat_sala,
          contenido: mensaje.contenido,
        });
      }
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
    const alRecibirHilo = (mensaje: ChatMensaje) => {
      if (mensaje.id_chat_sala !== salaActivaRef.current?.id_chat_sala) return;
      if (mensaje.es_propio && mensaje.id_mensaje_padre !== null) {
        confirmarEnvioDifundido({
          tipo: "hilo",
          salaId: mensaje.id_chat_sala,
          mensajePadreId: mensaje.id_mensaje_padre,
          contenido: mensaje.contenido,
        });
      }
      if (!respuestasContadasRef.current.has(mensaje.id_chat_mensaje)) {
        respuestasContadasRef.current.add(mensaje.id_chat_mensaje);
        if (respuestasContadasRef.current.size > 1000) {
          const primera = respuestasContadasRef.current.values().next().value;
          if (primera !== undefined) respuestasContadasRef.current.delete(primera);
        }
        setMensajes((actuales) => actuales.map((actual) => actual.id_chat_mensaje === mensaje.id_mensaje_padre
          ? { ...actual, respuestas: actual.respuestas + 1 }
          : actual));
        setHiloActivo((actual) => actual?.id_chat_mensaje === mensaje.id_mensaje_padre
          ? { ...actual, respuestas: actual.respuestas + 1 }
          : actual);
      }
      setMensajesHilo((actuales) => {
        if (hiloActivoRef.current?.id_chat_mensaje !== mensaje.id_mensaje_padre
          || actuales.some((actual) => actual.id_chat_mensaje === mensaje.id_chat_mensaje)) return actuales;
        const { id_chat_sala: _idChatSala, ...mensajeHilo } = mensaje;
        void _idChatSala;
        return [...actuales, mensajeHilo].sort((a, b) => a.id_chat_mensaje - b.id_chat_mensaje);
      });
    };
    const alRecibirFijado = (estado: { id_chat_sala: number; id_chat_mensaje: number; es_fijado: boolean }) => {
      if (estado.id_chat_sala !== salaActivaRef.current?.id_chat_sala) return;
      setMensajes((actuales) => actuales.map((mensaje) => mensaje.id_chat_mensaje === estado.id_chat_mensaje
        ? { ...mensaje, es_fijado: estado.es_fijado ? 1 : 0 }
        : mensaje));
      setHiloActivo((actual) => actual?.id_chat_mensaje === estado.id_chat_mensaje
        ? { ...actual, es_fijado: estado.es_fijado ? 1 : 0 }
        : actual);
      void listarFijadosChat(estado.id_chat_sala, contextoDniRef.current).then((respuesta) => {
        if (!respuesta.error && salaActivaRef.current?.id_chat_sala === estado.id_chat_sala) {
          setFijados(respuesta.data ?? []);
        }
      });
    };
    const alRecibirReaccion = (estado: {
      id_chat_sala: number;
      id_mensaje: number;
      conteos: ChatMensaje["reacciones"];
    }) => {
      if (estado.id_chat_sala !== salaActivaRef.current?.id_chat_sala) return;
      setMensajes((actuales) => actuales.map((mensaje) => mensaje.id_chat_mensaje === estado.id_mensaje
        ? { ...mensaje, reacciones: estado.conteos }
        : mensaje));
      setMensajesHilo((actuales) => actuales.map((mensaje) => mensaje.id_chat_mensaje === estado.id_mensaje
        ? { ...mensaje, reacciones: estado.conteos }
        : mensaje));
      setHiloActivo((actual) => actual?.id_chat_mensaje === estado.id_mensaje
        ? { ...actual, reacciones: estado.conteos }
        : actual);
    };
    const alRecibirModeracion = (estado: {
      id_chat_sala: number;
      id_chat_mensaje?: number;
      fecha_borrado?: string;
      dni_alumno?: number;
    }) => {
      if (estado.id_chat_sala !== salaActivaRef.current?.id_chat_sala) return;
      if (esTitular && estado.dni_alumno) {
        void listarSilenciosChat(estado.id_chat_sala).then((respuesta) => {
          if (!respuesta.error && salaActivaRef.current?.id_chat_sala === estado.id_chat_sala) {
            setSilencios(respuesta.data ?? []);
          }
        });
      }
      if (estado.id_chat_mensaje) {
        const fechaBorrado = estado.fecha_borrado ?? null;
        setMensajes((actuales) => actuales.map((mensaje) => mensaje.id_chat_mensaje === estado.id_chat_mensaje
          ? { ...mensaje, contenido: "", eliminado: true, fecha_borrado: fechaBorrado, es_fijado: 0 }
          : mensaje));
        setMensajesHilo((actuales) => actuales.map((mensaje) => mensaje.id_chat_mensaje === estado.id_chat_mensaje
          ? { ...mensaje, contenido: "", eliminado: true, fecha_borrado: fechaBorrado, es_fijado: 0 }
          : mensaje));
        setHiloActivo((actual) => actual?.id_chat_mensaje === estado.id_chat_mensaje
          ? { ...actual, contenido: "", eliminado: true, fecha_borrado: fechaBorrado, es_fijado: 0 } as ChatMensaje
          : actual);
      }
      void listarFijadosChat(estado.id_chat_sala, contextoDniRef.current).then((respuesta) => {
        if (!respuesta.error && salaActivaRef.current?.id_chat_sala === estado.id_chat_sala) {
          setFijados(respuesta.data ?? []);
        }
      });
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
      if (mensaje.es_propio && salaId) {
        confirmarEnvioDifundido({
          tipo: "privado",
          salaId,
          chatPrivadoId: mensaje.id_chat_privado,
          contenido: mensaje.contenido,
        });
      }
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
    socket.on("chat:hilo", alRecibirHilo);
    socket.on("chat:fijado", alRecibirFijado);
    socket.on("chat:reaccion", alRecibirReaccion);
    socket.on("chat:moderacion", alRecibirModeracion);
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
      socket.off("chat:hilo", alRecibirHilo);
      socket.off("chat:fijado", alRecibirFijado);
      socket.off("chat:reaccion", alRecibirReaccion);
      socket.off("chat:moderacion", alRecibirModeracion);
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
    confirmarEnvioDifundido,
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
    setEnvioFallido(null);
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
    setMensajesHilo,
    setFijados,
    setHiloActivo,
    setMensajes,
    esTitular,
    setSilencios,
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

  /** Reintenta la carga de historial fallida conservando su cursor, si existe. */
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

  const cargarFijados = useCallback(async () => {
    const sala = salaActivaRef.current;
    if (!sala) return;
    const solicitud = ++solicitudFijadosRef.current;
    setCargandoFijados(true);
    try {
      const respuesta = await listarFijadosChat(sala.id_chat_sala, contextoDniRef.current);
      if (solicitudFijadosRef.current !== solicitud || salaActivaRef.current?.id_chat_sala !== sala.id_chat_sala) return;
      if (respuesta.error) {
        setError(respuesta.message);
        return;
      }
      setFijados(respuesta.data ?? []);
    } catch (errorDesconocido) {
      if (solicitudFijadosRef.current === solicitud) {
        setError(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudieron cargar los mensajes fijados.");
      }
    } finally {
      if (solicitudFijadosRef.current === solicitud) setCargandoFijados(false);
    }
  }, [setCargandoFijados, setError, setFijados]);

  const cargarSilencios = useCallback(async () => {
    const sala = salaActivaRef.current;
    if (!esTitular || !sala) {
      setSilencios([]);
      return;
    }
    const solicitud = ++solicitudSilenciosRef.current;
    setCargandoSilencios(true);
    setErrorModeracion(null);
    try {
      const respuesta = await listarSilenciosChat(sala.id_chat_sala);
      if (solicitudSilenciosRef.current !== solicitud || salaActivaRef.current?.id_chat_sala !== sala.id_chat_sala) return;
      if (respuesta.error) {
        setErrorModeracion(respuesta.message);
        return;
      }
      setSilencios(respuesta.data ?? []);
    } catch (errorDesconocido) {
      if (solicitudSilenciosRef.current === solicitud) {
        setErrorModeracion(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudieron cargar los silencios.");
      }
    } finally {
      if (solicitudSilenciosRef.current === solicitud) setCargandoSilencios(false);
    }
  }, [esTitular, setCargandoSilencios, setErrorModeracion, setSilencios]);

  const silenciarAlumno = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const sala = salaActiva;
    const dni = Number(dniSilencio.trim());
    if (!esTitular || !sala || !Number.isSafeInteger(dni) || dni <= 0) {
      setErrorModeracion("Ingresá un DNI válido para aplicar el silencio.");
      return;
    }
    setErrorModeracion(null);
    const respuesta = await silenciarAlumnoChat(sala.id_chat_sala, dni);
    if (respuesta.error) {
      setErrorModeracion(respuesta.message);
      return;
    }
    setDniSilencio("");
    await cargarSilencios();
  };

  const levantarSilencio = async (dni: number) => {
    const sala = salaActiva;
    if (!esTitular || !sala) return;
    setErrorModeracion(null);
    const respuesta = await quitarSilencioChat(sala.id_chat_sala, dni);
    if (respuesta.error) {
      setErrorModeracion(respuesta.message);
      return;
    }
    await cargarSilencios();
  };

  useEffect(() => {
    if (!salaActiva) {
      setFijados([]);
      return;
    }
    void cargarFijados();
    return () => { solicitudFijadosRef.current += 1; };
  }, [cargarFijados, salaActiva, setFijados]);

  useEffect(() => {
    if (!esTitular || !salaActiva) {
      setSilencios([]);
      return;
    }
    void cargarSilencios();
    return () => { solicitudSilenciosRef.current += 1; };
  }, [cargarSilencios, esTitular, salaActiva, setSilencios]);

  const enviarMensaje = async (contenidoFallido?: string) => {
    const contenido = (contenidoFallido ?? borrador).trim();
    const sala = salaActiva;
    if (!contenido || !sala || enviando) return;

    const envio: EnvioChatFallido = { tipo: "grupal", salaId: sala.id_chat_sala, contenido };
    const intento: EnvioChatEnCurso = {
      clave: claveEnvioFallido(envio)!,
      confirmado: false,
    };
    enviosEnCursoRef.current.set(intento.clave, intento);
    setEnviando(true);
    setError(null);
    setEnvioFallido(null);
    try {
      const respuesta = await enviarMensajeChat(sala.id_chat_sala, { contenido }, dniAlumnoContexto);
      if (respuesta.error) {
        if (!intento.confirmado) setEnvioFallido(envio);
        return;
      }
      if (respuesta.data) {
        setMensajes((actuales) => unirMensajes(actuales, [respuesta.data]));
      }
      if (borrador.trim() === contenido) setBorrador("");
    } catch {
      if (!intento.confirmado) setEnvioFallido(envio);
    } finally {
      if (enviosEnCursoRef.current.get(intento.clave) === intento) {
        enviosEnCursoRef.current.delete(intento.clave);
      }
      setEnviando(false);
    }
  };

  const abrirHilo = async (mensajeId: number) => {
    const sala = salaActiva;
    const padre = mensajes.find((mensaje) => mensaje.id_chat_mensaje === mensajeId);
    if (!sala || !padre) return;
    const solicitud = ++solicitudHiloRef.current;
    setHiloActivo(padre);
    setMensajesHilo([]);
    setCargandoHilo(true);
    setErrorHilo(null);
    setEnvioFallido(null);
    try {
      const respuesta = await obtenerHiloChat(sala.id_chat_sala, mensajeId, { dniAlumnoContexto });
      if (solicitudHiloRef.current !== solicitud || salaActivaRef.current?.id_chat_sala !== sala.id_chat_sala) return;
      if (respuesta.error || !respuesta.data) {
        setErrorHilo(respuesta.message ?? "No se pudo cargar el hilo.");
        return;
      }
      setHiloActivo({ ...padre, ...respuesta.data.padre, id_chat_sala: sala.id_chat_sala });
      setMensajesHilo(respuesta.data.mensajes);
    } catch (errorDesconocido) {
      if (solicitudHiloRef.current === solicitud) {
        setErrorHilo(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudo cargar el hilo.");
      }
    } finally {
      if (solicitudHiloRef.current === solicitud) setCargandoHilo(false);
    }
  };

  const enviarRespuestaHilo = async (contenidoFallido?: string) => {
    const sala = salaActiva;
    const padre = hiloActivo;
    const contenido = (contenidoFallido ?? borradorHilo).trim();
    if (!sala || !padre || !contenido || enviando || (!esTitular && sala.solo_lectura === 1)) return;
    const envio: EnvioChatFallido = {
      tipo: "hilo",
      salaId: sala.id_chat_sala,
      mensajePadreId: padre.id_chat_mensaje,
      contenido,
    };
    const intento: EnvioChatEnCurso = {
      clave: claveEnvioFallido(envio)!,
      confirmado: false,
    };
    enviosEnCursoRef.current.set(intento.clave, intento);
    setEnviando(true);
    setErrorHilo(null);
    setEnvioFallido(null);
    try {
      const respuesta = await enviarMensajeChat(
        sala.id_chat_sala,
        { contenido, id_mensaje_padre: padre.id_chat_mensaje },
        dniAlumnoContexto,
      );
      if (respuesta.error) {
        if (!intento.confirmado) setEnvioFallido(envio);
        return;
      }
      if (respuesta.data) {
        const { id_chat_sala: _idChatSala, ...mensajeHilo } = respuesta.data;
        void _idChatSala;
        const contarRespuesta = !respuestasContadasRef.current.has(respuesta.data.id_chat_mensaje);
        respuestasContadasRef.current.add(respuesta.data.id_chat_mensaje);
        if (respuestasContadasRef.current.size > 1000) {
          const primera = respuestasContadasRef.current.values().next().value;
          if (primera !== undefined) respuestasContadasRef.current.delete(primera);
        }
        setMensajesHilo((actuales) => actuales.some((actual) => actual.id_chat_mensaje === mensajeHilo.id_chat_mensaje)
          ? actuales
          : [...actuales, mensajeHilo].sort((a, b) => a.id_chat_mensaje - b.id_chat_mensaje));
        if (contarRespuesta) {
          setMensajes((actuales) => actuales.map((mensaje) => mensaje.id_chat_mensaje === padre.id_chat_mensaje
            ? { ...mensaje, respuestas: mensaje.respuestas + 1 }
            : mensaje));
          setHiloActivo((actual) => actual?.id_chat_mensaje === padre.id_chat_mensaje
            ? { ...actual, respuestas: actual.respuestas + 1 }
            : actual);
        }
      }
      if (borradorHilo.trim() === contenido) setBorradorHilo("");
    } catch {
      if (!intento.confirmado) setEnvioFallido(envio);
    } finally {
      if (enviosEnCursoRef.current.get(intento.clave) === intento) {
        enviosEnCursoRef.current.delete(intento.clave);
      }
      setEnviando(false);
    }
  };

  const reaccionarMensaje = async (mensajeId: number, emoji: string) => {
    const sala = salaActiva;
    if (!sala) return;
    try {
      const respuesta = await alternarReaccionChat(sala.id_chat_sala, mensajeId, emoji, dniAlumnoContexto);
      if (respuesta.error || !respuesta.data) {
        setError(respuesta.message ?? "No se pudo actualizar la reacción.");
        return;
      }
      setMensajes((actuales) => actuales.map((mensaje) => mensaje.id_chat_mensaje === mensajeId
        ? { ...mensaje, reacciones: respuesta.data!.conteos }
        : mensaje));
      setMensajesHilo((actuales) => actuales.map((mensaje) => mensaje.id_chat_mensaje === mensajeId
        ? { ...mensaje, reacciones: respuesta.data!.conteos }
        : mensaje));
      setHiloActivo((actual) => actual?.id_chat_mensaje === mensajeId
        ? { ...actual, reacciones: respuesta.data!.conteos }
        : actual);
    } catch (errorDesconocido) {
      setError(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudo actualizar la reacción.");
    }
  };

  const cambiarFijado = async (mensajeId: number, fijado: boolean) => {
    const sala = salaActiva;
    if (!esTitular || !sala) return;
    const respuesta = await fijarMensajeChat(sala.id_chat_sala, mensajeId, fijado);
    if (respuesta.error) {
      setError(respuesta.message);
      return;
    }
    setMensajes((actuales) => actuales.map((mensaje) => mensaje.id_chat_mensaje === mensajeId
      ? { ...mensaje, es_fijado: fijado ? 1 : 0 }
      : mensaje));
    setMensajesHilo((actuales) => actuales.map((mensaje) => mensaje.id_chat_mensaje === mensajeId
      ? { ...mensaje, es_fijado: fijado ? 1 : 0 }
      : mensaje));
    setHiloActivo((actual) => actual?.id_chat_mensaje === mensajeId
      ? { ...actual, es_fijado: fijado ? 1 : 0 }
      : actual);
    void cargarFijados();
  };

  const eliminarMensaje = async (mensajeId: number) => {
    const sala = salaActiva;
    if (!esTitular || !sala || !window.confirm("¿Eliminar este mensaje? Las respuestas se conservarán.")) return;
    const respuesta = await eliminarMensajeChat(sala.id_chat_sala, mensajeId);
    if (respuesta.error) {
      setError(respuesta.message);
      return;
    }
    const fechaBorrado = respuesta.data?.fecha_borrado ?? null;
    setMensajes((actuales) => actuales.map((mensaje) => mensaje.id_chat_mensaje === mensajeId
      ? { ...mensaje, contenido: "", eliminado: true, fecha_borrado: fechaBorrado, es_fijado: 0 }
      : mensaje));
    setMensajesHilo((actuales) => actuales.map((mensaje) => mensaje.id_chat_mensaje === mensajeId
      ? { ...mensaje, contenido: "", eliminado: true, fecha_borrado: fechaBorrado, es_fijado: 0 }
      : mensaje));
    setHiloActivo((actual) => actual?.id_chat_mensaje === mensajeId
      ? { ...actual, contenido: "", eliminado: true, fecha_borrado: fechaBorrado, es_fijado: 0 }
      : actual);
    void cargarFijados();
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
    setEnvioFallido(null);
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
    setEnvioFallido(null);
    setMostrarParticipantes(true);
  };

  const enviarMensajePrivado = (contenidoFallido?: string) => {
    const contenido = (contenidoFallido ?? borradorPrivado).trim();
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

    const envio: EnvioChatFallido = {
      tipo: "privado",
      salaId: sala.id_chat_sala,
      chatPrivadoId: privado.id_chat_privado,
      contenido,
    };
    const intento: EnvioChatEnCurso = {
      clave: claveEnvioFallido(envio)!,
      confirmado: false,
    };
    enviosEnCursoRef.current.set(intento.clave, intento);
    const solicitud = solicitudPrivadaRef.current;
    setEnviandoPrivado(true);
    setErrorPrivado(null);
    setEnvioFallido(null);
    socket.emit(
      "chat:privado:enviar",
      {
        salaId: sala.id_chat_sala,
        idChatPrivado: privado.id_chat_privado,
        contenido,
      },
      (respuesta) => {
        if (solicitudPrivadaRef.current !== solicitud) {
          if (enviosEnCursoRef.current.get(intento.clave) === intento) {
            enviosEnCursoRef.current.delete(intento.clave);
          }
          return;
        }
        if (respuesta.error) {
          if (!intento.confirmado) setEnvioFallido(envio);
        } else if (borradorPrivado.trim() === contenido) setBorradorPrivado("");
        if (enviosEnCursoRef.current.get(intento.clave) === intento) {
          enviosEnCursoRef.current.delete(intento.clave);
        }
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
    setEnvioFallido(null);
    setChatPrivado(null);
    setParticipantePrivado(null);
    const parametros = new URLSearchParams(searchParams);
    if (dni) parametros.set("dni_alumno", dni);
    else parametros.delete("dni_alumno");
    setSearchParams(parametros);
  };

  const salaSeleccionada = (sala: ChatSala) => {
    if (
      salaActiva?.id_chat_sala === sala.id_chat_sala &&
      !participantePrivado
    )
      return;
    solicitudIngresoRef.current += 1;
    solicitudHistorialRef.current += 1;
    solicitudPrivadaRef.current += 1;
    solicitudHiloRef.current += 1;
    setEnvioFallido(null);
    chatPrivadoRef.current = null;
    participantePrivadoRef.current = null;
    setChatPrivado(null);
    setParticipantePrivado(null);
    setMostrarParticipantes(true);
    setHiloActivo(null);
    setMensajesHilo([]);
    setBorradorHilo("");
    setErrorHilo(null);
    setFijados([]);
    setSilencios([]);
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
    solicitudHiloRef.current += 1;
    setEnvioFallido(null);
    chatPrivadoRef.current = null;
    participantePrivadoRef.current = null;
    setChatPrivado(null);
    setParticipantePrivado(null);
    setHiloActivo(null);
    setMensajesHilo([]);
    setErrorHilo(null);
    if (esTitular) onVolverGestion?.();
    else setSalaActiva(null);
  };

  const deshabilitadoPrivado =
    !conectado ||
    !chatPrivado ||
    Boolean(chatPrivado?.bloqueadoPorMi || chatPrivado?.bloqueadoPorOtro);
  const envioFallidoGrupal = envioFallido?.tipo === "grupal" &&
    envioFallido.salaId === salaActiva?.id_chat_sala &&
    !participantePrivado &&
    !hiloActivo
    ? envioFallido
    : null;
  const envioFallidoHilo = envioFallido?.tipo === "hilo" &&
    envioFallido.salaId === salaActiva?.id_chat_sala &&
    envioFallido.mensajePadreId === hiloActivo?.id_chat_mensaje
    ? envioFallido
    : null;
  const envioFallidoPrivado = envioFallido?.tipo === "privado" &&
    envioFallido.salaId === salaActiva?.id_chat_sala &&
    envioFallido.chatPrivadoId === chatPrivado?.id_chat_privado
    ? envioFallido
    : null;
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
      {esTitular && (
        <section className="chat-silencios" aria-labelledby="chat-silencios-titulo">
          <h3 id="chat-silencios-titulo">Silenciar en este canal</h3>
          <form onSubmit={silenciarAlumno}>
            <label htmlFor="chat-dni-silencio">DNI del alumno</label>
            <div className="chat-silencios__formulario">
              <input
                id="chat-dni-silencio"
                inputMode="numeric"
                pattern="[0-9]+"
                value={dniSilencio}
                onChange={(evento) => setDniSilencio(evento.target.value)}
                required
              />
              <button className="chat-boton chat-boton--secundario" disabled={cargandoSilencios} type="submit">
                Silenciar
              </button>
            </div>
          </form>
          {errorModeracion && <p className="chat-silencios__error" role="alert">{errorModeracion}</p>}
          {cargandoSilencios ? (
            <p className="chat-silencios__vacio" role="status">Cargando silencios…</p>
          ) : silencios.length === 0 ? (
            <p className="chat-silencios__vacio">No hay alumnos silenciados.</p>
          ) : (
            <ul className="chat-silencios__lista">
              {silencios.map((silencio) => (
                <li key={silencio.dni_alumno}>
                  <span>{silencio.nombre} {silencio.apellido}</span>
                  <button
                    className="chat-presencia__accion"
                    onClick={() => void levantarSilencio(silencio.dni_alumno)}
                    type="button"
                  >
                    Quitar silencio
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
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
                <div className="chat-categorias">
                  {gruposCanales.map((grupo) => (
                    <details className="chat-categoria" key={grupo.id} open>
                      <summary>
                        <span>{grupo.nombre}</span>
                        <span aria-label={`${grupo.canales.length} canales`}>{grupo.canales.length}</span>
                      </summary>
                      <ul className="chat-salas-alumno">
                  {grupo.canales.map((sala) => {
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
                              <span className="chat-sala-alumno__tipo" aria-label={sala.solo_lectura ? "Canal de anuncios" : "Canal de chat libre"}>
                                {sala.solo_lectura ? <LuMegaphone aria-hidden="true" size={14} /> : <LuHash aria-hidden="true" size={14} />}
                              </span>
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
                    </details>
                  ))}
                </div>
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
                      <div className="chat-conversacion__canal-titulo">
                        <h2 id={idTituloConversacion}>{salaActiva.nombre}</h2>
                        <span className="chat-conversacion__modo">
                          {salaActiva.solo_lectura === 1 ? <LuMegaphone aria-hidden="true" size={14} /> : <LuHash aria-hidden="true" size={14} />}
                          {salaActiva.solo_lectura === 1 ? "Anuncios" : "Chat libre"}
                        </span>
                      </div>
                      <p>{salaActiva.descripcion || salaActiva.categoria_nombre || "Canal de la escuela"}</p>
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

                  {fijados.length > 0 && (
                    <section className="chat-fijados" aria-label="Mensajes fijados">
                      <div className="chat-fijados__titulo">
                        <LuPin aria-hidden="true" size={16} />
                        <strong>Fijados</strong>
                        <span>{fijados.length}</span>
                      </div>
                      <ul>
                        {fijados.slice(0, 3).map((mensaje) => (
                          <li key={mensaje.id_chat_mensaje}>
                            <strong>{mensaje.emisor_nombre} {mensaje.emisor_apellido}</strong>
                            <span>{mensaje.contenido}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                  {cargandoFijados && (
                    <p className="chat-fijados__cargando" role="status">Cargando mensajes fijados…</p>
                  )}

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
                      {envioFallidoPrivado && (
                        <AvisoEnvioFallido
                          enviando={enviandoPrivado}
                          onReintentar={() => enviarMensajePrivado(envioFallidoPrivado.contenido)}
                        />
                      )}
                      <CompositorChat
                        valor={borradorPrivado}
                        onCambiarValor={(valor) => {
                          setBorradorPrivado(valor);
                          if (envioFallidoPrivado) setEnvioFallido(null);
                        }}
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
                            onReaccionar={(mensajeId, emoji) => void reaccionarMensaje(mensajeId, emoji)}
                            onResponder={(mensajeId) => void abrirHilo(mensajeId)}
                            onFijar={(mensajeId, fijado) => void cambiarFijado(mensajeId, fijado)}
                            onEliminar={(mensajeId) => void eliminarMensaje(mensajeId)}
                            soloTitular={esTitular}
                          />
                          <div aria-hidden="true" />
                        </div>
                      </div>

                      {hiloActivo && createPortal(
                        <div
                          className="chat-page--alumno chat-hilo-modal"
                          onClick={(evento) => {
                            if (evento.target === evento.currentTarget) cerrarHilo();
                          }}
                        >
                          <div
                            className="chat-hilo-panel"
                            ref={refDialogoHilo}
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby={`${idTituloConversacion}-hilo`}
                            aria-describedby={`${idTituloConversacion}-hilo-descripcion`}
                          >
                            <header className="chat-hilo-panel__encabezado">
                              <div>
                                <h2 id={`${idTituloConversacion}-hilo`}>Hilo de la sala</h2>
                                <p id={`${idTituloConversacion}-hilo-descripcion`}>
                                  Lo ven los participantes de esta sala · respuesta a {nombreVisibleEmisor(hiloActivo)}
                                </p>
                              </div>
                              <button
                                className="chat-icono-boton"
                                onClick={cerrarHilo}
                                type="button"
                                aria-label="Cerrar hilo"
                              >
                                <LuX aria-hidden="true" size={17} />
                              </button>
                            </header>
                            <div className="chat-hilo-panel__mensajes">
                              <ListaMensajesChat
                                mensajes={[
                                  hiloActivo,
                                  ...mensajesHilo.map((mensaje) => ({ ...mensaje, id_chat_sala: salaActiva.id_chat_sala })),
                                ].map(mensajeGrupalAVista)}
                                cargando={cargandoHilo}
                                error={errorHilo}
                                variante="grupal"
                                textoCargando="Cargando respuestas…"
                                textoVacio="Todavía no hay respuestas. Iniciá el hilo."
                                textoError="No se pudo cargar el hilo."
                                onReaccionar={(mensajeId, emoji) => void reaccionarMensaje(mensajeId, emoji)}
                                onFijar={(mensajeId, fijado) => void cambiarFijado(mensajeId, fijado)}
                                onEliminar={(mensajeId) => void eliminarMensaje(mensajeId)}
                                soloTitular={esTitular}
                              />
                            </div>
                            <CompositorChat
                              valor={borradorHilo}
                              onCambiarValor={(valor) => {
                                setBorradorHilo(valor);
                                if (envioFallidoHilo) setEnvioFallido(null);
                              }}
                              onEnviar={enviarRespuestaHilo}
                              deshabilitado={!esTitular && salaActiva.solo_lectura === 1}
                              enviando={enviando}
                              placeholder={!esTitular && salaActiva.solo_lectura === 1 ? "Canal de solo lectura" : "Responder en el hilo…"}
                              etiquetaCampo="Escribí una respuesta en el hilo"
                              maxLength={2000}
                              textoAyudaAtajos="Enter envía · Shift+Enter agrega un salto de línea"
                            />
                            {envioFallidoHilo && (
                              <AvisoEnvioFallido
                                enviando={enviando}
                                onReintentar={() => void enviarRespuestaHilo(envioFallidoHilo.contenido)}
                              />
                            )}
                          </div>
                        </div>,
                        document.body,
                      )}

                      {avisoReconexion}
                      {envioFallidoGrupal && (
                        <AvisoEnvioFallido
                          enviando={enviando}
                          onReintentar={() => void enviarMensaje(envioFallidoGrupal.contenido)}
                        />
                      )}
                      <CompositorChat
                        valor={borrador}
                        onCambiarValor={(valor) => {
                          setBorrador(valor);
                          if (envioFallidoGrupal) setEnvioFallido(null);
                        }}
                        onEnviar={enviarMensaje}
                        deshabilitado={!esTitular && salaActiva.solo_lectura === 1}
                        enviando={enviando}
                        placeholder={
                          !esTitular && salaActiva.solo_lectura === 1
                            ? "Canal de solo lectura"
                            : "Escribí un mensaje…"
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
