import { useContext } from "react";
import { RutasProtegidasContext } from "../../contexto/protectRutas";
import { obtenerGuiasDisponibles, obtenerRecorridoDisponible } from "../../ayuda/catalogoAyuda.funciones";
import { useAyudaInteractiva } from "./useAyudaInteractiva";
import { agruparRecorridoPuestaMarcha } from "../../pagina/privado/ManualAyuda/manualAyuda.funciones";

/** Prepara el índice del Manual con las guías habilitadas para la sesión actual. */
export const useManualAyuda = () => {
  const { rol } = useContext(RutasProtegidasContext);
  const { iniciarGuia, iniciarRecorrido } = useAyudaInteractiva();
  const guias = obtenerGuiasDisponibles(rol);
  const gruposRecorrido = agruparRecorridoPuestaMarcha(
    obtenerRecorridoDisponible(rol),
  );

  return { guias, gruposRecorrido, iniciarGuia, iniciarRecorrido };
};