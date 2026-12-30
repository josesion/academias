import { useEffect, useContext, useReducer, useRef, useState } from "react";
import { RutasProtegidasContext } from "../contexto/protectRutas";
import { useActualizarAlEnfocar } from "../utils/useActulizarFocus";
import { initialState, asistenciaReducer } from "../reducers/asistenciaReducer";
import { initialStateMetricas, metricasReducer } from "../reducers/metricasReducer";
import { peticionComunicacion } from "../utils/canalComunicacion";
import type { ApiResponse } from "../utils/apiFetch";
import type * as TipadoAsistencia from "../tipadosTs/asistencia.typado";

interface DataUseAsistenciaConfig {
	servicios: {
		asistenciaHorarios: (
			data: TipadoAsistencia.AsistenciaFechas,
		) => Promise<ApiResponse<TipadoAsistencia.ResulClases_curso_proxima>>;
		registroAsistencia: (
			data: TipadoAsistencia.RegistroAsistencia,
		) => Promise<ApiResponse<TipadoAsistencia.ResultRegistroAsistencia>>;
		obtenerDataAsistencia: (
			data: TipadoAsistencia.DataAsistencia,
		) => Promise<ApiResponse<TipadoAsistencia.ResultDataAsistencia>>;
	};
	inicalFiltroAlumno: Pick<TipadoAsistencia.BusquedaAlumno, "pin_asistencia">;
}

/**
 * Coordina la consulta de horarios, búsqueda por PIN y registro de asistencia.
 * @param config - Servicios y filtros iniciales del flujo de asistencia.
 */
