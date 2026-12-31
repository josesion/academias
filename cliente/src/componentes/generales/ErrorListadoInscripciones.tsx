import { FiAlertCircle } from "react-icons/fi";
import "./errorListadoInscripciones.css";

interface ErrorListadoInscripcionesProps {
  mensaje: string;
}

/** Presenta un error de carga del historial con un aviso accesible y animación breve. */
export const ErrorListadoInscripciones = ({ mensaje }: ErrorListadoInscripcionesProps) => (
  <section
    className="error-listado-inscripciones"
    role="alert"
    aria-atomic="true"
  >
    <FiAlertCircle className="error-listado-inscripciones__icono" aria-hidden="true" />
    <div className="error-listado-inscripciones__contenido">
      <h2 className="error-listado-inscripciones__titulo">
        No se pudo cargar el historial de inscripciones
      </h2>
      <p className="error-listado-inscripciones__mensaje">{mensaje}</p>
    </div>
  </section>
);