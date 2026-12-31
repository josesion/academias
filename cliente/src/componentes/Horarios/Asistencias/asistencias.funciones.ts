import type { HorarioConAlumnos } from "../../../servicio/asistencia.fetch";
import type {
  ResultAsistencia,
  ResultClaseConAsistencia,
} from "../../../servicio/metrica.fetch";

export const VARIANTES_AVATAR = ["", "variante_1", "variante_2"];

/** Identifica la respuesta del servicio que indica que no hay una clase actual. */
export const esMensajeSinClaseActual = (mensaje: string | null): boolean =>
  mensaje?.toLowerCase().includes("sin datos de clase actual") ?? false;

export interface BadgeAsistenciaVista {
  clase: string;
  etiqueta: string;
  mostrarEcualizador: boolean;
}

export interface AlumnoAsistenciaVista {
  key: string;
  nombre: string;
  apellido: string;
  estado: ResultAsistencia["estado"];
  iniciales: string;
  varianteAvatar: string;
  ariaLabel: string;
  badge: BadgeAsistenciaVista;
}

export interface ClaseAsistenciaVista {
  id: number;
  nombre: string;
  horario: string;
  profesor: string;
  sala: string;
  expandida: boolean;
  claseCss: string;
  ariaLabel: string;
  tipoClase: string | null;
  nivel: string | null;
  presentes: number;
  presentesEtiqueta: string;
  alumnos: AlumnoAsistenciaVista[];
}

export interface HorarioAsistenciaVista {
  id: number;
  claseCss: string;
  expandido: boolean;
  enCurso: boolean;
  ariaLabel: string;
  hora: string;
  tipoClase: string;
  profesor: string;
  nivel: string;
  sala: string;
  alumnos: AlumnoAsistenciaVista[];
}

/** Devuelve las iniciales visibles para el avatar de una persona. */
export const obtenerIniciales = (nombreCompleto: string): string => {
  const partes = nombreCompleto.trim().split(" ");
  if (partes.length >= 2) {
    return `${partes[0].charAt(0)}${partes[partes.length - 1].charAt(0)}`.toUpperCase();
  }
  return partes[0]?.charAt(0).toUpperCase() ?? "?";
};

/** Separa el nombre completo del endpoint de horarios para su presentación. */
export const alumnoBackendASimple = (nombreCompleto: string) => {
  const partes = nombreCompleto.trim().split(" ");
  const apellido = partes.length >= 2 ? partes[partes.length - 1] : "";
  const nombre = partes.length >= 2 ? partes.slice(0, -1).join(" ") : partes[0];
  return { nombre, apellido };
};

/** Prepara el tono y la etiqueta visible de un estado de asistencia. */
export const prepararBadgeAsistencia = (
  estado: ResultAsistencia["estado"],
): BadgeAsistenciaVista => ({
  clase: estado === "Tardanza" ? "tardanza" : estado === "Ausente" ? "ausente" : "presente",
  etiqueta: estado,
  mostrarEcualizador: estado === "presente",
});

/** Prepara datos accesibles y visuales para los alumnos de un acordeón. */
export const prepararAlumnosAsistencia = (
  alumnos: ResultAsistencia[],
): AlumnoAsistenciaVista[] =>
  alumnos.map((alumno, index) => {
    const nombreCompleto = `${alumno.nombre} ${alumno.apellido}`;
    return {
      ...alumno,
      key: `${nombreCompleto}-${index}`,
      iniciales: obtenerIniciales(nombreCompleto),
      varianteAvatar: VARIANTES_AVATAR[index % VARIANTES_AVATAR.length],
      ariaLabel: nombreCompleto,
      badge: prepararBadgeAsistencia(alumno.estado),
    };
  });

