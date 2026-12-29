import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  LuCircleAlert,
  LuCopy,
  LuEllipsis,
  LuMessageCircle,
  LuPin,
  LuRefreshCw,
  LuReply,
  LuTrash2,
} from "react-icons/lu";
import {
  claveDiaMensajeChat,
  etiquetaDiaMensajeChat,
  horaMensajeChat,
  partesFechaMensajeChat,
} from "../../../utils/chat.fecha";

/** Vista presentacional de un mensaje del chat grupal o privado. */
export interface MensajeChatVista {
  id: number;
  contenido: string;
  fechaCreacion: string;
  nombreEmisor: string;
  esPropio: boolean;
  esAdministracion?: boolean;
  representadoNombre?: string | null;
  representadoApellido?: string | null;
  reacciones?: Array<{ emoji: string; cantidad: number; activa: boolean }>;
  respuestas?: number;
  esFijado?: boolean;
  eliminado?: boolean;
}

/** Mensajes consecutivos de un mismo emisor dentro de un mismo día. */
interface GrupoEmisorMensajes {
  claveEmisor: string;
  mensajes: MensajeChatVista[];
}

/** Sección de mensajes de un día (o del grupo sin fecha válida). */
interface GrupoDiaMensajes {
  claveDia: string;
  etiqueta: string;
  mostrarSeparador: boolean;
  grupos: GrupoEmisorMensajes[];
}

/** Props de `ListaMensajesChat`. */
export interface ListaMensajesChatProps {
  mensajes: MensajeChatVista[];
  cargando: boolean;
  error?: string | null;
  onReintentar?: () => void;
  variante: "grupal" | "privado";
  textoCargando: string;
  textoVacio: string;
  textoError?: string;
  hayAnteriores?: boolean;
  cargandoAnteriores?: boolean;
  onCargarAnteriores?: () => void;
  onReaccionar?: (mensajeId: number, emoji: string) => void;
  onResponder?: (mensajeId: number) => void;
  onFijar?: (mensajeId: number, fijado: boolean) => void;
  onEliminar?: (mensajeId: number) => void;
  onCopiar?: (mensaje: MensajeChatVista) => void | Promise<unknown>;
  soloTitular?: boolean;
  accionesDeshabilitadas?: boolean;
  mensajeResaltadoId?: number | null;
  claveConversacion?: string | number | null;
}

const MAX_DIFERENCIA_GRUPO_MS = 5 * 60 * 1000;

/** Devuelve una clave estable del emisor (rol incluido) para agrupar mensajes consecutivos. */
const claveEmisorMensaje = (mensaje: MensajeChatVista): string => {
  if (mensaje.esPropio) return "propio";
  return [
    mensaje.esAdministracion ? "administracion" : "alumno",
    mensaje.nombreEmisor,
    mensaje.representadoNombre ?? "",
    mensaje.representadoApellido ?? "",
  ].join("|");
};

/**
 * Convierte la fecha de creación en milisegundos de referencia local a partir
 * de sus partes numéricas, sin interpretar el string completo como fecha.
 */
const instanteMensaje = (fechaCreacion: string): number | null => {
  const partes = partesFechaMensajeChat(fechaCreacion);
  const tiempo = /(?:T|\s)(\d{2}):(\d{2})(?::(\d{2}))?/.exec(fechaCreacion);
  if (!tiempo) return null;
  const horas = Number(tiempo[1]);
  const minutos = Number(tiempo[2]);
  const segundos = tiempo[3] ? Number(tiempo[3]) : 0;
  if (horas > 23 || minutos > 59 || segundos > 59) return null;
  const base = partes ? Date.UTC(partes.anio, partes.mes - 1, partes.dia) : 0;
  return base + ((horas * 60 + minutos) * 60 + segundos) * 1000;
};

/**
 * Agrupa los mensajes en secciones por día y, dentro de cada día, en grupos
 * de mensajes consecutivos del mismo emisor separados por 5 minutos o menos.
 * Las fechas inválidas caen en un grupo sin separador visible.
 */
