import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { useAyudaInteractiva } from "../../../hooks/ayuda/useAyudaInteractiva";
import { useSpotlightAyuda } from "../../../hooks/ayuda/useSpotlightAyuda";
import { normalizarRutaAyuda } from "../../../ayuda/catalogoAyuda.funciones";
import "./spotlightAyuda.css";

/** Presenta el paso actual sin bloquear la interacción con el elemento resaltado. */
export const SpotlightAyuda = () => {
  const {
    estadoTour,
    pasoActual,
    etiquetaPaso,
    anterior,
    siguiente,
    saltarGuia,
    finalizarGuia,
    omitirPasoAusente,
  } = useAyudaInteractiva();
  const { pathname } = useLocation();
  const { estiloRecorte, posicionPanel } = useSpotlightAyuda(pasoActual, omitirPasoAusente);

  if (
    !estadoTour ||
    !pasoActual ||
    normalizarRutaAyuda(pathname) !== normalizarRutaAyuda(pasoActual.ruta) ||
    !estiloRecorte
  ) {
    return null;
  }

  return createPortal(
    <div className="spotlight-ayuda">
      <div className="spotlight-ayuda__recorte" style={estiloRecorte} aria-hidden="true" />
      <aside
        className={`spotlight-ayuda__panel spotlight-ayuda__panel--${posicionPanel}`}
        aria-live="polite"
        aria-atomic="true"
        aria-label={estadoTour.titulo}
      >
        <p className="spotlight-ayuda__progreso">{etiquetaPaso}</p>
        <h2 className="spotlight-ayuda__titulo">{pasoActual.titulo}</h2>
        <p className="spotlight-ayuda__descripcion">{pasoActual.descripcion}</p>
        <div className="spotlight-ayuda__acciones">
          <button type="button" className="spotlight-ayuda__boton spotlight-ayuda__boton--secundario" onClick={anterior} disabled={estadoTour.indice === 0}>
            Anterior
          </button>
          {estadoTour.indice < estadoTour.pasos.length - 1 ? (
            <button type="button" className="spotlight-ayuda__boton spotlight-ayuda__boton--principal" onClick={siguiente}>
              Siguiente
            </button>
          ) : (
            <button type="button" className="spotlight-ayuda__boton spotlight-ayuda__boton--principal" onClick={finalizarGuia}>
              Finalizar
            </button>
          )}
          <button type="button" className="spotlight-ayuda__boton spotlight-ayuda__boton--texto" onClick={saltarGuia}>
            Saltar
          </button>
        </div>
      </aside>
    </div>,
    document.body,
  );
};