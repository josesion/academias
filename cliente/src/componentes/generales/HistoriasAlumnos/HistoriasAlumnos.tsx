import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import { LuImageOff, LuX } from "react-icons/lu";

import { useModalAccesible } from "../../../hooks/useModalAccesible";
import "./historias_alumnos.css";

/**
 * Datos mínimos que necesita una historia para dibujarse.
 *
 * Es una interfaz local a propósito: no se importa `Flayer` del carrusel
 * (`CarruselFlayers.tsx`) para no acoplar este componente a una pieza que en
 * `/alumno_principal` ya no se renderiza. `FlayerDataResult` de las métricas
 * del alumno es estructuralmente compatible con esta forma.
 */
export interface FlayerHistoria {
  id_flayer: number;
  id_escuela: number;
  titulo: string;
  descripcion: string;
  imagen_url: string;
}

/**
 * Datos mínimos de una escuela para resolver el nombre de la academia de una
 * historia (`id_escuela → razon_social`).
 */
export interface EscuelaHistoria {
  id_escuela: number;
  razon_social: string;
}

interface HistoriasAlumnosProps {
  /** Flyers de las academias del alumno, en el orden en que llegan. */
  flayers: FlayerHistoria[] | null;
  /** Escuelas del alumno ya cargadas por la página (para nombrar la academia). */
  escuelas: EscuelaHistoria[] | null;
  /** `state.carga.metricas` de la página: mientras es `true` se muestra el esqueleto. */
  cargando?: boolean;
}

/** Duración del auto-avance de cada historia. */
const DURACION_HISTORIA_MS = 5000;

/** Ventana mínima entre dos navegaciones por toque/tecla (absorbe dobles clics). */
const ESPERA_ENTRE_NAVEGACIONES_MS = 350;

/** Consulta de accesibilidad que apaga el auto-avance y las transiciones. */
const CONSULTA_MOVIMIENTO_REDUCIDO = "(prefers-reduced-motion: reduce)";

/** Clase que bloquea el scroll del `body` mientras el visor está abierto. */
const CLASE_BODY_BLOQUEADO = "historias_visor_abierto";

/**
 * Indica si una URL de imagen se puede usar en un `<img>`.
 *
 * Se descartan `null`, `undefined`, cadenas vacías y cadenas con solo espacios
 * para no renderizar imágenes rotas.
 *
 * @param url - Valor crudo de `imagen_url`.
 * @returns `true` si hay una URL con contenido.
 */
const tieneImagenUsable = (url: string | null | undefined): boolean =>
  typeof url === "string" && url.trim().length > 0;

/**
 * Devuelve la etiqueta visible de una historia.
 *
 * @param historia - Historia a etiquetar.
 * @returns El título recortado o `"Novedad"` si viene vacío.
 */
const etiquetaDeHistoria = (historia: FlayerHistoria): string => {
  const titulo = historia.titulo?.trim();
  return titulo ? titulo : "Novedad";
};

/**
 * Arma el índice `id_escuela → razon_social` para nombrar la academia de cada
 * historia. Se recortan los espacios y se descartan nombres vacíos: si una
 * escuela no tiene nombre, no se inventa texto.
 *
 * @param escuelas - Escuelas del alumno recibidas por props.
 * @returns Mapa de nombres indexado por `id_escuela`.
 */
const construirMapaEscuelas = (
  escuelas: EscuelaHistoria[] | null,
): Map<number, string> => {
  const mapa = new Map<number, string>();
  for (const escuela of escuelas ?? []) {
    const nombre = escuela.razon_social?.trim();
    if (nombre) mapa.set(escuela.id_escuela, nombre);
  }
  return mapa;
};

/**
 * Devuelve la descripción visible de una historia.
 *
 * @param historia - Historia a describir.
 * @returns La descripción recortada o cadena vacía.
 */
const descripcionDeHistoria = (historia: FlayerHistoria): string =>
  historia.descripcion?.trim() ?? "";

/**
 * Lee la preferencia `prefers-reduced-motion: reduce` y la mantiene al día.
 *
 * @returns `true` cuando el usuario pidió reducir el movimiento.
 */
const useMovimientoReducido = (): boolean => {
  const [reducido, setReducido] = useState<boolean>(() =>
    typeof window === "undefined"
      ? false
      : window.matchMedia(CONSULTA_MOVIMIENTO_REDUCIDO).matches,
  );

  useEffect(() => {
    const consulta = window.matchMedia(CONSULTA_MOVIMIENTO_REDUCIDO);
    const alCambiar = (evento: MediaQueryListEvent) => setReducido(evento.matches);
    consulta.addEventListener("change", alCambiar);
    return () => consulta.removeEventListener("change", alCambiar);
  }, []);

  return reducido;
};

