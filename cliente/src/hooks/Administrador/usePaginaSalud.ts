import { useCallback, useEffect, useRef, useState, type MouseEvent, type SyntheticEvent } from "react";

import { limpiarAlertasSalud, obtenerDiagnosticoSalud, type DiagnosticoSalud } from "../../servicio/salud.fetch";

const INTERVALO_ACTUALIZACION_MS = 30_000;

/**
 * Estado y operaciones de la vista de salud del servidor.
 *
 * @returns Datos, estados de operación y handlers usados por `PaginaSalud`.
 */
export const usePaginaSalud = () => {
  const [diagnostico, setDiagnostico] = useState<DiagnosticoSalud | null>(null);
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState(false);
  const [limpiando, setLimpiando] = useState(false);
  const [confirmacionAbierta, setConfirmacionAbierta] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [actualizadoEn, setActualizadoEn] = useState<Date | null>(null);
  const peticionActiva = useRef(false);
  const modalLimpiezaRef = useRef<HTMLDialogElement>(null);

  /** Consulta el diagnóstico sin iniciar solicitudes concurrentes. */
  const cargarDiagnostico = useCallback(async () => {
    if (peticionActiva.current) return;
    peticionActiva.current = true;

    setActualizando(true);
    setError(null);

    try {
      const respuesta = await obtenerDiagnosticoSalud();
      if (respuesta.error) {
        setError(respuesta.message);
        return;
      }

      setDiagnostico(respuesta.data);
      setActualizadoEn(new Date());
    } catch {
      setError("No se pudo consultar la salud del sistema. Revisá la conexión e intentá de nuevo.");
    } finally {
      setCargando(false);
      setActualizando(false);
      peticionActiva.current = false;
    }
  }, []);

  useEffect(() => {
    void cargarDiagnostico();
    const intervalo = window.setInterval(
      () => void cargarDiagnostico(),
      INTERVALO_ACTUALIZACION_MS,
    );

    return () => window.clearInterval(intervalo);
  }, [cargarDiagnostico]);

  useEffect(() => {
    const dialogo = modalLimpiezaRef.current;
    if (!dialogo) return;

    if (confirmacionAbierta && !dialogo.open) dialogo.showModal();
    else if (!confirmacionAbierta && dialogo.open) dialogo.close();
  }, [confirmacionAbierta]);

  /** Abre la confirmación previa a vaciar los buffers de telemetría. */
  const abrirConfirmacion = () => setConfirmacionAbierta(true);

  /** Cierra la confirmación de limpieza sin modificar las alertas. */
  const cerrarConfirmacion = () => setConfirmacionAbierta(false);

  /** Limpia las alertas, actualiza el diagnóstico y comunica el resultado. */
  const manejarLimpieza = async () => {
    if (peticionActiva.current) return;

    peticionActiva.current = true;
    setLimpiando(true);
    setError(null);
    setAviso(null);

    try {
      const respuesta = await limpiarAlertasSalud();
      if (respuesta.error) {
        setError(respuesta.message);
        setConfirmacionAbierta(false);
        return;
      }

      setConfirmacionAbierta(false);
      setAviso(respuesta.message);
      setDiagnostico((actual) => actual ? {
        ...actual,
        alertas: {
          consultasLentas: { cantidad: 0, registros: [] },
          respuestasHttp: { cantidad: 0, registros: [] },
          errores500: { cantidad: 0, registros: [] },
        },
      } : actual);
      peticionActiva.current = false;
      await cargarDiagnostico();
    } catch {
      setError("No se pudieron limpiar las alertas. Intentá nuevamente.");
      setConfirmacionAbierta(false);
    } finally {
      peticionActiva.current = false;
      setLimpiando(false);
    }
  };

  /** Evita cerrar el diálogo con Escape mientras la limpieza está en curso. */
  const manejarCancelacionModal = (evento: SyntheticEvent<HTMLDialogElement>) => {
    if (limpiando) evento.preventDefault();
  };

  /** Cierra el diálogo al pulsar el fondo, excepto durante una limpieza. */
  const manejarClickModal = (evento: MouseEvent<HTMLDialogElement>) => {
    if (evento.target === evento.currentTarget && !limpiando) {
      setConfirmacionAbierta(false);
    }
  };

  return {
    diagnostico,
    cargando,
    actualizando,
    limpiando,
    error,
    aviso,
    actualizadoEn,
    modalLimpiezaRef,
    cargarDiagnostico,
    abrirConfirmacion,
    cerrarConfirmacion,
    manejarLimpieza,
    manejarCancelacionModal,
    manejarClickModal,
  };
};