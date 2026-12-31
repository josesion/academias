import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { PasoAyuda } from "../../tipadosTs/ayuda.typado";

interface SpotlightAyudaResultado {
  estiloRecorte: CSSProperties | undefined;
  posicionPanel: "arriba" | "abajo";
}

/** Sigue el elemento marcado por `data-tour` y mantiene actualizada su posición. */
export const useSpotlightAyuda = (
  paso: PasoAyuda | null,
  alNoEncontrarDestino: () => void,
): SpotlightAyudaResultado => {
  const [focoActual, setFocoActual] = useState<{
    dataTour: string;
    estilo: CSSProperties;
  } | null>(null);
  const [posicionPanel, setPosicionPanel] = useState<"arriba" | "abajo">("abajo");
  const elementoActual = useRef<HTMLElement | null>(null);
  const callbackDestinoAusente = useRef(alNoEncontrarDestino);
  const dataTour = paso?.dataTour;
  const idPaso = paso?.id;
  const tiempoEspera = paso?.esperaDestinoMs ?? 8000;

  useEffect(() => {
    callbackDestinoAusente.current = alNoEncontrarDestino;
  }, [alNoEncontrarDestino]);

  useEffect(() => {
    let cancelado = false;
    let destinoEncontrado = false;
    let seDesplazoAlDestino = false;
    let observadorTamano: ResizeObserver | null = null;
    let panelBuscador: HTMLElement | null = null;
    let temporizador: number | undefined;
    const margenFoco = Number.parseFloat(
      window.getComputedStyle(document.documentElement).getPropertyValue("--btn-gap"),
    );

    if (!idPaso || !dataTour) {
      setFocoActual(null);
      return;
    }

    const esVisible = (elemento: HTMLElement): boolean => {
      if (elemento.closest("[hidden]")) return false;
      const estilo = window.getComputedStyle(elemento);
      return estilo.display !== "none" && estilo.visibility !== "hidden" && elemento.getClientRects().length > 0;
    };

    const buscarDestino = (): HTMLElement | null =>
      Array.from(
        document.querySelectorAll<HTMLElement>(`[data-tour="${dataTour}"]`),
      ).find(esVisible) ?? null;

    const programarOmitirDestino = (demoraMs: number) => {
      if (temporizador !== undefined) window.clearTimeout(temporizador);
      temporizador = window.setTimeout(() => {
        temporizador = undefined;
        if (!destinoEncontrado && !cancelado) callbackDestinoAusente.current();
      }, demoraMs);
    };

    const actualizarPosicion = () => {
      const elemento = elementoActual.current;
      if (!elemento || !elemento.isConnected || !esVisible(elemento)) {
        setFocoActual(null);
        return;
      }

      const rectangulo = elemento.getBoundingClientRect();
      setFocoActual({
        dataTour,
        estilo: {
          top: rectangulo.top - margenFoco,
          left: rectangulo.left - margenFoco,
          width: rectangulo.width + margenFoco * 2,
          height: rectangulo.height + margenFoco * 2,
        },
      });
      setPosicionPanel(rectangulo.top > window.innerHeight * 0.55 ? "arriba" : "abajo");
    };

    const manejarFinTransicionBuscador = (evento: TransitionEvent) => {
      if (evento.target !== panelBuscador || evento.propertyName !== "transform") return;
      seDesplazoAlDestino = false;
      observarDestino();
    };

    const observarDestino = () => {
      if (cancelado) return;
      const elemento = buscarDestino();
      if (!elemento) {
        if (destinoEncontrado) {
          destinoEncontrado = false;
          elementoActual.current = null;
          observadorTamano?.disconnect();
          observadorTamano = null;
          actualizarPosicion();
          programarOmitirDestino(1000);
        }
        return;
      }

      if (elementoActual.current !== elemento) {
        observadorTamano?.disconnect();
        elementoActual.current = elemento;
        observadorTamano = typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(actualizarPosicion)
          : null;
        observadorTamano?.observe(elemento);
      }

      const panelActual = elemento.closest<HTMLElement>(".area_buscador_lateral");
      if (panelBuscador !== panelActual) {
        panelBuscador?.removeEventListener("transitionend", manejarFinTransicionBuscador);
        panelBuscador = panelActual;
        panelBuscador?.addEventListener("transitionend", manejarFinTransicionBuscador);
      }

      destinoEncontrado = true;
      if (temporizador !== undefined) window.clearTimeout(temporizador);
      temporizador = undefined;

      const rectangulo = elemento.getBoundingClientRect();
      const fueraDeVista =
        rectangulo.top < margenFoco ||
        rectangulo.bottom > window.innerHeight - margenFoco ||
        rectangulo.left < margenFoco ||
        rectangulo.right > window.innerWidth - margenFoco;

      if (fueraDeVista && !seDesplazoAlDestino) {
        seDesplazoAlDestino = true;
        const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        elemento.scrollIntoView({
          behavior: reducirMovimiento ? "auto" : "smooth",
          block: "center",
          inline: "nearest",
        });
      }
      actualizarPosicion();
    };

    const observadorDom = new MutationObserver(observarDestino);
    observadorDom.observe(document.body, {
      attributes: true,
      attributeFilter: ["class", "hidden"],
      childList: true,
      subtree: true,
    });
    window.addEventListener("scroll", observarDestino, true);
    window.addEventListener("resize", observarDestino);
    programarOmitirDestino(tiempoEspera);
    observarDestino();

    return () => {
      cancelado = true;
      if (temporizador !== undefined) window.clearTimeout(temporizador);
      observadorDom.disconnect();
      observadorTamano?.disconnect();
      panelBuscador?.removeEventListener("transitionend", manejarFinTransicionBuscador);
      window.removeEventListener("scroll", observarDestino, true);
      window.removeEventListener("resize", observarDestino);
      elementoActual.current = null;
    };
  }, [dataTour, idPaso, tiempoEspera]);

  return {
    estiloRecorte:
      focoActual && focoActual.dataTour === dataTour
        ? focoActual.estilo
        : undefined,
    posicionPanel,
  };
};