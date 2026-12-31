import { useMemo, useState, type ChangeEvent } from "react";
import type { HorarioClaseData } from "../../tipadosTs/horario";
import {
  filtrarHorariosPorSala,
  obtenerMensajeVacioHorarios,
  obtenerSalasUnicas,
  prepararDiasHorarios,
} from "../../componentes/SeccionAlumnos/Horarios/horarios.funciones";

/** Controla la selección de sala y prepara los datos de vista de la grilla. */
export const useGrillaHorarios = (horarios: HorarioClaseData[]) => {
  const [salaSeleccionada, setSalaSeleccionada] = useState("");

  const salasUnicas = useMemo(() => obtenerSalasUnicas(horarios), [horarios]);
  const horariosFiltrados = useMemo(
    () => filtrarHorariosPorSala(horarios, salaSeleccionada),
    [horarios, salaSeleccionada],
  );
  const diasHorarios = useMemo(
    () => prepararDiasHorarios(horariosFiltrados),
    [horariosFiltrados],
  );
  const mensajeVacio = obtenerMensajeVacioHorarios(salaSeleccionada);

  /** Actualiza la sala seleccionada desde el selector de la grilla. */
  const cambiarSala = (evento: ChangeEvent<HTMLSelectElement>) => {
    setSalaSeleccionada(evento.target.value);
  };

  return {
    salaSeleccionada,
    salasUnicas,
    horariosFiltrados,
    diasHorarios,
    mensajeVacio,
    cambiarSala,
  };
};