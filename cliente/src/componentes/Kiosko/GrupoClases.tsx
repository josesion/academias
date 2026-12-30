import type { LucideIcon } from "lucide-react";

import type { ClaseInfo } from "../../tipadosTs/asistencia.typado";
import { SinClases } from "../generales/SinClases/SinClases";
import { TarjetaClase } from "./TarjetaClase";

/**
 * Grupo de tarjetas para una sección (En curso / Próxima).
 * Muestra una tarjeta por clase, o un mensaje vacío si no hay clases.
 */
type GrupoClasesProps = {
	variante: "actual" | "proxima";
	etiqueta: string;
	Icono: LucideIcon;
	clases: ClaseInfo[];
	textoVacio: string;
};

/**
 * Renderiza las tarjetas de una sección de horarios o su estado vacío.
 * @param parametros - Configuración visual y clases de la sección.
 */
export const GrupoClases = ({
	variante,
	etiqueta,
	Icono,
	clases,
	textoVacio,
}: GrupoClasesProps) => {
	if (clases.length === 0) {
		return (
			<article className={`clase_card card-base ${variante} clase_card--vacia`}>
				<span className={`badge ${variante}`}>
					<Icono size={13} aria-hidden="true" />
					{etiqueta}
				</span>
				<div className="clase_contenido">
					<SinClases mensaje={textoVacio} />
				</div>
			</article>
		);
	}

	return (
		<div className="grupo_clases">
			{clases.map((clase, idx) => (
				<TarjetaClase
					key={`${variante}-${idx}`}
					variante={variante}
					etiqueta={etiqueta}
					Icono={Icono}
					clase={clase}
				/>
			))}
		</div>
	);
};
