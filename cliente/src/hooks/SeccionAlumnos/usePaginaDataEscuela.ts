import { useEffect, useId, useMemo, useState, type ChangeEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useConfigInfoEscuelas } from "../../hookNegocios/infoEscuela";
import {
  prepararOpcionesAlumnos,
  prepararProximasClases,
  prepararUltimasAsistencias,
  resolverDniAlumnoSeleccionado,
} from "../../pagina/privado/SecionAlumnos/DataEscuela/dataEscual.funciones";

/** Coordina ruta, selección de alumno, modales y datos de la página de escuela. */
export const usePaginaDataEscuela = (dniAlumnoInicial?: string) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const dniAlumno = searchParams.get("dni_alumno") || dniAlumnoInicial;
  const idEscuelaQuery = Number(searchParams.get("id_escuela")) || undefined;
  const { state, dispatch, alumnosVinculados, errorAlumnosVinculados, cerrarMensajeError, abrirModalClases, cerrarModalClases, reintentarClases, reintentarHorario } = useConfigInfoEscuelas(dniAlumno);
  const [modalHorario, setModalHorario] = useState(false);

  useEffect(() => {
    const idEscuelaDesdeRuta = (
      location.state as { id_escuela?: number } | null
    )?.id_escuela;
    const idEscuela = idEscuelaDesdeRuta || idEscuelaQuery;
    if (idEscuela) {
      dispatch({ type: "RESET_INFO_ESCUELA" });
      dispatch({ type: "SET_ID_ESCUELA", payload: idEscuela });
    }
  }, [dispatch, idEscuelaQuery, location]);

  useEffect(() => {
    if (dniAlumno || alumnosVinculados.length === 0) return;
    const parametros = new URLSearchParams(searchParams);
    parametros.set("dni_alumno", String(alumnosVinculados[0].dni_alumno));
    setSearchParams(parametros, { replace: true });
  }, [alumnosVinculados, dniAlumno, searchParams, setSearchParams]);

  const opcionesAlumnos = useMemo(
    () => prepararOpcionesAlumnos(alumnosVinculados),
    [alumnosVinculados],
  );
  const dniAlumnoSeleccionado = useMemo(
    () => resolverDniAlumnoSeleccionado(alumnosVinculados, dniAlumno ?? null),
    [alumnosVinculados, dniAlumno],
  );
  const ultimasAsistencias = useMemo(
    () => prepararUltimasAsistencias(state.clasesAsistidas),
    [state.clasesAsistidas],
  );
  const proximasClases = useMemo(
    () => prepararProximasClases(state.horario, new Date().getDay()),
    [state.horario],
  );

  /** Actualiza el alumno consultado en la ruta actual. */
  const cambiarAlumno = (evento: ChangeEvent<HTMLSelectElement>) => {
    const dni = evento.target.value;
    const parametros = new URLSearchParams(searchParams);
    if (dni) parametros.set("dni_alumno", dni);
    setSearchParams(parametros);
  };

  /** Vuelve al panel principal conservando otros parámetros de consulta. */
  const volverAlPanel = () => {
    const parametros = new URLSearchParams(location.search);
    parametros.delete("id_escuela");
    const consulta = parametros.toString();
    navigate({ pathname: "/alumno_principal", search: consulta ? `?${consulta}` : "" });
  };

  /** Abre el modal de la grilla de horarios. */
  const abrirModalHorario = () => setModalHorario(true);

  /** Cierra el modal de la grilla de horarios. */
  const cerrarModalHorario = () => setModalHorario(false);

  return {
    state,
    data: state.data,
    alumnosVinculados,
    opcionesAlumnos,
    dniAlumno,
    dniAlumnoSeleccionado,
    errorAlumnosVinculados,
    modalHorario,
    horariosId: useId(),
    novedadesId: useId(),
    planesId: useId(),
    grillaId: useId(),
    historialId: useId(),
    ultimasAsistencias,
    proximasClases,
    cambiarAlumno,
    volverAlPanel,
    abrirModalHorario,
    cerrarModalHorario,
    cerrarMensajeError,
    abrirModalClases,
    cerrarModalClases,
    reintentarClases,
    reintentarHorario,
  };
};