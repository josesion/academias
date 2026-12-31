import type { PasoRecorridoAyuda } from "../../../tipadosTs/ayuda.typado";

export interface GrupoRecorridoPuestaMarcha {
  etapa: string;
  pasos: PasoRecorridoAyuda[];
}

/** Agrupa las etapas del recorrido en el orden recomendado del catálogo. */
export const agruparRecorridoPuestaMarcha = (
  pasos: PasoRecorridoAyuda[],
): GrupoRecorridoPuestaMarcha[] => {
  const grupos = new Map<string, PasoRecorridoAyuda[]>();
  pasos.forEach((paso) => {
    const grupo = grupos.get(paso.etapa) ?? [];
    grupo.push(paso);
    grupos.set(paso.etapa, grupo);
  });
  return Array.from(grupos, ([etapa, pasosEtapa]) => ({ etapa, pasos: pasosEtapa }));
};