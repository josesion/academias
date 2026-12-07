import "./inicio.css";
import "./inicio.scroll.css";
import { usePlanesPublicos } from "../../../hooks/publico/usePlanesPublicos";
import { ModalRegistroGratuito } from "../../../componentes/ModalRegistroGratuito/ModalRegistroGratuito";
import {
  FaInstagram,
  FaWhatsapp,
  FaUserGraduate,
  FaCalendarDays,
  FaCashRegister,
  FaClipboardCheck,
  FaChartLine,
  FaBell,
  FaCheck,
} from "react-icons/fa6";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type MouseEvent as EventoMouse,
  type TouchEvent as EventoToque,
} from "react";
import { useSearchParams } from "react-router-dom";
import { JsonLdSoftware } from "../../../componentes/generales/Seo/JsonLdSoftware";

/* ==========================================================================
   👇👇👇  IMÁGENES Y VIDEO: ACÁ PONÉS LOS TUYOS  👇👇👇
   ==========================================================================

   Ahora todo usa imágenes de relleno (placehold.co) y un video de ejemplo.
   Para poner las tuyas:

   OPCIÓN A (la más simple): guardá los archivos en  public/landing/
       y usá la ruta que empieza con "/":
           src: "/landing/hero.webp"

   OPCIÓN B: guardalos en src/assets/landing/, importalos arriba del todo:
           import heroImg from "../../../assets/landing/hero.webp";
       y usá:
           src: heroImg

   Recomendado: .webp para imágenes (proporción 16:10, ej. 1600×1000)
                .mp4 o .webm para el video (ideal menos de 3 MB, 15 a 30 s)
   ========================================================================== */

//  1) CAPTURA DEL HERO (pantalla principal, al lado del título)
// WebP para los navegadores actuales y el PNG original como respaldo.
const IMAGEN_HERO = {
  src: "/hero.png",
  webp: "/hero-1600.webp",
  srcSet: "/hero-960.webp 960w, /hero-1600.webp 1600w",
  sizes: "(max-width: 980px) 92vw, 540px",
  ancho: 1904,
  alto: 905,
  alt: "Panel de ELPHIS con alumnos, clases y caja",
};

//  2) VIDEO DE LA PANTALLA "BENEFICIOS"
const VIDEO_DEMO = {
  src: "/presentacion.mp4",
  // Imagen que se ve mientras carga (y si el usuario tiene "reducir movimiento")
  poster: "/presentacion-poster.webp",
  // Dimensiones reales del video comprimido (720×760).
  ancho: 720,
  alto: 760,
  titulo: "Demostración de ELPHIS en funcionamiento",
};

//  3) CAPTURAS DE LA SECCIÓN "FUNCIONES" están más abajo, en FUNCIONES,
//       en el campo `imagen` de cada una (una captura por función).

/* ==========================================================================
   CONFIGURACIÓN
   ========================================================================== */

// Las 5 pantallas. El id se usa para el hash de la URL (#planes, etc.)
const SECCIONES = [
  { id: "inicio", etiqueta: "Inicio" },
  { id: "funciones", etiqueta: "Funciones" },
  { id: "beneficios", etiqueta: "Beneficios" },
  { id: "planes", etiqueta: "Planes" },
  { id: "comenzar", etiqueta: "Comenzar" },
];

// Mientras dura el corte visual se evita iniciar otra transición.
const BLOQUEO_MS = 500;

/** Evita bloquear la navegación cuando el usuario prefiere menos movimiento. */
const obtenerBloqueoMovimiento = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 0
    : BLOQUEO_MS;

// Si entre dos eventos de rueda pasa menos que esto, es el mismo gesto
// (inercia del trackpad) y no cuenta como un nuevo cambio de pantalla.
const PAUSA_GESTO_MS = 110;

