import type { ReactNode } from "react";
import { AyudaInteractivaContext } from "./ayudaInteractiva.context";
import { useAyudaCoordinador } from "../hooks/ayuda/useAyudaCoordinador";
import { SpotlightAyuda } from "../componentes/generales/SpotlightAyuda/SpotlightAyuda";

interface AyudaInteractivaProviderProps {
  children: ReactNode;
}

/** Provee el coordinador global de ayuda y su spotlight sobre las rutas del layout. */
export const AyudaInteractivaProvider = ({
  children,
}: AyudaInteractivaProviderProps) => {
  const coordinador = useAyudaCoordinador();

  return (
    <AyudaInteractivaContext.Provider value={coordinador}>
      {children}
      <SpotlightAyuda />
    </AyudaInteractivaContext.Provider>
  );
};