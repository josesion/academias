import { useMemo, useState } from "react";
import type { HorarioConAlumnos } from "../../servicio/asistencia.fetch";
import type {
  ResultClase,
  ResultClaseConAsistencia,
} from "../../servicio/metrica.fetch";
import {
  alternarIdExpandido,
  contarAlumnosAsistencia,
  obtenerEstadoClase,
  obtenerEtiquetaClases,
  prepararClasesAsistencia,
  prepararHorariosAsistencia,
} from "../../componentes/Horarios/Asistencias/asistencias.funciones";

interface UseEstadoAsistenciasParams {
  asistencia: ResultClaseConAsistencia[];
  clases: ResultClase[] | null;
  horariosDelDia: HorarioConAlumnos[];
}

/** Administra acordeones y prepara el estado visible de asistencia y horarios. */
export const useEstadoAsistencias = ({
  asistencia,
  clases,
  horariosDelDia,
}: UseEstadoAsistenciasParams) => {
  const [clasesExpandidas, setClasesExpandidas] = useState<Set<number>>(
    () => new Set(),
  );
  const [horariosExpandidos, setHorariosExpandidos] = useState<Set<number>>(
    () => new Set(),
  );

  const idsClasesEnCurso = useMemo(
    () => new Set((clases ?? []).map((clase) => clase.id_clase)),
    [clases],
  );
  const clasesVista = useMemo(
    () => prepararClasesAsistencia(asistencia, horariosDelDia, clasesExpandidas),
    [asistencia, horariosDelDia, clasesExpandidas],
  );
  const horariosVista = useMemo(
    () => prepararHorariosAsistencia(horariosDelDia, idsClasesEnCurso, horariosExpandidos),
    [horariosDelDia, idsClasesEnCurso, horariosExpandidos],
  );

  /** Alterna la expansión de una clase en curso. */
  const toggleClase = (id: number) => {
    setClasesExpandidas((actuales) => alternarIdExpandido(actuales, id));
  };

  /** Alterna la expansión de un horario del día. */
  const toggleHorario = (id: number) => {
    setHorariosExpandidos((actuales) => alternarIdExpandido(actuales, id));
  };

  return {
    clasesVista,
    horariosVista,
    totalPresentes: contarAlumnosAsistencia(asistencia),
    etiquetaClases: obtenerEtiquetaClases(asistencia),
    estadoClase: obtenerEstadoClase(asistencia),
    toggleClase,
    toggleHorario,
  };
};