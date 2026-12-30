import { X, QrCode, CheckCircle, AlertCircle } from "lucide-react";
import { useAsistenciaQR } from "../../../hooks/asistenciaQR";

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
  const {
    scannerRef,
    estado,
    errorInicioEscaner,
    cargando,
    error,
    mensajeErrorEscaner,
    handleCerrar,
    detenerClic,
  } = useAsistenciaQR(onClose);

  // Estado de éxito
  if (estado === "exito") {
    return (
      <div className="qr-overlay" onClick={handleCerrar}>
        <div className="qr-modal" onClick={detenerClic}>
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
    return (
      <div className="qr-overlay" onClick={handleCerrar}>
        <div className="qr-modal" onClick={detenerClic}>
          <button className="qr-modal_cerrar" onClick={handleCerrar} aria-label="Cerrar">
            <X size={20} />
          </button>
          <div className="qr-modal_contenido">
            <AlertCircle size={48} className="qr-modal_icono error" />
            <h3>{errorInicioEscaner ? "No se pudo abrir la cámara" : "Error al registrar"}</h3>
            <p>{mensajeErrorEscaner}</p>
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
      <div className="qr-modal" onClick={detenerClic}>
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