interface BurbujaHistoriaProps {
  historia: FlayerHistoria;
  indice: number;
  /** Nombre de la academia resuelto o `null` si no se conoce. */
  escuela: string | null;
  /** `true` cuando la imagen ya falló al cargar. */
  imagenFallida: boolean;
  onAbrir: (indice: number) => void;
  onErrorImagen: (idFlayer: number) => void;
}

/**
 * Burbuja circular de una historia dentro de la fila horizontal.
 *
 * Debajo del círculo muestra el nombre de la academia (si se conoce). El
 * título del flyer sigue en el `title` nativo y en el `aria-label`.
 * Si la URL viene vacía o la imagen falla, dibuja el ícono de respaldo sin
 * reintentar la carga (el fallo se recuerda en el componente padre).
 */
const BurbujaHistoria = ({
  historia,
  indice,
  escuela,
  imagenFallida,
  onAbrir,
  onErrorImagen,
}: BurbujaHistoriaProps) => {
  const etiqueta = etiquetaDeHistoria(historia);
  const sinImagen = imagenFallida || !tieneImagenUsable(historia.imagen_url);
  const etiquetaAccesible = escuela
    ? `Ver historia de ${escuela}: ${etiqueta}`
    : `Ver historia: ${etiqueta}`;

  return (
    <button
      type="button"
      className="historias_burbuja"
      onClick={() => onAbrir(indice)}
      aria-label={etiquetaAccesible}
      title={etiqueta}
    >
      <span className="historias_burbuja_marco">
        {sinImagen ? (
          <span className="historias_burbuja_fallback" aria-hidden="true">
            <LuImageOff size={22} />
          </span>
        ) : (
          <img
            className="historias_burbuja_imagen"
            src={historia.imagen_url}
            alt=""
            loading="eager"
            decoding="async"
            onError={() => onErrorImagen(historia.id_flayer)}
          />
        )}
      </span>
      {escuela && <span className="historias_burbuja_etiqueta">{escuela}</span>}
    </button>
  );
};

/**
 * Fila de historias de los flyers de las academias del alumno (spec 059).
 *
 * Componente presentacional: no consulta datos por su cuenta, no usa
 * servicios ni contexto de datos. Recibe los flyers ya cargados por la página
 * y absorbe los estados de carga, lista vacía e imagen rota.
 *
 * Al tocar una burbuja abre un visor overlay (portal a `document.body`) tipo
 * Instagram: una barra de progreso por historia, auto-avance de 5 s, tap en la
 * mitad derecha para avanzar y en la izquierda para retroceder, cierre con la
 * X, con `Escape` y al terminar la última. En escritorio (≥ 768 px) la historia
 * activa queda centrada y las vecinas asoman atenuadas a los costados; en
 * celular se ve solo la activa.
 *
 * La accesibilidad del diálogo (foco inicial, trampa de foco, `Escape` y
 * devolución del foco a la burbuja de origen) la aporta `useModalAccesible`.
 * Las vecinas son decorativas (`aria-hidden`, sin controles) para que la
 * trampa de foco quede siempre dentro de la historia activa.
 *
 * El nombre de la academia se resuelve cruzando `flayer.id_escuela` contra
 * `escuelas` con un `Map`: se muestra bajo cada burbuja y en el encabezado de
 * la historia activa del visor. Si la escuela no se conoce no se inventa texto.
 */
