import { Link } from "react-router-dom";
import { useGuiaSeccion } from "../../../hooks/ayuda/useGuiaSeccion";
import type { PasoGuiaSeccion } from "../../../tipadosTs/ayuda.typado";
import "./guia-seccion.css";

/**
 * Props para el componente GuiaSeccion.
 */
export interface GuiaSeccionProps {
  /** Título principal de la sección (ej: "Inicio de Sesión"). */
  titulo: string;
  /** Subtítulo o descripción breve de la sección. */
  subtitulo: string;
  /** Carpeta dentro de `imagenesayuda/` donde están las imágenes. */
  carpetaImagenes: string;
  /** Array de pasos ordenados. */
  pasos: PasoGuiaSeccion[];
  /** Ruta para volver al índice del manual. */
  rutaVolver?: string;
}

/**
 * Componente reutilizable para renderizar una guía paso a paso del manual.
 *
 * Muestra un índice lateral con los pasos, y el contenido del paso activo
 * con imagen, título, descripción y nota opcional.
 * Las imágenes se cargan desde `imagenesayuda/{carpetaImagenes}/{imagen}.png`.
 */
export const GuiaSeccion = ({
  titulo,
  subtitulo,
  carpetaImagenes,
  pasos,
  rutaVolver = "/ayuda",
}: GuiaSeccionProps) => {
  const {
    pasosDisponibles,
    pasoActual,
    indicePaso,
    etiquetaPaso,
    puedeIrAnterior,
    puedeIrSiguiente,
    imagenNoDisponible,
    rutaImagen,
    seleccionarPaso,
    anterior,
    siguiente,
    manejarErrorImagen,
  } = useGuiaSeccion(pasos, carpetaImagenes);

  if (!pasoActual) {
    return (
      <div className="guia-seccion-contenedor">
        <Link to={rutaVolver} className="guia-seccion-volver">
          Volver al manual
        </Link>
        <p>Esta guía no tiene pasos disponibles para el rol, plan o rubro actual.</p>
      </div>
    );
  }

  return (
    <div className="guia-seccion-contenedor">
      <Link to={rutaVolver} className="guia-seccion-volver">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Volver al manual
      </Link>

      <header className="guia-seccion-encabezado">
        <h1 className="guia-seccion-titulo">{titulo}</h1>
        <p className="guia-seccion-subtitulo">{subtitulo}</p>
      </header>

      <div className="guia-seccion-layout">
        {/* Índice lateral de pasos */}
        <nav className="guia-seccion-indice" aria-label="Índice de pasos">
          <p className="guia-seccion-indice-titulo">Pasos</p>
          <ol className="guia-seccion-indice-lista">
            {pasosDisponibles.map((p, idx) => (
              <li key={p.numero}>
                <button
                  type="button"
                  className={`guia-seccion-indice-item ${idx === indicePaso ? "activo" : ""}`}
                  onClick={() => seleccionarPaso(idx)}
                  aria-current={idx === indicePaso ? "step" : undefined}
                >
                  <span className="guia-seccion-indice-num">{p.numero}</span>
                  <span className="guia-seccion-indice-texto">{p.titulo}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        {/* Contenido del paso activo */}
        <article className="guia-seccion-contenido" aria-labelledby="manual-guia-paso-titulo">
          <div className="guia-seccion-paso-indicador">
            {etiquetaPaso}
          </div>

          <h2 className="guia-seccion-paso-titulo" id="manual-guia-paso-titulo">
            {pasoActual.titulo}
          </h2>
          <div className="guia-seccion-paso-descripcion">{pasoActual.descripcion}</div>

          {pasoActual.imagen ? (
            <figure className="guia-seccion-paso-figura">
              <div className="guia-seccion-paso-imagen-wrapper">
                {imagenNoDisponible ? (
                  <div className="guia-seccion-placeholder">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <path d="M21 15l-5-5L5 21" />
                    </svg>
                    <span>{pasoActual.imagen}.png</span>
                  </div>
                ) : (
                  <img
                    src={rutaImagen}
                    alt={pasoActual.titulo}
                    className="guia-seccion-paso-imagen"
                    loading="lazy"
                    onError={manejarErrorImagen}
                  />
                )}
              </div>
              {pasoActual.nota && (
                <figcaption className="guia-seccion-paso-nota">{pasoActual.nota}</figcaption>
              )}
            </figure>
          ) : pasoActual.nota ? (
            <p className="guia-seccion-paso-nota">{pasoActual.nota}</p>
          ) : null}

          {/* Navegación entre pasos */}
          <div className="guia-seccion-navegacion">
            {puedeIrAnterior && (
              <button
                type="button"
                className="guia-seccion-nav-btn"
                onClick={anterior}
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Anterior
              </button>
            )}
            {puedeIrSiguiente ? (
              <button
                type="button"
                className="guia-seccion-nav-btn guia-seccion-nav-btn-siguiente"
                onClick={siguiente}
              >
                Siguiente
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            ) : (
              <span className="guia-seccion-completado">✓ Guía completada</span>
            )}
          </div>
        </article>
      </div>
    </div>
  );
};
