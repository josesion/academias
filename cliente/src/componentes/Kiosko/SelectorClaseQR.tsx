import { DoorOpen } from "lucide-react";

import type { ClaseInfo } from "../../tipadosTs/asistencia.typado";
import { SinClases } from "../generales/SinClases/SinClases";
import { prepararOpcionesClaseQR } from "./selectorClaseQR.funciones";

/**
 * Selector de clase para la pestaña QR: combina clases en curso y próximas.
 */
type SelectorClaseQRProps = {
	clasesEnCurso: ClaseInfo[];
	clasesProximas: ClaseInfo[];
	seleccionada: number | null;
	tipoSeleccionado: "curso" | "proxima" | null;
	onSeleccionar: (id: number, tipo: "curso" | "proxima") => void;
};

/** Renderiza las clases elegibles para generar un código QR. */
export const SelectorClaseQR = ({
	clasesEnCurso,
	clasesProximas,
	seleccionada,
	tipoSeleccionado,
	onSeleccionar,
}: SelectorClaseQRProps) => {
	const todasClases = prepararOpcionesClaseQR(clasesEnCurso, clasesProximas);

	if (todasClases.length === 0) {
		return (
			<div className="selector_qr_vacio">
				<SinClases mensaje="No hay clases disponibles para generar QR" />
			</div>
		);
	}

	return (
		<fieldset className="selector_clase">
			<legend>
				<DoorOpen size={16} aria-hidden="true" />
				<span>Seleccioná la clase para generar el QR</span>
			</legend>
			<div className="selector_clase_opciones">
				{todasClases.map((clase) => (
						<button
							key={`${clase.tipo}-${clase.id}`}
							type="button"
							className={`selector_clase_opcion${clase.id === seleccionada && clase.tipo === tipoSeleccionado ? " seleccionada" : ""}`}
							onClick={() => onSeleccionar(clase.id, clase.tipo)}
							aria-pressed={
								clase.id === seleccionada && clase.tipo === tipoSeleccionado
							}
						>
							<span className="selector_clase_etiqueta">{clase.etiqueta}</span>
							<span className="selector_clase_nombre">{clase.nombre}</span>
							<span className="selector_clase_detalle">
								{clase.hora}
								{clase.sala ? ` · ${clase.sala}` : ""}
							</span>
						</button>
				))}
			</div>
		</fieldset>
	);
};
