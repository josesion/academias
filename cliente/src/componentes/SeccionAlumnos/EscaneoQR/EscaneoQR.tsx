import { useEffect, useRef, useState } from "react";
import { X, QrCode, CheckCircle, AlertCircle } from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";
import { useAsistenciaQR } from "../../../hooks/asistenciaQR";

type ErrorInicioEscaner = "sin-camara" | "permiso-denegado" | "no-disponible" | null;

let liberacionEscanerPendiente: Promise<void> = Promise.resolve();

/** Clasifica los errores habituales al solicitar acceso a la cámara. */
const clasificarErrorInicioEscaner = (error: unknown): Exclude<ErrorInicioEscaner, null> => {
  const nombreError = error instanceof Error ? error.name : "";

  if (nombreError === "NotFoundError" || nombreError === "DevicesNotFoundError") {
    return "sin-camara";
  }

  if (
    nombreError === "NotAllowedError" ||
    nombreError === "PermissionDeniedError" ||
    nombreError === "SecurityError"
  ) {
    return "permiso-denegado";
  }

  return "no-disponible";
};

/**
 * Modal de escaneo QR para registrar asistencia.
 *
 * Abre la cámara del dispositivo, lee el código QR, extrae el
 * `id_horario_clase` y envía la petición al backend.
 */
type EscaneoQRProps = {
  onClose: () => void;
};

export const EscaneoQR = ({ onClose }: EscaneoQRProps) => {
  const scannerRef = useRef<HTMLDivElement>(null);
  const [estado, setEstado] = useState<"escaneando" | "exito" | "error">("escaneando");
  const [errorInicioEscaner, setErrorInicioEscaner] = useState<ErrorInicioEscaner>(null);

  const { cargando, error, exito, registrarAsistencia, resetear } = useAsistenciaQR();

  // Cuando el hook reporta éxito, cambiar estado
  useEffect(() => {
    if (exito) {
      setEstado("exito");
    }
  }, [exito]);

  // Cuando el hook reporta error, cambiar estado
  useEffect(() => {
    if (error) {
      setEstado("error");
    }
  }, [error]);

  // Inicializar el escáner al montar
  useEffect(() => {
    if (!scannerRef.current) return;

    const scanner = new Html5Qrcode("qr-scanner-region", false);
    let activo = true;
    let resultadoProcesado = false;
    let inicioEscaner = Promise.resolve();
    let detencionEscaner: Promise<void> | null = null;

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
        // QR no es JSON válido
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
    }).catch((error: unknown) => {
      if (activo) {
        setErrorInicioEscaner(clasificarErrorInicioEscaner(error));
        setEstado("error");
      }
    });

    return () => {
      activo = false;
      liberacionEscanerPendiente = detenerEscaner();
    };
  }, [registrarAsistencia]);

  const handleCerrar = () => {
    resetear();
    onClose();
  };

  // Estado de éxito
  if (estado === "exito") {
    return (
      <div className="qr-overlay" onClick={handleCerrar}>
        <div className="qr-modal" onClick={(e) => e.stopPropagation()}>
          <button className="qr-modal_cerrar" onClick={handleCerrar} aria-label="Cerrar">
            <X size={20} />
          </button>
          <div className="qr-modal_contenido">
            <CheckCircle size={48} className="qr-modal_icono exito" />
            <h3>¡Asistencia registrada!</h3>
            <p>Que disfrutes la clase.</p>
          </div>
        </div>
      </div>
    );
  }

  // Estado de error
  if (estado === "error") {
    const mensaje = errorInicioEscaner === "sin-camara"
      ? "Este equipo no tiene una cámara disponible. Conectá una cámara para escanear el código QR."
      : errorInicioEscaner === "permiso-denegado"
        ? "El navegador no tiene permiso para usar la cámara. Habilitá el permiso e intentá nuevamente."
        : errorInicioEscaner === "no-disponible"
          ? "No se pudo iniciar la cámara. Verificá que esté conectada y que no esté siendo usada por otra aplicación."
          : error?.mensaje || "No se pudo leer un código QR válido.";
    return (
      <div className="qr-overlay" onClick={handleCerrar}>
        <div className="qr-modal" onClick={(e) => e.stopPropagation()}>
          <button className="qr-modal_cerrar" onClick={handleCerrar} aria-label="Cerrar">
            <X size={20} />
          </button>
          <div className="qr-modal_contenido">
            <AlertCircle size={48} className="qr-modal_icono error" />
            <h3>{errorInicioEscaner ? "No se pudo abrir la cámara" : "Error al registrar"}</h3>
            <p>{mensaje}</p>
            {error?.codigo && (
              <p className="qr-modal_codigo">Código de diagnóstico: {error.codigo}</p>
            )}
            <button className="qr-modal_btn" onClick={handleCerrar}>
              Cerrar
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Estado de escaneo activo
  return (
    <div className="qr-overlay">
      <div className="qr-modal" onClick={(e) => e.stopPropagation()}>
        <button className="qr-modal_cerrar" onClick={handleCerrar} aria-label="Cerrar escáner">
          <X size={20} />
        </button>
        <div className="qr-modal_encabezado">
          <QrCode size={24} />
          <h3>Escaneá el código QR</h3>
        </div>
        <p className="qr-modal_instruccion">
          Apuntá la cámara al código QR que muestra el kiosko
        </p>
        <div ref={scannerRef} id="qr-scanner-region" className="qr-scanner" />
        {cargando && <p className="qr-modal_cargando">Registrando asistencia…</p>}
      </div>
    </div>
  );
};
