import { CalendarClock } from "lucide-react";

import "./sinClasesEnCurso.css";

/** Presenta un estado vacío accesible cuando no hay clases en curso. */
export const SinClasesEnCurso = () => (
  <div className="sin-clases-en-curso" role="status" aria-live="polite">
    <div className="sin-clases-ilustracion" aria-hidden="true">
      <CalendarClock className="sin-clases-icono" size={38} strokeWidth={1.6} />
    </div>
    <h3>No hay clases en curso</h3>
    <p>Cuando comience una clase, vas a ver aquí la asistencia de sus alumnos.</p>
    <span className="sin-clases-leyenda">La actividad aparecerá durante el horario de clase.</span>
  </div>
);