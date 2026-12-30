import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { registroAsistenciaQR } from "../servicio/asistenciaQR.fetch";

type ErrorAsistenciaQR = {
  mensaje: string;
  codigo?: string;
} | null;

type ErrorInicioEscaner =
  | "sin-camara"
  | "permiso-denegado"
  | "conexion-no-segura"
  | "navegador-no-compatible"
  | "no-disponible"
  | null;

let liberacionEscanerPendiente: Promise<void> = Promise.resolve();

/** Clasifica los rechazos que html5-qrcode devuelve como Error o como texto. */
const clasificarErrorInicioEscaner = (error: unknown): Exclude<ErrorInicioEscaner, null> => {
  const detalle = error instanceof Error ? `${error.name}: ${error.message}` : String(error ?? "");

  if (/NotFoundError|DevicesNotFoundError/i.test(detalle)) {
    return "sin-camara";
  }

  if (/NotAllowedError|PermissionDeniedError/i.test(detalle)) {
    return window.isSecureContext === false ? "conexion-no-segura" : "permiso-denegado";
  }

  if (/SecurityError/i.test(detalle)) {
    return window.isSecureContext === false ? "conexion-no-segura" : "permiso-denegado";
  }

  if (/navigator\.mediaDevices not supported|camera streaming not supported/i.test(detalle)) {
    return "navegador-no-compatible";
  }

  return "no-disponible";
};

/**
 * Hook para controlar el escáner QR y registrar la asistencia del alumno.
 *
 * Inicializa y libera la cámara al montar y desmontar el modal, y envía al
 * backend el `id_horario_clase` leído del código QR.
 */
export const useAsistenciaQR = (onClose: () => void) => {
  const scannerRef = useRef<HTMLDivElement>(null);
  const [estado, setEstado] = useState<"escaneando" | "exito" | "error">("escaneando");
  const [errorInicioEscaner, setErrorInicioEscaner] = useState<ErrorInicioEscaner>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<ErrorAsistenciaQR>(null);

  /** Registra en el backend la asistencia correspondiente al horario leído. */
  const registrarAsistencia = useCallback(async (idHorarioClase: number) => {
    setCargando(true);
    setError(null);
    setEstado("escaneando");

    try {
      const resultado = await registroAsistenciaQR(idHorarioClase);

      if (resultado.code === "ASISTENCIA_OK") {
        setEstado("exito");
      } else {
        const mensaje = resultado.code === "TRANSACCION_FALLIDA"
          ? resultado.message || "No se pudo completar el registro de asistencia."
          : resultado.message || "Error al registrar asistencia";
        setError({ mensaje, codigo: resultado.code });
        setEstado("error");
      }
    } catch (err: unknown) {
      setError({ mensaje: err instanceof Error ? err.message : "Error de conexión" });
      setEstado("error");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (!scannerRef.current) return;

    if (window.isSecureContext === false) {
      setErrorInicioEscaner("conexion-no-segura");
      setEstado("error");
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorInicioEscaner("navegador-no-compatible");
      setEstado("error");
      return;
    }

    const scanner = new Html5Qrcode("qr-scanner-region", false);
    let activo = true;
    let resultadoProcesado = false;
    let inicioEscaner = Promise.resolve();
    let detencionEscaner: Promise<void> | null = null;

    /** Detiene el escáner y limpia su contenido una sola vez. */
    const detenerEscaner = () => {
      if (!detencionEscaner) {
        detencionEscaner = (async () => {
          try {
            await inicioEscaner;
            if (scanner.isScanning) await scanner.stop();
          } catch {
            // Se intenta limpiar el escáner aunque la cámara ya se haya detenido.
          } finally {
            try {
              scanner.clear();
            } catch {
              // El nodo puede haberse desmontado antes de terminar la liberación.
            }
          }
        })();
      }

      return detencionEscaner;
    };

    /** Procesa el primer QR leído y registra su horario de clase. */
    const onScanSuccess = async (decodedText: string) => {
      if (resultadoProcesado) return;
      resultadoProcesado = true;
      await detenerEscaner();

      try {
        const datos = JSON.parse(decodedText);
        if (datos && typeof datos.id_horario_clase === "number") {
          registrarAsistencia(datos.id_horario_clase);
        } else {
          setEstado("error");
        }
      } catch {
        setEstado("error");
      }
    };

    inicioEscaner = liberacionEscanerPendiente.then(async () => {
      if (!activo) return;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
          videoConstraints: { facingMode: { ideal: "environment" } },
        },
        onScanSuccess,
        () => {
          // Ignorar: es normal mientras busca un código QR.
        },
      );
    }).catch((errorInicio: unknown) => {
      if (activo) {
        setErrorInicioEscaner(clasificarErrorInicioEscaner(errorInicio));
        setEstado("error");
      }
    });

    return () => {
      activo = false;
      liberacionEscanerPendiente = detenerEscaner();
    };
  }, [registrarAsistencia]);

  const resetear = useCallback(() => {
    setError(null);
    setErrorInicioEscaner(null);
    setEstado("escaneando");
  }, []);

  const handleCerrar = useCallback(() => {
    resetear();
    onClose();
  }, [onClose, resetear]);

  /** Evita que el clic dentro del modal active el cierre del fondo. */
  const detenerClic = useCallback((event: MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
  }, []);

  const mensajeErrorEscaner = errorInicioEscaner === "sin-camara"
    ? "Este equipo no tiene una cámara disponible. Conectá una cámara para escanear el código QR."
    : errorInicioEscaner === "permiso-denegado"
      ? "El navegador no tiene permiso para usar la cámara. Habilitá el permiso e intentá nuevamente."
      : errorInicioEscaner === "conexion-no-segura"
        ? "Para usar la cámara, abrí esta página con una conexión segura (HTTPS)."
        : errorInicioEscaner === "navegador-no-compatible"
          ? "Este navegador no permite acceder a la cámara. Actualizá el navegador e intentá nuevamente."
          : errorInicioEscaner === "no-disponible"
            ? "No se pudo iniciar la cámara. Verificá que esté disponible y que no esté siendo usada por otra aplicación."
            : error?.mensaje || "No se pudo leer un código QR válido.";

  return {
    scannerRef,
    estado,
    errorInicioEscaner,
    cargando,
    error,
    mensajeErrorEscaner,
    handleCerrar,
    detenerClic,
    registrarAsistencia,
  };
};
