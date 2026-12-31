import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { RutasProtegidasContext } from "../../contexto/protectRutas";
import type { EstadoTourAyuda } from "../../tipadosTs/ayuda.typado";
import { normalizarRutaAyuda, obtenerGuiasDisponibles, obtenerRecorridoDisponible } from "../../ayuda/catalogoAyuda.funciones";

/** Coordina inicio, navegación y avance de los tours de ayuda. */
export const useAyudaCoordinador = () => {
  const { rol } = useContext(RutasProtegidasContext);
  const { pathname } = useLocation();
  const navegar = useNavigate();
  const [estadoTour, setEstadoTour] = useState<EstadoTourAyuda | null>(null);

  const pasoActual = estadoTour?.pasos[estadoTour.indice] ?? null;
  const etiquetaPaso = estadoTour
    ? `Paso ${estadoTour.indice + 1} de ${estadoTour.pasos.length}`
    : "";

  const iniciarGuia = useCallback((id: string) => {
    const guia = obtenerGuiasDisponibles(rol).find((item) => item.id === id);
    if (!guia) return;
    setEstadoTour({
      titulo: guia.titulo,
      pasos: guia.pasos,
      indice: 0,
    });
  }, [rol]);

  const iniciarRecorrido = useCallback(() => {
    const pasos = obtenerRecorridoDisponible(rol);
    if (pasos.length === 0) return;
    setEstadoTour({
      titulo: "Puesta en marcha",
      pasos,
      indice: 0,
    });
  }, [rol]);

  const anterior = useCallback(() => {
    setEstadoTour((actual) =>
      actual && actual.indice > 0
        ? { ...actual, indice: actual.indice - 1 }
        : actual,
    );
  }, []);

  const siguiente = useCallback(() => {
    setEstadoTour((actual) =>
      actual && actual.indice < actual.pasos.length - 1
        ? { ...actual, indice: actual.indice + 1 }
        : actual,
    );
  }, []);

  const omitirPasoAusente = useCallback(() => {
    setEstadoTour((actual) => {
      if (!actual) return null;
      const siguienteIndice = actual.indice + 1;
      return siguienteIndice < actual.pasos.length
        ? { ...actual, indice: siguienteIndice }
        : null;
    });
  }, []);

  const saltarGuia = useCallback(() => {
    setEstadoTour(null);
  }, []);

  const finalizarGuia = useCallback(() => {
    setEstadoTour(null);
  }, []);

  useEffect(() => {
    if (!pasoActual || normalizarRutaAyuda(pasoActual.ruta) === normalizarRutaAyuda(pathname)) {
      return;
    }
    navegar(pasoActual.ruta);
  }, [navegar, pasoActual, pathname]);

  return useMemo(
    () => ({
      estadoTour,
      pasoActual,
      etiquetaPaso,
      iniciarGuia,
      iniciarRecorrido,
      anterior,
      siguiente,
      saltarGuia,
      finalizarGuia,
      omitirPasoAusente,
    }),
    [
      estadoTour,
      pasoActual,
      etiquetaPaso,
      iniciarGuia,
      iniciarRecorrido,
      anterior,
      siguiente,
      saltarGuia,
      finalizarGuia,
      omitirPasoAusente,
    ],
  );
};