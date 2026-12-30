import type { ClaseInfo } from "../../tipadosTs/asistencia.typado";

/** Datos de presentación de una clase en el selector QR. */
export type OpcionClaseQR = {
	id: number;
	nombre: string;
	hora: string;
	sala?: string;
	tipo: "curso" | "proxima";
	etiqueta: string;
};

/**
 * Prepara las clases actuales y próximas para el selector de códigos QR.
 * @param clasesEnCurso - Clases que están en curso.
 * @param clasesProximas - Clases que siguen en el horario del día.
 */
export const prepararOpcionesClaseQR = (
	clasesEnCurso: ClaseInfo[],
	clasesProximas: ClaseInfo[],
): OpcionClaseQR[] => [
	...clasesEnCurso.map((clase) => ({
		id: clase.id,
		nombre: clase.nombre_clase,
		hora: `${clase.hora_inicio} – ${clase.hora_fin}`,
		sala: clase.sala,
		tipo: "curso" as const,
		etiqueta: "En curso",
	})),
	...clasesProximas.map((clase) => ({
		id: clase.id,
		nombre: clase.nombre_clase,
		hora: `${clase.hora_inicio} – ${clase.hora_fin}`,
		sala: clase.sala,
		tipo: "proxima" as const,
		etiqueta: "Próxima",
	})),
];