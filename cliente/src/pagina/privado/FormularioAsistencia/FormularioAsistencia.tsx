import {
	CalendarClock,
	Clock3,
	UserCheck,
	CalendarDays,
} from "lucide-react";

// Componentes generales
import { CompoError } from "../../../componentes/generales/Error/Error";
import { Boton } from "../../../componentes/generales/Boton/Boton";
import { Inputs } from "../../../componentes/generales/Inputs/Inputs";
import { ComponenteCargando } from "../../../componentes/generales/Cargando/Cargando";

// Componentes del kiosko
import { GeneradorQR } from "../../../componentes/Kiosko/GeneradorQR";
import { GrupoClases } from "../../../componentes/Kiosko/GrupoClases";
import { SelectorClase } from "../../../componentes/Kiosko/SelectorClase";
import { SelectorClaseQR } from "../../../componentes/Kiosko/SelectorClaseQR";
import { ExitoAsistencia } from "../../../componentes/Kiosko/ExitoAsistencia";
import { PestañasKiosko } from "../../../componentes/Kiosko/PestañasKiosko";

// Hook
import { useAsistenciaSet } from "../../../hookNegocios/asistencia";
import { useAyudaAdaptador } from "../../../hooks/ayuda/useAyudaInteractiva";
import type { Pestaña } from "../../../componentes/Kiosko/PestañasKiosko";
import {
	obtenerClaseQRSeleccionada,
	prepararClasesEnCurso,
	prepararClasesProximas,
	prepararHorariosPIN,
	prepararHorariosSelectorPIN,
} from "./formularioAsistencia.funciones";

// CSS
import "./formularioAsistencia.css";