export const useAsistenciaLogica = (config: DataUseAsistenciaConfig) => {
	const { rol } = useContext(RutasProtegidasContext);
	const servicioAsistenciaHorarios = config.servicios.asistenciaHorarios;
	const [, disparchMetricas] = useReducer(
		metricasReducer,
		initialStateMetricas(),
	);
	const [state, dispatch] = useReducer(asistenciaReducer, initialState());
	const [pestañaActiva, setPestañaActiva] = useState<"pin" | "qr">("pin");
	const [qrClaseId, setQrClaseId] = useState<number | null>(null);
	const [qrClaseTipo, setQrClaseTipo] = useState<"curso" | "proxima" | null>(
		null,
	);
	const inputDniRef = useRef<HTMLInputElement>(null);
	const qrRef = useRef<HTMLDivElement>(null);
	const consultaPinIdRef = useRef(0);
	const registroEnCursoRef = useRef(false);


	/**
	 * Actualiza el PIN y consulta los datos del alumno al completar cuatro dígitos.
	 * @param event - Cambio del campo PIN.
	 */
	const handleCachearAlumno = async (
		event: React.ChangeEvent<HTMLInputElement>,
	) => {
		const { name, value } = event.target;
		dispatch({
			type: "SET_REGISTRO_ASISTENCIA",
			payload: { ...state.registroAsistencia, [name]: value },
		});

		if (name !== "pin_asistencia") return;

		const consultaPinId = ++consultaPinIdRef.current;
		if (value.length !== 4) {
			dispatch({ type: "SET_CARGANDO_CONSULTA_PIN", payload: false });
			dispatch({ type: "SET_PEAJE_RESET" });
			return;
		}

		dispatch({ type: "SET_CARGANDO_CONSULTA_PIN", payload: true });
		dispatch({ type: "SET_PEAJE_RESET" });
		try {
			const resultado = await config.servicios.obtenerDataAsistencia({
				pin_asistencia: value,
				estado: state.registroAsistencia.estado,
			});
			if (consultaPinId !== consultaPinIdRef.current) return;

			if (
				!resultado.error &&
				resultado.code === "ASISTENCIA_OK" &&
				"id_inscripcion" in resultado.data.dataInscripcion
			) {
				dispatch({
					type: "SET_ASISTENCIA_OK",
					payload: {
						dataAsistencia: resultado.data,
						dataInscripcion: resultado.data.dataInscripcion,
						errorGenerico: null,
					},
				});
				return;
			}

			const mensaje = resultado.message || "Error desconocido";
			dispatch({
				type: "SET_ASISTENCIA_FALLO",
				payload: {
					dataAsistencia: {
						dataHorario: {
							error: true,
							message: mensaje,
							code: resultado.code || "UNKNOWN_ERROR",
						},
						dataInscripcion: {
							error: true,
							message: mensaje,
							code: resultado.code || "UNKNOWN_ERROR",
						},
					},
					erroGenerico: mensaje,
					dataInscripcion: null,
				},
			});
		} catch (error) {
			if (consultaPinId !== consultaPinIdRef.current) return;
			const mensaje =
				error instanceof Error && error.message
					? error.message
					: "No se pudieron consultar los datos del alumno.";
			dispatch({
				type: "SET_ASISTENCIA_FALLO",
				payload: {
					dataAsistencia: {
						dataHorario: { error: true, message: mensaje, code: "ERROR_CONSULTA" },
						dataInscripcion: { error: true, message: mensaje, code: "ERROR_CONSULTA" },
					},
					erroGenerico: mensaje,
					dataInscripcion: null,
				},
			});
		} finally {
			if (consultaPinId === consultaPinIdRef.current) {
				dispatch({ type: "SET_CARGANDO_CONSULTA_PIN", payload: false });
			}
		}
	};

	/** Registra la asistencia de la clase elegida para el alumno identificado. */
	const handleResgistrarAsistencia = async () => {
		if (registroEnCursoRef.current) return;

		const horarios = state.dataAsistencia.dataHorario;
		let idHorarioClase: number | undefined;
		if (Array.isArray(horarios) && horarios.length > 0) {
			if (state.claseSeleccionada != null) {
				idHorarioClase = horarios.find(
					(horario) => horario.id_horario_clase === state.claseSeleccionada,
				)?.id_horario_clase;
			} else if (horarios.length === 1) {
				idHorarioClase = horarios[0].id_horario_clase;
			}
		} else if (
			"id_horario_clase" in state.dataAsistencia.dataHorario &&
			typeof state.dataAsistencia.dataHorario.id_horario_clase === "number"
		) {
			idHorarioClase = state.dataAsistencia.dataHorario.id_horario_clase;
		}

		if (idHorarioClase == null) {
			dispatch({
				type: "SET_ERROR_GENERICO",
				payload: "Seleccioná la clase a la que querés asistir",
			});
			return;
		}

		const inscripcion = state.dataAsistencia.dataInscripcion;
		if (!("id_inscripcion" in inscripcion)) {
			dispatch({
				type: "SET_ERROR_GENERICO",
				payload: "No se puede registrar: Datos incompletos",
			});
			return;
		}

		registroEnCursoRef.current = true;
		dispatch({ type: "SET_CARGANDO_REGISTRO", payload: true });
		dispatch({ type: "SET_ERROR_GENERICO", payload: null });
		try {
			const resultado = await config.servicios.registroAsistencia({
				pin_asistencia: state.registroAsistencia.pin_asistencia,
				dni_alumno: inscripcion.dni_alumno,
				estado: state.registroAsistencia.estado,
				id_horario_clase: idHorarioClase,
				id_inscripcion: inscripcion.id_inscripcion,
			});

			if (!resultado.error && resultado.code === "ASISTENCIA_OK") {
				dispatch({ type: "SET_REGISTRO_ASISTENCIA_OK" });
				peticionComunicacion({
					nombreCanal: "canal_actualizar_metricas_asistencia",
					mensaje: "ACTUALIZAR",
					dispatchError: disparchMetricas,
					error: "SET_ERROR_ACTUALIZAR",
				});
				setTimeout(() => {
					dispatch({ type: "SET_EXITOSA_ASISTENCIA", payload: false });
				}, 3000);
			} else {
				dispatch({
					type: "SET_ERROR_GENERICO",
					payload: resultado.message || "Error desconocido",
				});
			}
		} catch (error) {
			const mensaje =
				error instanceof Error && error.message
					? error.message
					: "No se pudo registrar la asistencia.";
			dispatch({ type: "SET_ERROR_GENERICO", payload: mensaje });
		} finally {
			registroEnCursoRef.current = false;
			dispatch({ type: "SET_CARGANDO_REGISTRO", payload: false });
		}
	};

	useEffect(() => {
		let activo = true;
		let consultaEnCurso = false;

		const consultarClases = async () => {
			if (consultaEnCurso) return;
			consultaEnCurso = true;
			try {
				const respuesta = await servicioAsistenciaHorarios({
					estado: "activos",
				});
				if (!activo) return;

				if (respuesta.error) {
					if (String(respuesta.code || "").startsWith("NO_ACTIVE_")) {
						dispatch({
							type: "SET_CARTELES_OK",
							payload: { claseEnCurso: [], claseProxima: [] },
						});
						return;
					}
					dispatch({
						type: "SET_ERROR_CLASES",
						payload: respuesta.message || "No se pudieron cargar las clases.",
					});
					return;
				}
				if (!respuesta.data) {
					dispatch({
						type: "SET_ERROR_CLASES",
						payload: "No se recibieron los horarios de clases.",
					});
					return;
				}

				const resultados = [
					respuesta.data.enCursoClase,
					respuesta.data.proximaClase,
				];
				const errorReal = resultados.find(
					(resultado): resultado is TipadoAsistencia.ResultErrorAsistencia =>
						!Array.isArray(resultado) &&
						!(
							resultado.error === true &&
							String(resultado.code || "").startsWith("NO_ACTIVE_")
						),
				);
				if (errorReal) {
					dispatch({
						type: "SET_ERROR_CLASES",
						payload: errorReal.message || "No se pudieron cargar las clases.",
					});
					return;
				}

				dispatch({
					type: "SET_CARTELES_OK",
					payload: {
						claseEnCurso: Array.isArray(respuesta.data.enCursoClase)
							? respuesta.data.enCursoClase
							: [],
						claseProxima: Array.isArray(respuesta.data.proximaClase)
							? respuesta.data.proximaClase
							: [],
					},
				});
			} catch (error) {
				if (!activo) return;
				const mensaje =
					error instanceof Error && error.message
						? error.message
						: "No se pudieron cargar las clases.";
				dispatch({ type: "SET_ERROR_CLASES", payload: mensaje });
			} finally {
				consultaEnCurso = false;
				if (activo) dispatch({ type: "SET_CARGANDO_CLASES", payload: false });
			}
		};

		dispatch({ type: "SET_CARGANDO_CLASES", payload: true });
		void consultarClases();
		const intervalo = setInterval(() => void consultarClases(), 60000);
		return () => {
			activo = false;
			clearInterval(intervalo);
		};
	}, [servicioAsistenciaHorarios]);

	useEffect(() => {
		dispatch({
			type: "SET_NOMBRE_ESCUELA",
			payload: rol?.razon_social || "-",
		});
	}, [rol?.razon_social, state.actualizar]);

	useEffect(() => {
		if (qrClaseId != null && qrRef.current) {
			const timer = setTimeout(() => {
				qrRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
			}, 100);
			return () => clearTimeout(timer);
		}
	}, [qrClaseId]);

	useEffect(() => {
		if (!state.exitoAsistencia) inputDniRef.current?.focus();
	}, [state.exitoAsistencia]);

	useActualizarAlEnfocar({ dispatchActualizar: dispatch, accion: "SET_ACTUALIZAR" });

	/** Selecciona una clase para el selector de PIN. */
	const handleSeleccionarClase = (idHorarioClase: number) => {
		dispatch({ type: "SET_CLASE_SELECCIONADA", payload: idHorarioClase });
	};

	/** Selecciona una clase y su categoría para generar el código QR. */
	const handleSeleccionarClaseQR = (
		id: number,
		tipo: "curso" | "proxima",
	) => {
		setQrClaseId(id);
		setQrClaseTipo(tipo);
	};

	return {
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
	};
};

