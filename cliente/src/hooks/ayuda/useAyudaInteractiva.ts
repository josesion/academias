import { useContext, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { normalizarRutaAyuda } from "../../ayuda/catalogoAyuda.funciones";
import { AyudaInteractivaContext } from "../../contexto/ayudaInteractiva.context";
import type { PreparacionAyuda, PreparacionTour } from "../../tipadosTs/ayuda.typado";

/** Devuelve las acciones globales del coordinador de ayuda. */
export const useAyudaInteractiva = () => {
  const contexto = useContext(AyudaInteractivaContext);
  if (!contexto) {
    throw new Error("useAyudaInteractiva debe usarse dentro de AyudaInteractivaProvider.");
  }
  return contexto;
};

/** Ejecuta una preparación local una vez cuando el paso está activo y la preparación está lista. */
export const useAyudaAdaptador = <Argumento,>(
  preparacion: PreparacionAyuda,
  ejecutar: PreparacionTour<Argumento>,
  argumento: Argumento,
  listo = true,
) => {
  const { pasoActual } = useAyudaInteractiva();
  const { pathname } = useLocation();
  const pasoPreparado = useRef<string | null>(null);

  useEffect(() => {
    if (!pasoActual) {
      pasoPreparado.current = null;
      return;
    }
    if (
      pasoActual.preparacion !== preparacion ||
      normalizarRutaAyuda(pasoActual.ruta) !== normalizarRutaAyuda(pathname)
    ) {
      pasoPreparado.current = null;
      return;
    }
    if (!listo) return;
    if (pasoPreparado.current === pasoActual.id) return;

    pasoPreparado.current = pasoActual.id;
    void ejecutar(argumento);
  }, [argumento, ejecutar, listo, pathname, pasoActual, preparacion]);
};