// Cada captura declara su versión WebP y el PNG de respaldo, con las
// dimensiones reales para reservar el espacio y evitar saltos de layout.
const FUNCIONES = [
  {
    Icono: FaUserGraduate,
    titulo: "Gestión de Alumnos",
    texto: "Registrá alumnos, inscripciones, vencimientos y clases restantes.",
    imagen: "/gestion-alumnos.png",
    webp: "/gestion-alumnos.webp",
    ancho: 1896,
    alto: 915,
  },
  {
    Icono: FaCalendarDays,
    titulo: "Horarios Inteligentes",
    texto: "Organizá clases, profesores y salas desde un calendario moderno.",
    imagen: "/horarios-inteligente.png",
    webp: "/horarios-inteligente.webp",
    ancho: 1891,
    alto: 899,
  },
  {
    Icono: FaCashRegister,
    titulo: "Caja Diaria",
    texto: "Control completo de ingresos, egresos y arqueos de caja.",
    imagen: "/caja-diaria.png",
    webp: "/caja-diaria.webp",
    ancho: 1904,
    alto: 906,
  },
  {
    Icono: FaClipboardCheck,
    titulo: "Asistencias",
    texto: "Registro rápido de asistencia con estadísticas automáticas.",
    imagen: "/asistencia.png",
    webp: "/asistencia.webp",
    ancho: 1865,
    alto: 858,
  },
  {
    Icono: FaChartLine,
    titulo: "Reportes",
    texto: "Visualizá el rendimiento de tu negocio en tiempo real.",
    imagen: "/reportes.png",
    webp: "/reportes.webp",
    ancho: 1905,
    alto: 828,
  },
  {
    Icono: FaBell,
    titulo: "Notificaciones",
    texto: "Comunicaciones rápidas con alumnos y profesores.",
    imagen: "/notificaciones.png",
    webp: "/notificaciones.webp",
    ancho: 1898,
    alto: 912,
  },
];

const BENEFICIOS = [
  "Eliminá planillas de Excel.",
  "Controlá tu academia o gym desde cualquier dispositivo.",
  "Ahorrá tiempo en tareas administrativas.",
  "Información centralizada.",
  "Plataforma moderna y segura.",
  "Actualizaciones constantes.",
];

/* ==========================================================================
   AUXILIARES
   ========================================================================== */

const indiceDesdeHash = () => {
  if (typeof window === "undefined") return 0;
  const i = SECCIONES.findIndex((s) => s.id === window.location.hash.slice(1));
  return i >= 0 ? i : 0;
};

/** Presenta el título y el contexto existente de cada sección pública. */
const TituloSeccion = ({
  id,
  etiqueta,
  titulo,
  descripcion,
}: {
  id: string;
  etiqueta: string;
  titulo: string;
  descripcion?: string;
}) => (
  <header className="titulo_seccion">
    <h2 id={id}>
      <span className="linea">
        <span className="linea_texto">{titulo}</span>
      </span>
    </h2>
    <span>{etiqueta}</span>
    {descripcion && (
      <p>{descripcion}</p>
    )}
  </header>
);

// Marco tipo ventana de navegador. Adentro va una imagen o un video.
const MarcoApp = ({ children }: { children: ReactNode }) => (
  <div className="marco_app">
    <div className="marco_app_barra" aria-hidden="true">
      <span className="dashboard_dot rojo"></span>
      <span className="dashboard_dot amarillo"></span>
      <span className="dashboard_dot verde"></span>
    </div>
    <div className="marco_app_pantalla">{children}</div>
  </div>
);

// Video en loop: solo se reproduce mientras su pantalla está activa.
// Con "reducir movimiento" no se autorreproduce: muestra el poster y controles.
const VideoDemo = ({ activo }: { activo: boolean }) => {
  const ref = useRef<HTMLVideoElement>(null);
  const [reducido] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const video = ref.current;
    if (!video || reducido) return;
    if (activo) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [activo, reducido]);

  return (
    <video
      ref={ref}
      className="marco_app_img"
      src={VIDEO_DEMO.src}
      poster={VIDEO_DEMO.poster}
      width={VIDEO_DEMO.ancho}
      height={VIDEO_DEMO.alto}
      aria-label={VIDEO_DEMO.titulo}
      muted
      loop
      playsInline
      // No descarga el video hasta que la sección se activa y `play()` lo pide.
      preload="none"
      controls={reducido}
    />
  );
};

/* ==========================================================================
   COMPONENTE
   ========================================================================== */

