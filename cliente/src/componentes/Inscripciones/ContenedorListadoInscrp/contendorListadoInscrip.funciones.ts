import { obtenerEstadoVigencia } from "../../../utils/fecha";
import type { InscripcionListado } from "../ElementoListadoInscrip/ElementoListado";

interface FilaListadoInscripcion {
  inscripcion: InscripcionListado;
  vigenciaCalculada: string;
}

interface AccionListadoVacio {
  label: string;
  onClick: () => void;
}

interface DatosListadoInscripciones {
  filas: FilaListadoInscripcion[];
  sinResultados: boolean;
  accionVacia?: AccionListadoVacio;
}

/** Prepara filas y estado vacío del historial antes de renderizar el contenedor. */
export const prepararDatosListadoInscripciones = (
  data: InscripcionListado[],
  abrirInscribir?: () => void,
): DatosListadoInscripciones => ({
  filas: data.map((inscripcion) => ({
    inscripcion,
    vigenciaCalculada: obtenerEstadoVigencia(
      inscripcion.vigencia,
      inscripcion.clases_usadas,
      inscripcion.clases_totales,
    ),
  })),
  sinResultados: data.length === 0,
  accionVacia: abrirInscribir
    ? { label: "Nueva inscripción", onClick: abrirInscribir }
    : undefined,
});