/** Prepara los acordeones de clases en curso y sus datos relacionados. */
export const prepararClasesAsistencia = (
  asistencia: ResultClaseConAsistencia[],
  horarios: HorarioConAlumnos[],
  expandidas: Set<number>,
): ClaseAsistenciaVista[] =>
  asistencia.map((clase) => {
    const horarioRelacionado = horarios.find(
      (horario) => horario.id_horario_clase === clase.id_clase,
    );
    const presentes = clase.alumnos.filter(
      (alumno) => (alumno.estado ?? "presente") === "presente",
    ).length;
    return {
      id: clase.id_clase,
      nombre: clase.nombre_clase,
      horario: clase.horario,
      profesor: clase.nombre_profesor,
      sala: clase.sala,
      expandida: expandidas.has(clase.id_clase),
      claseCss: `clase_item en_curso ${expandidas.has(clase.id_clase) ? "expandido" : ""}`,
      ariaLabel: `${clase.horario} ${clase.nombre_clase}, profesor ${clase.nombre_profesor}${horarioRelacionado ? `, tipo ${horarioRelacionado.tipo_clase}, nivel ${horarioRelacionado.nivel}` : ""}, sala ${clase.sala}`,
      tipoClase: horarioRelacionado?.tipo_clase ?? null,
      nivel: horarioRelacionado?.nivel ?? null,
      presentes,
      presentesEtiqueta: `${presentes} presente${presentes > 1 ? "s" : ""}`,
      alumnos: prepararAlumnosAsistencia(clase.alumnos),
    };
  });

/** Prepara los acordeones de horarios del día y sus alumnos presentes. */
export const prepararHorariosAsistencia = (
  horarios: HorarioConAlumnos[],
  idsClasesEnCurso: Set<number>,
  expandidos: Set<number>,
): HorarioAsistenciaVista[] =>
  horarios.map((horario) => {
    const expandido = expandidos.has(horario.id_horario_clase);
    const sala = horario.sala ?? "Sin sala";
    const alumnos = horario.alumnos.map((alumno, index) => {
      const datos = alumnoBackendASimple(alumno.nombre_completo);
      return {
        ...datos,
        key: String(alumno.dni_alumno),
        estado: "presente" as const,
        iniciales: obtenerIniciales(alumno.nombre_completo),
        varianteAvatar: VARIANTES_AVATAR[index % VARIANTES_AVATAR.length],
        ariaLabel: alumno.nombre_completo,
        badge: prepararBadgeAsistencia("presente"),
      };
    });
    return {
      id: horario.id_horario_clase,
      claseCss: `horario_item ${idsClasesEnCurso.has(horario.id_horario_clase) ? "en_curso" : ""} ${expandido ? "expandido" : ""}`,
      expandido,
      enCurso: idsClasesEnCurso.has(horario.id_horario_clase),
      ariaLabel: `${horario.hora_inicio} a ${horario.hora_fin}, ${horario.tipo_clase}, profesor ${horario.profesor}, nivel ${horario.nivel}, sala ${sala}`,
      hora: `${horario.hora_inicio} — ${horario.hora_fin}`,
      tipoClase: horario.tipo_clase,
      profesor: horario.profesor,
      nivel: horario.nivel,
      sala,
      alumnos,
    };
  });

/** Alterna un identificador en un conjunto de acordeones expandidos. */
export const alternarIdExpandido = (idsActuales: Set<number>, id: number): Set<number> => {
  const siguientes = new Set(idsActuales);
  if (siguientes.has(id)) siguientes.delete(id);
  else siguientes.add(id);
  return siguientes;
};

/** Devuelve la etiqueta de estado de clases según el resultado de asistencia. */
export const obtenerEstadoClase = (
  asistencia: ResultClaseConAsistencia[],
): "EN CURSO" | "SIN CURSO" =>
  asistencia.length > 0 ? "EN CURSO" : "SIN CURSO";

/** Devuelve el total de alumnos presentes representados en las clases. */
export const contarAlumnosAsistencia = (asistencia: ResultClaseConAsistencia[]): number =>
  asistencia.reduce((total, clase) => total + clase.alumnos.length, 0);

/** Devuelve la etiqueta resumida para la cantidad de clases en curso. */
export const obtenerEtiquetaClases = (
  asistencia: ResultClaseConAsistencia[],
): string =>
  asistencia.length > 0
    ? `${asistencia.length} clase${asistencia.length > 1 ? "s" : ""}`
    : "Sin clase";