const agruparMensajes = (
  mensajes: MensajeChatVista[],
  ahora: Date = new Date(),
): GrupoDiaMensajes[] => {
  const dias: GrupoDiaMensajes[] = [];
  let diaActual: GrupoDiaMensajes | null = null;
  let grupoActual: GrupoEmisorMensajes | null = null;
  let claveEmisorAnterior = "";
  let claveDiaAnterior = "";
  let instanteAnterior: number | null = null;

  mensajes.forEach((mensaje) => {
    const claveDia = claveDiaMensajeChat(mensaje.fechaCreacion) ?? "sin-fecha";
    const etiquetaVisible = claveDia === "sin-fecha"
      ? ""
      : etiquetaDiaMensajeChat(mensaje.fechaCreacion, ahora);
    const mostrarSeparador = etiquetaVisible.length > 0;

    if (!diaActual || diaActual.claveDia !== claveDia) {
      diaActual = {
        claveDia,
        etiqueta: mostrarSeparador ? etiquetaVisible : "Sin fecha",
        mostrarSeparador,
        grupos: [],
      };
      dias.push(diaActual);
      grupoActual = null;
      claveEmisorAnterior = "";
      claveDiaAnterior = "";
      instanteAnterior = null;
    }

    const claveEmisor = claveEmisorMensaje(mensaje);
    const instante = instanteMensaje(mensaje.fechaCreacion);
    let mismoGrupo = Boolean(
      grupoActual
      && claveDiaAnterior === claveDia
      && claveEmisorAnterior === claveEmisor,
    );
    if (mismoGrupo) {
      if (instante !== null && instanteAnterior !== null) {
        const diferencia = instante - instanteAnterior;
        mismoGrupo = diferencia >= 0 && diferencia <= MAX_DIFERENCIA_GRUPO_MS;
      } else if (instante !== null || instanteAnterior !== null) {
        mismoGrupo = false;
      }
    }

    if (!mismoGrupo || !grupoActual) {
      grupoActual = { claveEmisor, mensajes: [] };
      diaActual.grupos.push(grupoActual);
    }
    grupoActual.mensajes.push(mensaje);
    claveEmisorAnterior = claveEmisor;
    claveDiaAnterior = claveDia;
    instanteAnterior = instante;
  });

  return dias;
};

/** Devuelve el valor `dateTime` seguro para `<time>` a partir de la fecha del mensaje. */
const fechaHoraIso = (fechaCreacion: string): string | undefined => (
  fechaCreacion ? fechaCreacion.replace(" ", "T") : undefined
);

/** Resalta menciones como texto, sin interpretar contenido como HTML. */
const contenidoConMenciones = (contenido: string) =>
  contenido.split(/(@todos\b|@[\p{L}\p{N}_.-]+)/giu).map((parte, indice) => (
    parte.startsWith("@")
      ? <span className={parte.toLowerCase() === "@todos" ? "chat-mencion chat-mencion--todos" : "chat-mencion"} key={`${parte}-${indice}`}>{parte}</span>
      : parte
  ));

/** Devuelve el foco al botón que abrió el menú de acciones del mensaje. */
const enfocarBotonMenu = (raiz: HTMLElement | null, mensajeId: number) => {
  requestAnimationFrame(() => {
    raiz
      ?.querySelector<HTMLButtonElement>(`[data-chat-menu-boton="${mensajeId}"]`)
      ?.focus();
  });
};

/**
 * Lista presentacional de mensajes del chat: separadores de día, agrupación
 * por emisor, burbujas propias/ajenas y estados de carga, vacío y error.
 */