export const Inicio = () => {
  const { planes, carga, error } = usePlanesPublicos();
  const [parametrosBusqueda, setParametrosBusqueda] = useSearchParams();
  const [indice, setIndice] = useState(indiceDesdeHash);
  // Función seleccionada en la pantalla "Funciones"
  const [funcionActiva, setFuncionActiva] = useState(0);
  // Cada cambio monta una línea de luz que viaja con el corte
  const [corte, setCorte] = useState<{ n: number; dir: "subir" | "bajar" }>({
    n: 0,
    dir: "subir",
  });

  const raizRef = useRef<HTMLDivElement>(null);
  const panelesRef = useRef<(HTMLElement | null)[]>([]);
  const bloqueadoHasta = useRef(0);
  const ultimoWheel = useRef(0);
  const toque = useRef<{
    y: number;
    alInicio: boolean;
    alFinal: boolean;
  } | null>(null);
  const [mostrarRegistro, setMostrarRegistro] = useState(false);

  useEffect(() => {
    if (parametrosBusqueda.get("registro") !== "gratuito") return;

    setMostrarRegistro(true);
    const nuevosParametros = new URLSearchParams(parametrosBusqueda);
    nuevosParametros.delete("registro");
    setParametrosBusqueda(nuevosParametros, { replace: true });
  }, [parametrosBusqueda, setParametrosBusqueda]);

  const ponerRef = (i: number) => (el: HTMLElement | null) => {
    panelesRef.current[i] = el;
  };

  const clasePanel = (i: number) =>
    `pantalla ${
      i === indice
        ? "pantalla_activa"
        : i < indice
          ? "pantalla_anterior"
          : "pantalla_siguiente"
    }`;

  // ¿La pantalla activa todavía tiene contenido para scrollear en esa dirección?
  // (pasa en celulares o ventanas bajas, donde una pantalla no entra completa)
  const puedeScrollear = useCallback(
    (direccion: 1 | -1) => {
      const panel = panelesRef.current[indice];
      if (!panel) return false;
      return direccion > 0
        ? panel.scrollTop + panel.clientHeight < panel.scrollHeight - 1
        : panel.scrollTop > 0;
    },
    [indice],
  );

  const irA = useCallback(
    (destino: number) => {
      if (destino < 0 || destino >= SECCIONES.length || destino === indice) {
        return;
      }
      const ahora = performance.now();
      const bloqueo = obtenerBloqueoMovimiento();
      if (bloqueo > 0 && ahora < bloqueadoHasta.current) return;
      bloqueadoHasta.current = ahora + bloqueo;

      setCorte((c) => ({
        n: c.n + 1,
        dir: destino > indice ? "subir" : "bajar",
      }));
      setIndice(destino);
    },
    [indice],
  );

  // Links internos (#planes): van a la pantalla en vez de hacer scroll nativo
  const alClickSeccion =
    (id: string) => (e: EventoMouse<HTMLAnchorElement>) => {
      e.preventDefault();
      irA(SECCIONES.findIndex((s) => s.id === id));
    };

  // Mantiene el hash de la URL sincronizado (sin ensuciar el historial)
  useEffect(() => {
    const url =
      indice === 0
        ? window.location.pathname + window.location.search
        : `#${SECCIONES[indice].id}`;
    window.history.replaceState(window.history.state, "", url);
  }, [indice]);

  // Si alguien cambia el hash a mano o llega desde otro link
  useEffect(() => {
    const alCambiarHash = () => setIndice(indiceDesdeHash());
    window.addEventListener("hashchange", alCambiarHash);
    return () => window.removeEventListener("hashchange", alCambiarHash);
  }, []);

  // Las pantallas que quedaron atrás vuelven arriba (cuando ya no se ven)
  useEffect(() => {
    const t = window.setTimeout(() => {
      panelesRef.current.forEach((panel, i) => {
        if (panel && i !== indice) panel.scrollTop = 0;
      });
    }, obtenerBloqueoMovimiento());
    return () => window.clearTimeout(t);
  }, [indice]);

  // Rueda del mouse / trackpad
  useEffect(() => {
    const raiz = raizRef.current;
    if (!raiz) return;

    const alRodar = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaY) < 4) return; // ctrl+rueda = zoom

      const ahora = performance.now();
      const pausa = ahora - ultimoWheel.current;
      ultimoWheel.current = ahora;

      const direccion = e.deltaY > 0 ? 1 : -1;

      // Todavía hay contenido dentro de la pantalla: scroll nativo
      if (puedeScrollear(direccion)) return;

      // Primera/última pantalla: dejamos que la página se comporte normal
      const destino = indice + direccion;
      if (destino < 0 || destino >= SECCIONES.length) return;

      e.preventDefault();
      if (pausa < PAUSA_GESTO_MS) return; // sigue la inercia del mismo gesto
      irA(destino);
    };

    raiz.addEventListener("wheel", alRodar, { passive: false });
    return () => raiz.removeEventListener("wheel", alRodar);
  }, [indice, irA, puedeScrollear]);

  // Teclado
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable)
      ) {
        return;
      }

      const avanza = e.key === "ArrowDown" || e.key === "PageDown";
      const retrocede = e.key === "ArrowUp" || e.key === "PageUp";

      if (avanza || retrocede) {
        e.preventDefault();
        const direccion = avanza ? 1 : -1;
        if (puedeScrollear(direccion)) {
          panelesRef.current[indice]?.scrollBy({
            top: direccion * window.innerHeight * 0.6,
            behavior: "smooth",
          });
        } else {
          irA(indice + direccion);
        }
      } else if (e.key === "Home") {
        e.preventDefault();
        irA(0);
      } else if (e.key === "End") {
        e.preventDefault();
        irA(SECCIONES.length - 1);
      }
    };

    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [indice, irA, puedeScrollear]);

  // Táctil
  const alTocar = (e: EventoToque) => {
    toque.current = {
      y: e.touches[0].clientY,
      alInicio: !puedeScrollear(-1),
      alFinal: !puedeScrollear(1),
    };
  };

  const alSoltar = (e: EventoToque) => {
    const inicio = toque.current;
    toque.current = null;
    if (!inicio) return;

    const delta = inicio.y - e.changedTouches[0].clientY;
    if (Math.abs(delta) < 50) return;

    const direccion = delta > 0 ? 1 : -1;
    // Si el gesto se usó para scrollear dentro de la pantalla, no cambia
    if (direccion > 0 && !inicio.alFinal) return;
    if (direccion < 0 && !inicio.alInicio) return;

    irA(indice + direccion);
  };

  const heroActivo = indice === 0;
  const beneficiosActivo = indice === 2;

  // El plan más caro es el destacado. No se usa el índice porque con datos del
  // server la posición del listado ya no significa nada.
  const idMasCaro = planes.reduce(
    (mayor, plan) => (plan.precio > mayor.precio ? plan : mayor),
    planes[0],
  )?.id_plan;

  return (
    <div
      className="inicio"
      ref={raizRef}
      onTouchStart={alTocar}
      onTouchEnd={alSoltar}
    >
      {/* ================= 1 · HERO ================= */}

      <section
        id="inicio"
        ref={ponerRef(0)}
        className={clasePanel(0)}
        aria-labelledby="titulo_inicio"
        aria-hidden={indice !== 0}
      >
        <div className="pantalla_contenido">
          <header className="hero">
            <div className="hero_contenido">
              <h1 id="titulo_inicio" className="hero_titulo">
                <span className="linea">
                  Gestioná tu academia de baile o gimnasio
                </span>
                <span className="linea">
                  desde un solo lugar.
                </span>
              </h1>

              <p className="hero_descripcion">
                ELPHIS reúne alumnos, profesores, horarios, caja, asistencias e
                inscripciones para que administres tu academia de baile o
                gimnasio desde un solo lugar.
              </p>

              <span className="hero_badge">
                Para academias, gimnasios y docentes independientes
              </span>

              <div className="hero_botones">
                <button
                  type="button"
                  className="boton_principal"
                  onClick={() => setMostrarRegistro(true)}
                >
                  Probar gratis 30 días
                </button>
                <a
                  href="#planes"
                  className="boton_secundario"
                  onClick={alClickSeccion("planes")}
                >
                  Ver planes
                </a>
              </div>

              <a href="/login" className="hero_acceso_existente">
                ¿Ya tenés cuenta? Iniciá sesión
              </a>

              <div className="hero_contacto" role="group" aria-label="Contacto">
                <a
                  href="https://www.instagram.com/siontech.software"
                  className="contacto_item contacto_item_instagram"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram de Siontech Software"
                >
                  <FaInstagram className="contacto_icono" aria-hidden="true" />
                  <span>@siontech.software</span>
                </a>
                <a
                  href="https://wa.me/5493875450396"
                  className="contacto_item contacto_item_whatsapp"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp 3875450396"
                >
                  <FaWhatsapp className="contacto_icono" aria-hidden="true" />
                  <span>3875450396</span>
                </a>
              </div>
            </div>

            {/* 👇 CAPTURA DEL HERO: se cambia en IMAGEN_HERO (arriba del archivo) */}
            <div className="hero_dashboard">
              <MarcoApp>
                <picture>
                  <source
                    type="image/webp"
                    srcSet={IMAGEN_HERO.srcSet}
                    sizes={IMAGEN_HERO.sizes}
                  />
                  <img
                    className="marco_app_img"
                    src={IMAGEN_HERO.src}
                    alt={IMAGEN_HERO.alt}
                    width={IMAGEN_HERO.ancho}
                    height={IMAGEN_HERO.alto}
                    fetchPriority="high"
                    decoding="async"
                  />
                </picture>
              </MarcoApp>
              <p className="hero_dashboard_nota">Vista de ejemplo del sistema</p>
            </div>
          </header>
        </div>
      </section>

      {/* ================= 2 · FUNCIONALIDADES ================= */}

      <section
        id="funciones"
        ref={ponerRef(1)}
        className={clasePanel(1)}
        aria-labelledby="titulo_funciones"
        aria-hidden={indice !== 1}
      >
        <div className="pantalla_contenido">
          <div className="funciones">
            <TituloSeccion
              id="titulo_funciones"
              etiqueta="TODO EN UN SOLO SISTEMA"
              titulo="Funciones principales"
              descripcion="Para academias de baile, gym y profesores."
            />

            <div className="funciones_visor">
              <div className="funciones_lista">
                {FUNCIONES.map((f, i) => (
                  <button
                    key={f.titulo}
                    type="button"
                    className={`funcion_item${i === funcionActiva ? " activa" : ""}`}
                    aria-pressed={i === funcionActiva}
                    onClick={() => setFuncionActiva(i)}
                    onMouseEnter={() => setFuncionActiva(i)}
                  >
                    <span className="funcion_icono">
                      <f.Icono aria-hidden="true" />
                    </span>
                    <span className="funcion_item_texto">
                      <strong>{f.titulo}</strong>
                      <span className="funcion_item_desc">
                        <span>{f.texto}</span>
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              {/* 👇 CAPTURAS DE FUNCIONES: se cambian en FUNCIONES → `imagen` */}
              <div className="funciones_visor_marco">
                <MarcoApp>
                  {FUNCIONES.map((f, i) => (
                    <picture key={f.titulo}>
                      <source type="image/webp" srcSet={f.webp} />
                      <img
                        className={`marco_app_img visor_img${i === funcionActiva ? " activa" : ""}`}
                        src={f.imagen}
                        alt={i === funcionActiva ? `Pantalla de ${f.titulo}` : ""}
                        aria-hidden={i !== funcionActiva}
                        width={f.ancho}
                        height={f.alto}
                        loading="lazy"
                        decoding="async"
                      />
                    </picture>
                  ))}
                </MarcoApp>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 3 · BENEFICIOS (+ VIDEO) ================= */}

      <section
        id="beneficios"
        ref={ponerRef(2)}
        className={`${clasePanel(2)} pantalla_beneficios`}
        aria-labelledby="titulo_beneficios"
        aria-hidden={indice !== 2}
      >
        <div className="pantalla_contenido">
          <div className="beneficios">
            <TituloSeccion
              id="titulo_beneficios"
              etiqueta="¿POR QUÉ ELPHIS?"
              titulo="Trabajá menos y controlá más."
            />

            <div className="beneficios_layout">
              {/* 👇 VIDEO: se cambia en VIDEO_DEMO (arriba del archivo) */}
              <div className="beneficios_video">
                <MarcoApp>
                  <VideoDemo activo={beneficiosActivo} />
                </MarcoApp>
              </div>

              <div className="beneficios_grid">
                {BENEFICIOS.map((texto) => (
                  <div
                    className="beneficio"
                    key={texto}
                  >
                    <FaCheck className="beneficio_icono" aria-hidden="true" />
                    {texto}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 4 · PLANES ================= */}

      <section
        id="planes"
        ref={ponerRef(3)}
        className={clasePanel(3)}
        aria-labelledby="titulo_planes"
        aria-hidden={indice !== 3}
      >
        <div className="pantalla_contenido">
          <div className="planes">
            <TituloSeccion
              id="titulo_planes"
              etiqueta="PLANES"
              titulo="Conocé los planes disponibles."
              descripcion={
                "El registro gratuito empieza con 30 días del Plan Intermedio. " +
                "Estas tarjetas muestran precios y características, pero no seleccionan el plan."
              }
            />

            {carga || error ? (
              <p className="planes_mensaje">
                {error ?? "Cargando planes…"}
              </p>
            ) : (
              <div className="planes_grid">
                {planes.map((plan) => {
                  const destacado = plan.id_plan === idMasCaro;
                  const idTitulo = `plan_titulo_${plan.id_plan}`;

                  return (
                    <article
                      key={plan.id_plan}
                      className={`plan_card${destacado ? " destacado" : ""}`}
                      aria-labelledby={idTitulo}
                    >
                      {destacado && (
                        <span className="plan_etiqueta">Más completo</span>
                      )}

                      <header className="plan_cabecera">
                        <span className="plan_tipo">{plan.tipo}</span>
                        <h3 id={idTitulo}>{plan.descripcion}</h3>
                      </header>

                      <div className="plan_precio">
                        <span className="plan_precio_moneda">$</span>
                        <span className="plan_precio_monto">
                          {plan.precio.toLocaleString("es-AR")}
                        </span>
                      </div>

                      <ul className="plan_lista">
                        {plan.caracteristicas.map((caracteristica, j) => (
                          <li
                            key={`${caracteristica.clave}-${j}`}
                            className="plan_caract"
                          >
                            <span className="plan_caract_clave">
                              {caracteristica.clave}
                            </span>
                            <span className="plan_caract_valor">
                              {caracteristica.valor}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <button
                        type="button"
                        className={`plan_boton${destacado ? " plan_boton_destacado" : ""}`}
                        onClick={() => setMostrarRegistro(true)}
                        aria-label="Crear cuenta gratuita con 30 días del Plan Intermedio"
                      >
                        Probar gratis 30 días
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================= 5 · CTA + FOOTER ================= */}

      <section
        id="comenzar"
        ref={ponerRef(4)}
        className={clasePanel(4)}
        aria-labelledby="titulo_comenzar"
        aria-hidden={indice !== 4}
      >
        <div className="pantalla_contenido">
          <div className="cta">
            <h2 id="titulo_comenzar">
              <span className="linea">
                <span className="linea_texto">
                  Comenzá a digitalizar tu academia o gym.
                </span>
              </span>
            </h2>

            <p>
              Empezá con 30 días de acceso al Plan Intermedio.
            </p>

            <button
              type="button"
              className="boton_principal"
              onClick={() => setMostrarRegistro(true)}
            >
              Probar gratis 30 días
            </button>
          </div>

          <footer className="footer">
            <h3>ELPHIS</h3>

            <p>Sistema integral para academias, gym y profesores.</p>

            <small>© 2026 ELPHIS · Todos los derechos reservados.</small>
          </footer>
        </div>
      </section>

      {/* ================= ELEMENTOS FIJOS ================= */}

      {corte.n > 0 && (
        <div
          key={corte.n}
          className={`inicio_corte corte_${corte.dir}`}
          aria-hidden="true"
        />
      )}

      <div
        className={`inicio_pista ${heroActivo ? "" : "pista_oculta"}`}
        aria-hidden="true"
      >
        <span>Deslizá</span>
        <span className="pista_linea"></span>
      </div>

      <nav className="inicio_nav" aria-label="Secciones">
        {SECCIONES.map((s, i) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="inicio_nav_punto"
            aria-label={`Ir a ${s.etiqueta}`}
            aria-current={i === indice}
            onClick={(e) => {
              e.preventDefault();
              irA(i);
            }}
          >
            <span className="inicio_nav_etiqueta">{s.etiqueta}</span>
          </a>
        ))}
      </nav>
      <JsonLdSoftware planes={planes} carga={carga} error={error} />
      <ModalRegistroGratuito
        abierto={mostrarRegistro}
        onCerrar={() => setMostrarRegistro(false)}
      />
    </div>
  );
};
