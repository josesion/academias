import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { RutasProtegidasContext } from "../../contexto/protectRutas";
import type { PasoGuiaSeccion, RolAyuda } from "../../tipadosTs/ayuda.typado";
import {
  filtrarPasosGuia,
  obtenerRutaImagenGuia,
} from "../../pagina/privado/ManualAyuda/GuiaSeccion.funciones";

const ROLES_PAGINA_MANUAL: readonly RolAyuda[] = ["usuario"];

/** Administra el paso visible, el índice y el filtro de acceso de una guía escrita. */
export const useGuiaSeccion = (
  pasos: readonly PasoGuiaSeccion[],
  carpetaImagenes: string,
  rolesPagina: readonly RolAyuda[] = ROLES_PAGINA_MANUAL,
) => {
  const { rol } = useContext(RutasProtegidasContext);
  const pasosDisponibles = useMemo(
    () => filtrarPasosGuia(pasos, rol, rolesPagina),
    [pasos, rol, rolesPagina],
  );
  const [indicePaso, setIndicePaso] = useState(0);
  const [imagenNoDisponible, setImagenNoDisponible] = useState(false);
  const pasoActual = pasosDisponibles[indicePaso] ?? null;

  useEffect(() => {
    setIndicePaso(0);
    setImagenNoDisponible(false);
  }, [rol?.rol, rol?.tipo, rol?.rubro]);

  useEffect(() => {
    if (indicePaso >= pasosDisponibles.length) setIndicePaso(0);
  }, [indicePaso, pasosDisponibles.length]);

  const seleccionarPaso = useCallback((indice: number) => {
    setIndicePaso(indice);
    setImagenNoDisponible(false);
  }, []);

  const anterior = useCallback(() => {
    setIndicePaso((actual) => Math.max(0, actual - 1));
    setImagenNoDisponible(false);
  }, []);

  const siguiente = useCallback(() => {
    setIndicePaso((actual) =>
      Math.max(0, Math.min(pasosDisponibles.length - 1, actual + 1)),
    );
    setImagenNoDisponible(false);
  }, [pasosDisponibles.length]);

  const manejarErrorImagen = useCallback(() => setImagenNoDisponible(true), []);
  const rutaImagen = pasoActual?.imagen
    ? obtenerRutaImagenGuia(carpetaImagenes, pasoActual.imagen)
    : undefined;

  return {
    pasosDisponibles,
    pasoActual,
    indicePaso,
    etiquetaPaso: `Paso ${indicePaso + 1} de ${pasosDisponibles.length}`,
    puedeIrAnterior: indicePaso > 0,
    puedeIrSiguiente: indicePaso < pasosDisponibles.length - 1,
    imagenNoDisponible,
    rutaImagen,
    seleccionarPaso,
    anterior,
    siguiente,
    manejarErrorImagen,
  };
};

/** Devuelve las condiciones del Panel que cambian según el plan de la escuela. */
export const useContextoAyudaPanel = () => {
  const { rol } = useContext(RutasProtegidasContext);
  return { esIntermedio: rol?.tipo === "intermedio" };
};

/** Administra el estado expandible y el respaldo visual de una sub-sección. */
export const useSubseccionGuia = () => {
  const [expandido, setExpandido] = useState(false);
  const [imagenNoDisponible, setImagenNoDisponible] = useState(false);
  const alternar = useCallback(() => setExpandido((actual) => !actual), []);
  const manejarErrorImagen = useCallback(() => setImagenNoDisponible(true), []);
  return { expandido, alternar, imagenNoDisponible, manejarErrorImagen };
};