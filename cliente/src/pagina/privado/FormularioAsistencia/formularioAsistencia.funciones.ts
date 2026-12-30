import type {
	ClaseInfo,
	DataHorarioAsistencia,
	ResultadoClaseEnCruso,
	ResultadoClaseProxima,
	ResultErrorAsistencia,
	DataResultErrrorAsistencia,
} from "../../../tipadosTs/asistencia.typado";

/**
 * Comprueba que un valor tenga los campos mínimos de un horario en curso.
 * @param horario - Valor recibido desde la respuesta del kiosco.
 */
const esHorarioValido = (horario: unknown): horario is ResultadoClaseEnCruso =>
	typeof horario === "object" &&
	horario !== null &&
	"id_horario_en_clase" in horario &&
	"nombre_clase" in horario &&
	"hora_inicio" in horario;

/**
 * Comprueba que un valor tenga los campos mínimos de un horario próximo.
 * @param horario - Valor recibido desde la respuesta del kiosco.
 */
const esProximaClaseValida = (
	horario: unknown,
): horario is ResultadoClaseProxima =>
	typeof horario === "object" &&
	horario !== null &&
	"id_horario_prox_clase" in horario &&
	"nombre_clase" in horario &&
	"hora_inicio" in horario;

/**
 * Prepara los horarios en curso para las tarjetas y selectores del kiosco.
 * @param horarios - Resultado recibido para las clases en curso.
 */
export const prepararClasesEnCurso = (
	horarios: ResultadoClaseEnCruso[] | ResultErrorAsistencia,
): ClaseInfo[] =>
	Array.isArray(horarios)
		? horarios.filter(esHorarioValido).map((clase) => ({
				nombre_clase: clase.nombre_clase,
				hora_inicio: clase.hora_inicio,
				hora_fin: clase.hora_fin,
				sala: clase.sala,
				id: clase.id_horario_en_clase,
			}))
		: [];

/**
 * Prepara los próximos horarios para las tarjetas y selectores del kiosco.
 * @param horarios - Resultado recibido para las clases próximas.
 */
export const prepararClasesProximas = (
	horarios: ResultadoClaseProxima[] | ResultErrorAsistencia,
): ClaseInfo[] =>
	Array.isArray(horarios)
		? horarios.filter(esProximaClaseValida).map((clase) => ({
				nombre_clase: clase.nombre_clase,
				hora_inicio: clase.hora_inicio,
				hora_fin: clase.hora_fin,
				sala: clase.sala,
				id: clase.id_horario_prox_clase,
			}))
		: [];

/**
 * Prepara horarios elegibles del PIN para el selector de clase.
 * @param horarios - Datos de horarios asociados a la búsqueda del PIN.
 */
export const prepararHorariosPIN = (
	horarios: DataHorarioAsistencia[] | DataResultErrrorAsistencia,
): ClaseInfo[] =>
	Array.isArray(horarios)
		? horarios
				.filter(
					(horario): horario is DataHorarioAsistencia =>
						"id_horario_clase" in horario &&
						"nombre_clase" in horario &&
						"hora_inicio" in horario,
				)
				.map((clase) => ({
					nombre_clase: clase.nombre_clase,
					hora_inicio: clase.hora_inicio,
					hora_fin: clase.hora_fin,
					sala: clase.sala,
					id: clase.id_horario_clase,
				}))
		: [];

/**
 * Usa los horarios elegibles del alumno o, si no hay, las clases en curso.
 * @param horariosPIN - Horarios disponibles para el alumno identificado.
 * @param clasesEnCurso - Clases actuales mostradas en el kiosco.
 */
export const prepararHorariosSelectorPIN = (
	horariosPIN: ClaseInfo[],
	clasesEnCurso: ClaseInfo[],
): ClaseInfo[] =>
	horariosPIN.length > 0 ? horariosPIN : clasesEnCurso;

/**
 * Busca la clase seleccionada para generar su código QR.
 * @param id - Identificador seleccionado en el selector.
 * @param tipo - Indica si pertenece a clases en curso o próximas.
 * @param clasesEnCurso - Clases actuales disponibles.
 * @param clasesProximas - Clases próximas disponibles.
 */
export const obtenerClaseQRSeleccionada = (
	id: number | null,
	tipo: "curso" | "proxima" | null,
	clasesEnCurso: ClaseInfo[],
	clasesProximas: ClaseInfo[],
): ClaseInfo | null => {
	if (id == null || tipo == null) return null;
	const clases = tipo === "curso" ? clasesEnCurso : clasesProximas;
	return clases.find((clase) => clase.id === id) ?? null;
};