/** Pantalla del kiosco para consultar y registrar asistencia por PIN o QR. */
export const FormularioAsistencia = () => {
	const {
		state,
		pestañaActiva,
		setPestañaActiva,
		qrClaseId,
		qrClaseTipo,
		inputDniRef,
		qrRef,
		handleCachearAlumno,
		handleResgistrarAsistencia,
		handleSeleccionarClase,
		handleSeleccionarClaseQR,
	} = useAsistenciaSet();
	useAyudaAdaptador<Pestaña>("abrir-pin", setPestañaActiva, "pin");
	useAyudaAdaptador<Pestaña>("abrir-qr", setPestañaActiva, "qr");
	const clasesEnCurso = prepararClasesEnCurso(state.claseEnCurso);
	const clasesProximas = prepararClasesProximas(state.claseProxima);
	const horariosSelectorPIN = prepararHorariosSelectorPIN(
		prepararHorariosPIN(state.dataAsistencia.dataHorario),
		clasesEnCurso,
	);
	const qrClaseSeleccionada = obtenerClaseQRSeleccionada(
		qrClaseId,
		qrClaseTipo,
		clasesEnCurso,
		clasesProximas,
	);

	return (
		<div className="asistencia_kiosco">
			<header className="asistencia_header">
				<h1>{state.nombreEscuela}</h1>
				<p>Registro automático de asistencia</p>
			</header>

			<main className="asistencia_panel">
				<section
					className="asistencia_clases"
					aria-label="Clases de hoy"
					aria-busy={state.cargandoClases}
					data-tour="asistencia-clases"
				>
					{state.cargandoClases ? (
						<div className="asistencia_clases_estado">
							<ComponenteCargando local />
						</div>
					) : state.errorClases ? (
						<div className="asistencia_clases_estado">
							<CompoError mensaje={state.errorClases} />
						</div>
					) : (
						<>
							<GrupoClases
								variante="actual"
								etiqueta="En curso"
								Icono={Clock3}
								clases={clasesEnCurso}
								textoVacio="Sin clase en curso"
							/>

							<GrupoClases
								variante="proxima"
								etiqueta="Próxima"
								Icono={CalendarDays}
								clases={clasesProximas}
								textoVacio="Sin más clases por hoy"
							/>
						</>
					)}
				</section>

				{/* Pestañas PIN / QR */}
				<PestañasKiosko activa={pestañaActiva} onChange={setPestañaActiva} />

				{/* Panel PIN */}
				{pestañaActiva === "pin" && (
					<section
						className="asistencia_accion"
						id="panel-pin"
						role="tabpanel"
						aria-labelledby="tab-pin"
					>
						<h2 className="titulo_accion" id="asistencia_titulo">
							<UserCheck size={18} aria-hidden="true" />
							<span>Identificación del alumno</span>
						</h2>

						<Inputs
							label="Ingrese su PIN de asistencia"
							placeholder="Ej: 2372"
							name="pin_asistencia"
							type="text"
							inputMode="numeric"
							maxLength={4}
							ref={inputDniRef}
							value={state.registroAsistencia.pin_asistencia}
							readonly={false}
							onChange={handleCachearAlumno}
							dataTour="asistencia-pin"
						/>
						{state.cargandoConsultaPin && (
							<p
								className="asistencia_consulta_pin"
								role="status"
								aria-live="polite"
								aria-busy="true"
							>
								Consultando alumno…
							</p>
						)}

						{/* Permite elegir la clase antes o después de ingresar el PIN */}
						{horariosSelectorPIN.length > 0 && (
							<SelectorClase
								horarios={horariosSelectorPIN}
								seleccionada={state.claseSeleccionada}
								onSeleccionar={handleSeleccionarClase}
							/>
						)}

						<dl className="estado_inscripcion">
							<div className="estado_card">
								<dt>Vencimiento</dt>
								<dd>{state.dataInscripcion?.vencimiento || "----/--/--"}</dd>
							</div>

							<div className="estado_card">
								<dt>Clases restantes</dt>
								{/* ?? y no ||: con 0 clases restantes tiene que mostrar "0" */}
								<dd>{state.dataInscripcion?.clases_restantes ?? "-"}</dd>
							</div>
						</dl>

						<Boton
							clase="aceptar"
							texto="Registrar asistencia"
							logo="Go"
							disable={
								state.cargandoRegistro || state.cargandoConsultaPin
							}
							cargando={state.cargandoRegistro}
							onClick={handleResgistrarAsistencia}
							dataTour="asistencia-registrar"
						/>

						{state.errorGenerico && (
							<CompoError mensaje={state.errorGenerico} />
						)}
					</section>
				)}

				{/* Panel QR */}
				{pestañaActiva === "qr" && (
					<section
						className="asistencia_accion"
						id="panel-qr"
						role="tabpanel"
						aria-labelledby="tab-qr"
					>
						<h2 className="titulo_accion">
							<CalendarClock size={18} aria-hidden="true" />
							<span>Código QR de asistencia</span>
						</h2>

						{state.cargandoClases ? (
							<div className="asistencia_clases_estado">
								<ComponenteCargando local />
							</div>
						) : state.errorClases ? (
							<CompoError mensaje={state.errorClases} />
						) : (
							<SelectorClaseQR
								clasesEnCurso={clasesEnCurso}
								clasesProximas={clasesProximas}
								seleccionada={qrClaseId}
								tipoSeleccionado={qrClaseTipo}
								onSeleccionar={handleSeleccionarClaseQR}
							/>
						)}

						{!state.cargandoClases &&
							!state.errorClases &&
							qrClaseSeleccionada && (
								<div ref={qrRef}>
									<GeneradorQR
										idHorarioClase={qrClaseSeleccionada.id}
										nombreClase={qrClaseSeleccionada.nombre_clase}
										horaInicio={qrClaseSeleccionada.hora_inicio}
										horaFin={qrClaseSeleccionada.hora_fin}
										sala={qrClaseSeleccionada.sala}
									/>
								</div>
							)}
					</section>
				)}
			</main>

			{state.exitoAsistencia && <ExitoAsistencia />}
		</div>
	);
};
