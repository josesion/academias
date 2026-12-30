import { CalendarX } from "lucide-react";

import "./sinClases.css";

type SinClasesProps = {
	mensaje: string;
};

/**
 * Muestra un estado vacío específico para una sección de clases.
 * @param mensaje - Explica qué tipo de clases no está disponible.
 */
export const SinClases = ({ mensaje }: SinClasesProps) => (
	<div className="sin_clases_estado" role="status" aria-live="polite">
		<CalendarX size={20} aria-hidden="true" />
		<span>{mensaje}</span>
	</div>
);