export const ListaMensajesChat = ({
  mensajes,
  cargando,
  error,
  onReintentar,
  variante,
  textoCargando,
  textoVacio,
  textoError,
  hayAnteriores = false,
  cargandoAnteriores = false,
  onCargarAnteriores,
  onReaccionar,
  onResponder,
  onFijar,
  onEliminar,
  onCopiar,
  soloTitular = false,
  accionesDeshabilitadas = false,
  mensajeResaltadoId = null,
  claveConversacion = null,
}: ListaMensajesChatProps) => {
  const idBase = useId();
  const raizRef = useRef<HTMLDivElement>(null);
  const [menuAbiertoId, setMenuAbiertoId] = useState<number | null>(null);
  const dias = useMemo(() => agruparMensajes(mensajes), [mensajes]);
  const hayMensajes = mensajes.length > 0;
  const detalleError = error || textoError || "No se pudieron cargar los mensajes.";
  const mostrarAcciones = variante === "grupal" || Boolean(onCopiar);

  /** Cierra el menú abierto y, si corresponde, devuelve el foco a su botón. */
  const cerrarMenu = useCallback((devolverFoco = true) => {
    const mensajeId = menuAbiertoId;
    setMenuAbiertoId(null);
    if (devolverFoco && mensajeId !== null) {
      enfocarBotonMenu(raizRef.current, mensajeId);
    }
  }, [menuAbiertoId]);

  useEffect(() => {
    setMenuAbiertoId(null);
  }, [claveConversacion]);

  useEffect(() => {
    if (menuAbiertoId === null) return;

    const alPulsarFuera = (evento: Event) => {
      const objetivo = evento.target;
      if (!(objetivo instanceof Node)) return;
      const menu = raizRef.current?.querySelector(`[data-chat-menu="${menuAbiertoId}"]`);
      const boton = raizRef.current?.querySelector(`[data-chat-menu-boton="${menuAbiertoId}"]`);
      if (menu?.contains(objetivo) || boton?.contains(objetivo)) return;
      cerrarMenu();
    };

    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key !== "Escape") return;
      evento.preventDefault();
      evento.stopPropagation();
      cerrarMenu();
    };

    document.addEventListener("mousedown", alPulsarFuera);
    document.addEventListener("touchstart", alPulsarFuera);
    document.addEventListener("keydown", alTeclear, true);
    return () => {
      document.removeEventListener("mousedown", alPulsarFuera);
      document.removeEventListener("touchstart", alPulsarFuera);
      document.removeEventListener("keydown", alTeclear, true);
    };
  }, [menuAbiertoId, cerrarMenu]);

  return (
    <div
      className={`chat-lista-contenido chat-lista-contenido--${variante}`}
      ref={raizRef}
    >
      {hayAnteriores && onCargarAnteriores && (
        <button
          className="chat-cargar-anteriores"
          type="button"
          onClick={onCargarAnteriores}
          disabled={cargandoAnteriores}
        >
          {cargandoAnteriores ? "Cargando…" : "Cargar mensajes anteriores"}
        </button>
      )}

      {cargando && !hayMensajes ? (
        <div className="chat-esqueleto chat-esqueleto--mensajes" aria-busy="true" role="status">
          <span className="visually-hidden">{textoCargando}</span>
          <span className="chat-esqueleto__bloque chat-esqueleto__bloque--ajeno" aria-hidden="true" />
          <span className="chat-esqueleto__bloque chat-esqueleto__bloque--propio" aria-hidden="true" />
          <span className="chat-esqueleto__bloque chat-esqueleto__bloque--ajeno chat-esqueleto__bloque--corto" aria-hidden="true" />
        </div>
      ) : (
        <>
          {error && (
            <div className="chat-error chat-alerta chat-lista-error" role="alert">
              <LuCircleAlert aria-hidden="true" size={18} />
              <p>{detalleError}</p>
              {onReintentar && (
                <button className="chat-boton chat-boton--secundario" type="button" onClick={onReintentar}>
                  <LuRefreshCw aria-hidden="true" size={15} />
                  <span>Reintentar</span>
                </button>
              )}
            </div>
          )}

          {!hayMensajes && !error && (
            <div className="chat-lista-vacia">
              <LuMessageCircle aria-hidden="true" size={26} />
              <p>{textoVacio}</p>
            </div>
          )}

          {hayMensajes && (
            <div className="chat-dias">
              {dias.map((dia, indiceDia) => {
                const idSeparador = `${idBase}-dia-${indiceDia}`;
                return (
                  <section
                    className="chat-dia"
                    key={`${dia.claveDia}-${indiceDia}`}
                    aria-labelledby={idSeparador}
                  >
                    {dia.mostrarSeparador ? (
                      <h3 className="chat-dia__separador" id={idSeparador}>
                        <span>{dia.etiqueta}</span>
                      </h3>
                    ) : (
                      <h3 className="visually-hidden" id={idSeparador}>
                        {dia.etiqueta}
                      </h3>
                    )}
                    <ol className="chat-dia__mensajes">
                      {dia.grupos.flatMap((grupo) => grupo.mensajes.map((mensaje, indiceMensaje) => {
                        const esInicioGrupo = indiceMensaje === 0;
                        const representado = [mensaje.representadoNombre, mensaje.representadoApellido]
                          .filter(Boolean)
                          .join(" ");
                        const menuAbierto = menuAbiertoId === mensaje.id;
                        const reaccionActiva = (emoji: string) => Boolean(
                          mensaje.reacciones?.some((reaccion) => reaccion.emoji === emoji && reaccion.activa),
                        );
                        const ejecutarEnMenu = (accion: () => void) => {
                          accion();
                          cerrarMenu();
                        };
                        const etiquetaResponder = mensaje.respuestas
                          ? `Responder en hilo, ${mensaje.respuestas} respuestas`
                          : "Responder en hilo";
                        return (
                          <li
                            className={`chat-mensaje${mensaje.esPropio ? " chat-mensaje--propio" : ""}${esInicioGrupo ? " chat-mensaje--inicio-grupo" : ""}${mensajeResaltadoId === mensaje.id ? " chat-mensaje--resaltado" : ""}`}
                            data-chat-mensaje-id={mensaje.id > 0 ? mensaje.id : undefined}
                            key={mensaje.id}
                            tabIndex={mensaje.id > 0 ? -1 : undefined}
                          >
                            <div className={`chat-mensaje__emisor${esInicioGrupo ? "" : " chat-mensaje__emisor--continuacion"}`}>
                              {esInicioGrupo && (
                                <>
                                  <strong>{mensaje.nombreEmisor}</strong>
                                  {mensaje.esPropio && (
                                    <span className="chat-mensaje__etiqueta-propia">Vos</span>
                                  )}
                                  {representado && (
                                    <span className="chat-mensaje__representado">
                                      Participa por {representado}
                                    </span>
                                  )}
                                </>
                              )}
                              <time dateTime={fechaHoraIso(mensaje.fechaCreacion)}>
                                {horaMensajeChat(mensaje.fechaCreacion)}
                              </time>
                            </div>
                            <p>{mensaje.eliminado ? "Mensaje eliminado" : contenidoConMenciones(mensaje.contenido)}</p>
                            {mostrarAcciones && (
                              <>
                                <div className="chat-mensaje__acciones" aria-label="Acciones del mensaje">
                                  {variante === "grupal" && (mensaje.reacciones ?? []).map((reaccion) => (
                                    <button
                                      aria-label={`${reaccion.emoji}, ${reaccion.cantidad} reacciones`}
                                      aria-pressed={reaccion.activa}
                                      className={`chat-reaccion${reaccion.activa ? " chat-reaccion--activa" : ""}`}
                                      disabled={accionesDeshabilitadas || mensaje.eliminado}
                                      key={reaccion.emoji}
                                      onClick={() => onReaccionar?.(mensaje.id, reaccion.emoji)}
                                      type="button"
                                    >
                                      <span aria-hidden="true">{reaccion.emoji}</span>
                                      <span>{reaccion.cantidad}</span>
                                    </button>
                                  ))}
                                  {variante === "grupal" && (["👍", "❤️", "😂"] as const).map((emoji) => (
                                    <button
                                      aria-label={`Reaccionar con ${emoji}`}
                                      aria-pressed={reaccionActiva(emoji)}
                                      className="chat-reaccion-rapida chat-acciones-solo-escritorio"
                                      disabled={accionesDeshabilitadas || mensaje.eliminado}
                                      key={emoji}
                                      onClick={() => onReaccionar?.(mensaje.id, emoji)}
                                      type="button"
                                    >
                                      {emoji}
                                    </button>
                                  ))}
                                  {variante === "grupal" && onResponder && mensaje.id > 0 && (
                                    <button
                                      aria-label={etiquetaResponder}
                                      className="chat-mensaje__accion chat-mensaje__accion--responder"
                                      disabled={accionesDeshabilitadas}
                                      onClick={() => onResponder(mensaje.id)}
                                      type="button"
                                    >
                                      <LuReply aria-hidden="true" size={14} />
                                      <span className="chat-mensaje__accion-texto">
                                        Responder en hilo{mensaje.respuestas ? ` · ${mensaje.respuestas}` : ""}
                                      </span>
                                      {mensaje.respuestas ? (
                                        <span className="chat-mensaje__accion-contador" aria-hidden="true">
                                          {mensaje.respuestas}
                                        </span>
                                      ) : null}
                                    </button>
                                  )}
                                  {variante === "grupal" && soloTitular && onFijar && !mensaje.eliminado && (
                                    <button
                                      className="chat-mensaje__accion chat-acciones-solo-escritorio"
                                      disabled={accionesDeshabilitadas}
                                      onClick={() => onFijar(mensaje.id, !mensaje.esFijado)}
                                      type="button"
                                    >
                                      <LuPin aria-hidden="true" size={14} />
                                      <span>{mensaje.esFijado ? "Quitar fijado" : "Fijar"}</span>
                                    </button>
                                  )}
                                  {variante === "grupal" && soloTitular && onEliminar && !mensaje.eliminado && (
                                    <button
                                      className="chat-mensaje__accion chat-mensaje__accion--peligro chat-acciones-solo-escritorio"
                                      disabled={accionesDeshabilitadas}
                                      onClick={() => onEliminar(mensaje.id)}
                                      type="button"
                                    >
                                      <LuTrash2 aria-hidden="true" size={14} />
                                      <span>Eliminar</span>
                                    </button>
                                  )}
                                  {onCopiar && !mensaje.eliminado && (
                                    <button
                                      className="chat-mensaje__accion chat-acciones-solo-escritorio"
                                      onClick={() => void onCopiar(mensaje)}
                                      type="button"
                                    >
                                      <LuCopy aria-hidden="true" size={14} />
                                      <span>Copiar mensaje</span>
                                    </button>
                                  )}
                                  {mensaje.id > 0 && (
                                    <button
                                      aria-controls={`${idBase}-menu-${mensaje.id}`}
                                      aria-expanded={menuAbierto}
                                      aria-haspopup="menu"
                                      aria-label="Más acciones del mensaje"
                                      className="chat-mensaje__mas-acciones chat-acciones-solo-movil"
                                      data-chat-menu-boton={mensaje.id}
                                      onClick={() => setMenuAbiertoId((actual) => (
                                        actual === mensaje.id ? null : mensaje.id
                                      ))}
                                      type="button"
                                    >
                                      <LuEllipsis aria-hidden="true" size={18} />
                                    </button>
                                  )}
                                </div>
                                {menuAbierto && (
                                  <div
                                    aria-label="Más acciones del mensaje"
                                    className="chat-menu-acciones"
                                    data-chat-menu={mensaje.id}
                                    id={`${idBase}-menu-${mensaje.id}`}
                                    role="menu"
                                  >
                                    {variante === "grupal" && (
                                    <div
                                      aria-label="Reacciones rápidas"
                                      className="chat-menu-acciones__reacciones"
                                      role="group"
                                    >
                                      {(["👍", "❤️", "😂"] as const).map((emoji) => (
                                        <button
                                          aria-checked={reaccionActiva(emoji)}
                                          aria-label={`Reaccionar con ${emoji}`}
                                          className="chat-menu-acciones__item chat-menu-acciones__reaccion"
                                          disabled={accionesDeshabilitadas || mensaje.eliminado}
                                          key={emoji}
                                          onClick={() => ejecutarEnMenu(() => onReaccionar?.(mensaje.id, emoji))}
                                          role="menuitemcheckbox"
                                          type="button"
                                        >
                                          <span aria-hidden="true">{emoji}</span>
                                        </button>
                                      ))}
                                    </div>
                                    )}
                                    {variante === "grupal" && soloTitular && onFijar && !mensaje.eliminado && (
                                      <button
                                        aria-checked={Boolean(mensaje.esFijado)}
                                        className="chat-menu-acciones__item"
                                        disabled={accionesDeshabilitadas}
                                        onClick={() => ejecutarEnMenu(() => onFijar(mensaje.id, !mensaje.esFijado))}
                                        role="menuitemcheckbox"
                                        type="button"
                                      >
                                        <LuPin aria-hidden="true" size={16} />
                                        <span>{mensaje.esFijado ? "Quitar fijado" : "Fijar mensaje"}</span>
                                      </button>
                                    )}
                                    {onCopiar && !mensaje.eliminado && (
                                      <button
                                        className="chat-menu-acciones__item"
                                        onClick={() => ejecutarEnMenu(() => void onCopiar(mensaje))}
                                        role="menuitem"
                                        type="button"
                                      >
                                        <LuCopy aria-hidden="true" size={16} />
                                        <span>Copiar mensaje</span>
                                      </button>
                                    )}
                                    {variante === "grupal" && soloTitular && onEliminar && !mensaje.eliminado && (
                                      <button
                                        className="chat-menu-acciones__item chat-menu-acciones__item--peligro"
                                        disabled={accionesDeshabilitadas}
                                        onClick={() => ejecutarEnMenu(() => onEliminar(mensaje.id))}
                                        role="menuitem"
                                        type="button"
                                      >
                                        <LuTrash2 aria-hidden="true" size={16} />
                                        <span>Eliminar mensaje</span>
                                      </button>
                                    )}
                                  </div>
                                )}
                              </>
                            )}
                          </li>
                        );
                      }))}
                    </ol>
                  </section>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
