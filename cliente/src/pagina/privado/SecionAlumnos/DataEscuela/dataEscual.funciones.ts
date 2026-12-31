import type { AlumnoVinculado } from "../../../../servicio/principal.alumnos.fetch";
import type { HorarioClaseData } from "../../../../tipadosTs/horario";
import type { AsistenciaInscripcionRow } from "../../../../tipadosTs/asistencia.typado";

export interface OpcionAlumnoVista {
  key: number;
  value: string;
  etiqueta: string;
}

export interface AsistenciaHistorialVista {
  key: string;
  titulo: string;
  detalle: string;
  fecha: string;
}

export interface ProximaClaseVista {
  key: string;
  titulo: string;
  detalle: string;
  icono: "clock" | "check";
  esProxima: boolean;
}

/** Resuelve el DNI que debe quedar seleccionado en el selector de alumnos. */
export const resolverDniAlumnoSeleccionado = (
  alumnos: AlumnoVinculado[],
  dniAlumno: string | null,
): string =>
  alumnos.some((alumno) => String(alumno.dni_alumno) === dniAlumno)
    ? dniAlumno ?? ""
    : "";

/** Prepara las opciones accesibles del selector de alumnos vinculados. */
export const prepararOpcionesAlumnos = (
  alumnos: AlumnoVinculado[],
): OpcionAlumnoVista[] =>
  alumnos.map((alumno) => ({
    key: alumno.dni_alumno,
    value: String(alumno.dni_alumno),
    etiqueta: `${alumno.nombre} ${alumno.apellido} — DNI ${alumno.dni_alumno}`,
  }));

/** Formatea una fecha YYYY-MM-DD como DD/MM/YYYY. */
export const formatearFechaHistorial = (fecha: string): string => {
  if (!fecha) return "—";
  const [anio, mes, dia] = fecha.split("-");
  return `${dia}/${mes}/${anio}`;
};

/** Capitaliza el primer carácter del nombre de un día. */
export const capitalizarDia = (dia: string): string => {
  if (!dia) return "—";
  return dia.charAt(0).toUpperCase() + dia.slice(1);
};

/** Prepara las diez asistencias más recientes para su presentación. */
export const prepararUltimasAsistencias = (
  asistencias: AsistenciaInscripcionRow[] | null,
): AsistenciaHistorialVista[] =>
  (asistencias ?? []).slice(0, 10).map((asistencia, index) => ({
    key: `${asistencia.id_horario_clase}-${asistencia.fecha}-${index}`,
    titulo: `${asistencia.tipo_clase} — ${asistencia.nivel}`,
    detalle: `${capitalizarDia(asistencia.dia_semana)} · ${asistencia.hora} · ${asistencia.profesor} · ${asistencia.sala ?? "Sin sala"}`,
    fecha: formatearFechaHistorial(asistencia.fecha),
  }));

/** Prepara hasta siete horarios desde el día actual hasta el domingo. */
export const prepararProximasClases = (
  horarios: HorarioClaseData[] | null,
  diaActualIndice: number,
): ProximaClaseVista[] => {
  const diasJavaScript = [
    "domingo",
    "lunes",
    "martes",
    "miercoles",
    "jueves",
    "viernes",
    "sabado",
  ];
  const ordenDias = [
    "lunes",
    "martes",
    "miercoles",
    "jueves",
    "viernes",
    "sabado",
    "domingo",
  ];
  const diaActual = diasJavaScript[diaActualIndice];
  const indiceHoy = diaActual ? ordenDias.indexOf(diaActual) : -1;
  if (!horarios?.length || indiceHoy === -1) return [];

  const diasRestantes = ordenDias.slice(indiceHoy);
  return horarios
    .filter((horario) => diasRestantes.includes(horario.dia_semana))
    .sort((a, b) => {
      const diaA = diasRestantes.indexOf(a.dia_semana);
      const diaB = diasRestantes.indexOf(b.dia_semana);
      return diaA !== diaB
        ? diaA - diaB
        : a.hora_inicio.localeCompare(b.hora_inicio);
    })
    .slice(0, 7)
    .map((horario, index) => ({
      key: `${horario.id}-proxima-${index}`,
      titulo: `${horario.tipo_clase} — ${horario.nivel}`,
      detalle: `${capitalizarDia(horario.dia_semana)} · ${horario.hora_inicio}-${horario.hora_fin} · ${horario.nombre_profesor} · ${horario.sala ?? "Sin sala"}`,
      icono: index === 0 ? "clock" : "check",
      esProxima: index === 0,
    }));
};