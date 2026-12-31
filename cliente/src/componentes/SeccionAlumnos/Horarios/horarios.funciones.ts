import type { HorarioClaseData, DiaSemana } from "../../../tipadosTs/horario";

export const DIAS_ORDEN: DiaSemana[] = [
  "lunes",
  "martes",
  "miercoles",
  "jueves",
  "viernes",
  "sabado",
  "domingo",
];

export const DIAS_LABELS: Record<DiaSemana, string> = {
  lunes: "Lunes",
  martes: "Martes",
  miercoles: "Miércoles",
  jueves: "Jueves",
  viernes: "Viernes",
  sabado: "Sábado",
  domingo: "Domingo",
};

export const DIAS_LABELS_CORTO: Record<DiaSemana, string> = {
  lunes: "Lun",
  martes: "Mar",
  miercoles: "Mié",
  jueves: "Jue",
  viernes: "Vie",
  sabado: "Sáb",
  domingo: "Dom",
};

export interface DiaHorarioVista {
  dia: DiaSemana;
  etiqueta: string;
  etiquetaCorta: string;
  ariaLabel: string;
  clasesAriaLabel: string;
  clases: HorarioClaseVista[];
}

export interface HorarioClaseVista extends HorarioClaseData {
  nombreSala: string;
  detalleId: string;
  horarioTexto: string;
  horarioTextoLista: string;
}

/** Devuelve el nombre de sala con compatibilidad para ambos contratos de horarios. */
export const obtenerNombreSala = (horario: HorarioClaseData): string =>
  horario.sala || horario.sala_nombre || "Sin sala";

/** Devuelve las salas únicas de una lista de horarios, en orden alfabético. */
export const obtenerSalasUnicas = (horarios: HorarioClaseData[]): string[] =>
  Array.from(new Set(horarios.map(obtenerNombreSala))).sort();

/** Filtra los horarios por sala; una selección vacía conserva todos los horarios. */
export const filtrarHorariosPorSala = (
  horarios: HorarioClaseData[],
  salaSeleccionada: string,
): HorarioClaseData[] =>
  salaSeleccionada
    ? horarios.filter((horario) => obtenerNombreSala(horario) === salaSeleccionada)
    : horarios;

/** Prepara cada día semanal con sus etiquetas y horarios ordenados por hora. */
export const prepararDiasHorarios = (
  horarios: HorarioClaseData[],
): DiaHorarioVista[] =>
  DIAS_ORDEN.map((dia) => ({
    dia,
    etiqueta: DIAS_LABELS[dia],
    etiquetaCorta: DIAS_LABELS_CORTO[dia],
    ariaLabel: `Día ${DIAS_LABELS[dia]}`,
    clasesAriaLabel: `Clases de ${DIAS_LABELS[dia]}`,
    clases: horarios
      .filter((horario) => horario.dia_semana === dia)
      .sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio))
      .map((horario) => ({
        ...horario,
        nombreSala: obtenerNombreSala(horario),
        detalleId: `detalle-clase-${horario.id}`,
        horarioTexto: `${horario.hora_inicio}-${horario.hora_fin}`,
        horarioTextoLista: `${horario.hora_inicio} - ${horario.hora_fin} hs`,
      })),
  }));

/** Devuelve el mensaje vacío para la grilla según la sala seleccionada. */
export const obtenerMensajeVacioHorarios = (salaSeleccionada: string): string =>
  salaSeleccionada
    ? `No hay horarios para la sala "${salaSeleccionada}".`
    : "No hay horarios cargados para esta escuela.";