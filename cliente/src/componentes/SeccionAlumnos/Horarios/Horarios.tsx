import React from "react";
import { Clock, User, BookOpen, MapPin, X } from "lucide-react";
import { useModalAccesible } from "../../../hooks/useModalAccesible";
import { useGrillaHorarios } from "../../../hooks/SeccionAlumnos/useGrillaHorarios";
import type { HorarioClaseData } from "../../../tipadosTs/horario";
import { ComponenteCargando } from "../../generales/Cargando/Cargando";
import "./grillaHorarios.css";

interface GrillaHorariosProps {
  horarios: HorarioClaseData[];
  onCerrar: () => void;
  abierto: boolean;
  /**
   * Si es `true`, el cuerpo del modal muestra un spinner en vez de la grilla.
   * Lo usa `DataEscuela` mientras el GET de horarios está en vuelo.
   */
  carga?: boolean;
  /** Mensaje de error del GET de horarios. Si viene, reemplaza la grilla. */
  error?: string | null;
  /** Reintenta el GET de horarios (se muestra junto al error). */
  onReintentar?: () => void;
}

export const GrillaHorarios: React.FC<GrillaHorariosProps> = ({
  horarios,
  onCerrar,
  abierto,
  carga = false,
  error = null,
  onReintentar,
}) => {
  const {
    salaSeleccionada,
    salasUnicas,
    horariosFiltrados,
    diasHorarios,
    mensajeVacio,
    cambiarSala,
  } = useGrillaHorarios(horarios);

  const { refDialog } = useModalAccesible({
    abierto,
    onCerrar,
  });

  return (
    <>
      {abierto && (
        <div className="modal-overlay" role="presentation">
          <div
            ref={refDialog}
            className="modal-grilla-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-horarios-titulo"
            id="modal-horarios"
          >
            <div className="modal-grilla-header">
              <div>
                <h2 id="modal-horarios-titulo">Grilla de Horarios</h2>
                <p>
                  Conocé los días, disciplinas, niveles y profesores de la academia.
                </p>
                {salasUnicas.length > 0 && (
                  <div className="selector-sala-container">
                    <label htmlFor="selector-sala" className="selector-sala-label">
                      Filtrar por sala:
                    </label>
                    <select
                      id="selector-sala"
                      className="selector-sala"
                      value={salaSeleccionada}
                      onChange={cambiarSala}
                    >
                      <option value="">Todas las salas</option>
                      {salasUnicas.map((sala) => (
                        <option key={sala} value={sala}>
                          {sala}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <button
                className="btn-cerrar-modal"
                onClick={onCerrar}
                aria-label="Cerrar grilla de horarios"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="modal-grilla-body">
              {carga ? (
                <ComponenteCargando local />
              ) : error ? (
                <div className="modal-grilla-error" role="alert">
                  <p>{error}</p>
                  {onReintentar && (
                    <button
                      type="button"
                      className="btn-principal"
                      onClick={onReintentar}
                    >
                      Reintentar
                    </button>
                  )}
                </div>
              ) : horariosFiltrados.length === 0 ? (
                <p className="sin-horarios" role="status" aria-live="polite">
                  {mensajeVacio}
                </p>
              ) : (
                <>
                  {/* ==============================
                      VISTA CALENDARIO (pantallas grandes)
                  ============================== */}
                  <div
                    className="calendario-semanal"
                    role="list"
                    aria-label="Horarios semanales en vista calendario"
                  >
                    {diasHorarios.map((dia) => (
                        <div
                          key={dia.dia}
                          className="columna-dia"
                          role="listitem"
                          aria-label={dia.ariaLabel}
                        >
                          <div className="columna-dia-header">
                            <span className="columna-dia-label-largo">
                              {dia.etiqueta}
                            </span>
                            <span className="columna-dia-label-corto">
                              {dia.etiquetaCorta}
                            </span>
                          </div>

                          <div className="columna-dia-body">
                            {dia.clases.length === 0 ? (
                              <div className="columna-dia-vacio" role="status">
                                Sin clases
                              </div>
                            ) : (
                              dia.clases.map((clase) => (
                                <div
                                  key={clase.id}
                                  className="tarjeta-clase-calendario card-base"
                                  role="listitem"
                                  aria-describedby={clase.detalleId}
                                >
                                  <div className="clase-horario-badge">
                                    <Clock size={12} aria-hidden="true" />
                                    <span>{clase.horarioTexto}</span>
                                  </div>
                                  <h4 className="clase-tipo-calendario">
                                    {clase.tipo_clase}
                                  </h4>
                                  <div
                                    id={clase.detalleId}
                                    className="clase-detalles-meta-calendario"
                                  >
                                    <span className="meta-badge nivel">
                                      <BookOpen size={11} aria-hidden="true" />
                                      {clase.nivel}
                                    </span>
                                    <span className="meta-badge profesor">
                                      <User size={11} aria-hidden="true" />
                                      {clase.nombre_profesor}
                                    </span>
                                    <span className="meta-badge sala" title={clase.nombreSala}>
                                      <MapPin size={11} aria-hidden="true" />
                                      {clase.nombreSala}
                                    </span>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                    ))}
                  </div>

                  {/* ==============================
                      VISTA LISTA (pantallas chicas) — la que ya tenías
                  ============================== */}
                  <div
                    className="dias-contenedor"
                    role="list"
                    aria-label="Horarios semanales en vista lista"
                  >
                    {diasHorarios.map((dia) => {
                      if (dia.clases.length === 0) return null;

                      return (
                        <div key={dia.dia} className="dia-seccion" role="listitem">
                          <h3 className="dia-titulo">{dia.etiqueta}</h3>
                          <div
                            className="clases-grid-dia"
                            role="list"
                            aria-label={dia.clasesAriaLabel}
                          >
                            {dia.clases.map((clase) => (
                              <div
                                key={clase.id}
                                className="tarjeta-clase-item card-base"
                                role="listitem"
                                aria-describedby={clase.detalleId}
                              >
                                <div className="clase-horario-badge">
                                  <Clock size={13} aria-hidden="true" />
                                  <span>{clase.horarioTextoLista}</span>
                                </div>

                                <h4 className="clase-tipo">{clase.tipo_clase}</h4>

                                <div
                                  id={clase.detalleId}
                                  className="clase-detalles-meta"
                                >
                                  <span className="meta-badge nivel">
                                    <BookOpen size={12} aria-hidden="true" />
                                    {clase.nivel}
                                  </span>
                                  <span className="meta-badge profesor">
                                    <User size={12} aria-hidden="true" />
                                    Prof. {clase.nombre_profesor}
                                  </span>
                                  <span className="meta-badge sala" title={clase.nombreSala}>
                                    <MapPin size={12} aria-hidden="true" />
                                    {clase.nombreSala}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="modal-grilla-footer">
              <button className="btn-principal" onClick={onCerrar}>
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};