export const HistoriasAlumnos = ({
  flayers,
  escuelas,
  cargando = false,
}: HistoriasAlumnosProps) => {
  const historias = useMemo(() => flayers ?? [], [flayers]);
  const total = historias.length;
  const mapaEscuelas = useMemo(() => construirMapaEscuelas(escuelas), [escuelas]);

  const [indiceAbierto, setIndiceAbierto] = useState<number | null>(null);
  const [progreso, setProgreso] = useState(0);
  /** Contador que fuerza reejecutar el efecto de auto-avance al reiniciar la barra. */
  const [reiniciosProgreso, setReiniciosProgreso] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [imagenesFallidas, setImagenesFallidas] = useState<Record<number, boolean>>({});

  const progresoRef = useRef(0);
  const ultimaNavegacionRef = useRef(0);
  const indiceAnteriorRef = useRef<number | null>(null);

  const movimientoReducido = useMovimientoReducido();

  /**
   * Resuelve el nombre de la academia de una historia.
   *
   * @param idEscuela - `id_escuela` del flyer.
   * @returns Nombre recortado o `null` si la escuela no está o no tiene nombre.
   */
  const nombreDeEscuela = useCallback(
    (idEscuela: number): string | null => {
      if (typeof idEscuela !== "number") return null;
      return mapaEscuelas.get(idEscuela) ?? null;
    },
    [mapaEscuelas],
  );

  const indiceActivo =
    indiceAbierto !== null && total > 0 ? Math.min(indiceAbierto, total - 1) : null;
  const visorAbierto = indiceActivo !== null;
  const indiceBase = indiceActivo ?? 0;
  const historiaActiva = indiceActivo !== null ? historias[indiceActivo] : null;
  const escuelaActiva = historiaActiva ? nombreDeEscuela(historiaActiva.id_escuela) : null;

  /**
   * Vuelve la barra de la historia activa a 0 (estado y ref del temporizador).
   * El contador de reinicios reejecuta el efecto del auto-avance aunque el
   * índice activo no cambie (p. ej. retroceder en la primera historia).
   */
  const reiniciarProgreso = useCallback(() => {
    progresoRef.current = 0;
    setProgreso(0);
    setReiniciosProgreso((previo) => previo + 1);
  }, []);

  /** Cierra el visor y deja el estado listo para la próxima apertura. */
  const cerrarVisor = useCallback(() => {
    setIndiceAbierto(null);
    setPausado(false);
    reiniciarProgreso();
  }, [reiniciarProgreso]);

  /**
   * Abre el visor en la historia indicada.
   *
   * Sella el instante de apertura en `ultimaNavegacionRef`: el segundo clic/tap
   * de un doble clic cae sobre la zona de tap recién montada y, sin este sello,
   * avanzaría una historia.
   *
   * @param indice - Índice 0-based de la burbuja tocada.
   */
  const abrirVisor = useCallback(
    (indice: number) => {
      setIndiceAbierto(indice);
      setPausado(false);
      reiniciarProgreso();
      ultimaNavegacionRef.current = Date.now();
    },
    [reiniciarProgreso],
  );

  /** Avanza a la historia siguiente; en la última, cierra el visor. */
  const avanzarHistoria = useCallback(() => {
    if (indiceActivo === null) return;
    if (indiceActivo >= total - 1) {
      cerrarVisor();
      return;
    }
    reiniciarProgreso();
    setIndiceAbierto(indiceActivo + 1);
  }, [indiceActivo, total, cerrarVisor, reiniciarProgreso]);

  /** Retrocede a la historia anterior; en la primera, reinicia el progreso. */
  const retrocederHistoria = useCallback(() => {
    if (indiceActivo === null) return;
    reiniciarProgreso();
    setIndiceAbierto(Math.max(0, indiceActivo - 1));
  }, [indiceActivo, reiniciarProgreso]);

  /**
   * Navega por toque o teclado con una ventana mínima entre acciones, para que
   * un doble clic rápido no saltee dos historias.
   *
   * @param direccion - `1` avanza, `-1` retrocede.
   */
  const navegarPorToque = useCallback(
    (direccion: 1 | -1) => {
      const ahora = Date.now();
      if (ahora - ultimaNavegacionRef.current < ESPERA_ENTRE_NAVEGACIONES_MS) return;
      ultimaNavegacionRef.current = ahora;
      if (direccion === 1) avanzarHistoria();
      else retrocederHistoria();
    },
    [avanzarHistoria, retrocederHistoria],
  );

  /** Pausa el auto-avance mientras el puntero está presionado. */
  const pausarAvance = useCallback(() => setPausado(true), []);

  /** Reanuda el auto-avance al soltar o cancelar el puntero. */
  const reanudarAvance = useCallback(() => setPausado(false), []);

  /**
   * Recuerda que la imagen de un flyer falló, sin volver a intentar la carga.
   *
   * @param idFlayer - Identificador del flyer roto.
   */
  const marcarImagenFallida = useCallback((idFlayer: number) => {
    setImagenesFallidas((previo) =>
      previo[idFlayer] ? previo : { ...previo, [idFlayer]: true },
    );
  }, []);

  const { refDialog } = useModalAccesible({
    abierto: visorAbierto,
    onCerrar: cerrarVisor,
  });

  // Auto-avance: requestAnimationFrame sobre la historia activa. Con movimiento
  // reducido no corre; con el puntero presionado se frena y retoma donde estaba.
  useEffect(() => {
    if (!visorAbierto || movimientoReducido || pausado) return;

    const inicio = performance.now() - progresoRef.current * DURACION_HISTORIA_MS;
    let frame = 0;

    const paso = (ahora: number) => {
      const avance = Math.min(1, (ahora - inicio) / DURACION_HISTORIA_MS);
      progresoRef.current = avance;
      setProgreso(avance);
      if (avance >= 1) {
        avanzarHistoria();
        return;
      }
      frame = window.requestAnimationFrame(paso);
    };

    frame = window.requestAnimationFrame(paso);
    return () => window.cancelAnimationFrame(frame);
  }, [visorAbierto, movimientoReducido, pausado, avanzarHistoria, reiniciosProgreso]);

  // Flechas del teclado: `Escape` lo resuelve `useModalAccesible`.
  useEffect(() => {
    if (!visorAbierto) return;

    const alPresionarTecla = (evento: KeyboardEvent) => {
      if (evento.key === "ArrowRight") {
        evento.preventDefault();
        navegarPorToque(1);
      } else if (evento.key === "ArrowLeft") {
        evento.preventDefault();
        navegarPorToque(-1);
      }
    };

    document.addEventListener("keydown", alPresionarTecla);
    return () => document.removeEventListener("keydown", alPresionarTecla);
  }, [visorAbierto, navegarPorToque]);

  // Bloqueo del scroll del body mientras el visor está montado.
  useEffect(() => {
    if (!visorAbierto) return;
    document.body.classList.add(CLASE_BODY_BLOQUEADO);
    return () => document.body.classList.remove(CLASE_BODY_BLOQUEADO);
  }, [visorAbierto]);

  // Al cambiar de historia los controles del slide anterior se desmontan y el
  // foco cae al `body`. Se enfoca el primer control focusable de la historia
  // activa (la X) para que `useModalAccesible` lo tenga en su lista y la
  // trampa de foco siga cerrando por ambos lados (`Tab` y `Shift+Tab`).
  useEffect(() => {
    const anterior = indiceAnteriorRef.current;
    indiceAnteriorRef.current = indiceActivo;

    if (!visorAbierto || anterior === null || anterior === indiceActivo) return;

    const dialogo = refDialog.current;
    if (!dialogo) return;

    const primerControl = dialogo.querySelector<HTMLElement>(".historias_visor_cerrar");
    primerControl?.focus();
  }, [indiceActivo, visorAbierto, refDialog]);

  const esqueleto = (
    <div className="historias_cargando" role="status" aria-busy="true">
      <span className="historias_visualmente_oculto">Cargando historias…</span>
      <ul className="historias_fila" aria-hidden="true">
        {Array.from({ length: 5 }, (_, indice) => (
          <li className="historias_item" key={`esqueleto-${indice}`}>
            <span className="historias_esqueleto_burbuja" />
            <span className="historias_esqueleto_etiqueta" />
          </li>
        ))}
      </ul>
    </div>
  );

  const vacio = (
    <div className="historias_vacio" role="status" aria-label="Sin novedades disponibles">
      <div className="historias_vacio_icono" aria-hidden="true">
        <LuImageOff size={18} />
      </div>
      <div className="historias_vacio_info">
        <span className="historias_vacio_titulo">Sin novedades</span>
        <span className="historias_vacio_sub">Las academias aún no publicaron flyers</span>
      </div>
    </div>
  );

  const fila = (
    <ul className="historias_fila" aria-label="Historias de tus academias">
      {historias.map((historia, indice) => (
        <li className="historias_item" key={`${historia.id_flayer}-${indice}`}>
          <BurbujaHistoria
            historia={historia}
            indice={indice}
            escuela={nombreDeEscuela(historia.id_escuela)}
            imagenFallida={Boolean(imagenesFallidas[historia.id_flayer])}
            onAbrir={abrirVisor}
            onErrorImagen={marcarImagenFallida}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <div className="historias_contenedor">
        {cargando ? esqueleto : total === 0 ? vacio : fila}
      </div>

      {visorAbierto &&
        historiaActiva &&
        createPortal(
          <div className="historias_visor">
            <div
              ref={refDialog}
              className="historias_visor_dialogo"
              role="dialog"
              aria-modal="true"
              aria-labelledby={
                escuelaActiva
                  ? "historias-visor-escuela historias-visor-titulo"
                  : "historias-visor-titulo"
              }
              tabIndex={-1}
            >
              <div className="historias_visor_viewport">
                <div
                  className="historias_visor_pista"
                  style={{ "--historias_indice_activo": indiceBase } as CSSProperties}
                >
                  {historias.map((historia, indice) => {
                    const esActiva = indice === indiceBase;
                    const etiqueta = etiquetaDeHistoria(historia);
                    const descripcion = descripcionDeHistoria(historia);
                    const escuela = esActiva ? nombreDeEscuela(historia.id_escuela) : null;
                    const sinImagen =
                      Boolean(imagenesFallidas[historia.id_flayer]) ||
                      !tieneImagenUsable(historia.imagen_url);

                    return (
                      <div
                        key={`${historia.id_flayer}-${indice}`}
                        className={`historias_visor_slide${
                          esActiva ? " historias_visor_slide--activa" : ""
                        }`}
                        aria-hidden={esActiva ? undefined : true}
                        onPointerDown={esActiva ? pausarAvance : undefined}
                        onPointerUp={esActiva ? reanudarAvance : undefined}
                        onPointerCancel={esActiva ? reanudarAvance : undefined}
                        onPointerLeave={esActiva ? reanudarAvance : undefined}
                      >
                        <div className="historias_visor_media">
                          {!sinImagen && (
                            <img
                              className="historias_visor_fondo"
                              src={historia.imagen_url}
                              alt=""
                              aria-hidden="true"
                              decoding="async"
                            />
                          )}
                          <div className="historias_visor_marco">
                            {sinImagen ? (
                              <div className="historias_visor_fallback" aria-hidden="true">
                                <LuImageOff size={48} />
                              </div>
                            ) : (
                              <img
                                className="historias_visor_imagen"
                                src={historia.imagen_url}
                                alt=""
                                loading="eager"
                                decoding="async"
                                onError={() => marcarImagenFallida(historia.id_flayer)}
                              />
                            )}
                          </div>
                        </div>
                        <div className="historias_visor_degradado" aria-hidden="true" />

                        {esActiva && (
                          <>
                            <div className="historias_visor_encabezado">
                              {escuela && (
                                <span
                                  id="historias-visor-escuela"
                                  className="historias_visor_escuela"
                                >
                                  {escuela}
                                </span>
                              )}
                              <button
                                type="button"
                                className="historias_visor_cerrar"
                                onClick={cerrarVisor}
                                aria-label="Cerrar historias"
                              >
                                <LuX size={20} aria-hidden="true" />
                              </button>
                            </div>

                            <div className="historias_visor_barras" aria-hidden="true">
                              {historias.map((barra, indiceBarra) => {
                                const valor =
                                  indiceBarra < indiceBase
                                    ? 100
                                    : indiceBarra === indiceBase
                                      ? Math.round(progreso * 100)
                                      : 0;
                                return (
                                  <span
                                    className="historias_visor_barra"
                                    key={`barra-${barra.id_flayer}-${indiceBarra}`}
                                  >
                                    <span
                                      className="historias_visor_barra_relleno"
                                      style={{ width: `${valor}%` }}
                                    />
                                  </span>
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              className="historias_visor_zona historias_visor_zona--izquierda"
                              onClick={() => navegarPorToque(-1)}
                              aria-label="Historia anterior"
                            />
                            <button
                              type="button"
                              className="historias_visor_zona historias_visor_zona--derecha"
                              onClick={() => navegarPorToque(1)}
                              aria-label="Historia siguiente"
                            />

                            <div className="historias_visor_texto">
                              <h2
                                id="historias-visor-titulo"
                                className="historias_visor_titulo"
                              >
                                {etiqueta}
                              </h2>
                              {descripcion && (
                                <p
                                  className="historias_visor_descripcion"
                                  onClick={(evento) => {
                                    const caja = evento.currentTarget.getBoundingClientRect();
                                    const esMitadDerecha =
                                      evento.clientX >= caja.left + caja.width / 2;
                                    navegarPorToque(esMitadDerecha ? 1 : -1);
                                  }}
                                >
                                  {descripcion}
                                </p>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <p
                className="historias_visualmente_oculto"
                role="status"
                aria-live="polite"
                aria-atomic="true"
              >
                Historia {indiceBase + 1} de {total}: {etiquetaDeHistoria(historiaActiva)}
              </p>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};
