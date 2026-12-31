import "./asistencia.css";
import { ChevronDown, ChevronUp } from "lucide-react";
import { SpinnerTarjeta } from "../../Metricas/SipinnerMetricas/SpinnerTajetas";
import { ComponenteCargando } from "../../generales/Cargando/Cargando";
import { CompoError } from "../../generales/Error/Error";
import { SinClasesEnCurso } from "../../generales/SinClasesEnCurso/SinClasesEnCurso";
import { useEstadoAsistencias } from "../../../hooks/SeccionAlumnos/useEstadoAsistencias";
import { esMensajeSinClaseActual } from "./asistencias.funciones";
import type { HorarioConAlumnos } from "../../../servicio/asistencia.fetch";
import type {
  ResultClase,
  ResultClaseConAsistencia,
} from "../../../servicio/metrica.fetch";

interface AsistenciaProps {
  /** Array de clases en curso, cada una con sus alumnos */
  asistencia: ResultClaseConAsistencia[];
  /** Clases en curso (para marcar badge en horarios del día) */
  clases: ResultClase[] | null;
  cargaAsistencia: boolean;
  errorAsistencia: string | null;
  horariosDelDia: HorarioConAlumnos[];
  cargaHorarios: boolean;
  errorHorarios: string | null;
}

export const Asistencia = ({
  asistencia,
  clases,
  cargaAsistencia,
  errorAsistencia,
  horariosDelDia,
  cargaHorarios,
  errorHorarios,
}: AsistenciaProps) => {
  const {
    clasesVista,
    horariosVista,
    totalPresentes,
    etiquetaClases,
    estadoClase,
    toggleClase,
    toggleHorario,
  } = useEstadoAsistencias({ asistencia, clases, horariosDelDia });

  return (
    <section className="asistencia_contenedor" role="list" aria-label="Lista de asistencia de la clase">
      {/* BLOQUE DE ESTADO SUPERIOR */}
      <div className="asistencia_bloque_info">
        <div className="info_clases_datos">
          <div className="info_clases_item">
            <span className="info_clases_label">Clases en curso</span>
            {cargaAsistencia ? (
              <SpinnerTarjeta aria-label="Cargando clases" />
            ) : (
              <h2>{etiquetaClases}</h2>
            )}
          </div>

          <div className="info_clases_divisor" aria-hidden="true"></div>

          <div className="info_clases_item">
            <span className="info_clases_label">Alumnos presentes</span>
            {cargaAsistencia ? (
              <SpinnerTarjeta aria-label="Cargando alumnos" />
            ) : (
              <p>{totalPresentes}</p>
            )}
          </div>
        </div>

        <div
          className={`info_clases_estado ${
            estadoClase === "EN CURSO" ? "curso" : "sin_curso"
          }`}
          role="status"
          aria-live="polite"
        >
          <span className="estado_punto" aria-hidden="true"></span>
          {estadoClase}
        </div>
      </div>

      {/* LÍNEA DIVISORIA */}
      <div className="asistencia_seccion_divisor" aria-hidden="true"></div>

      {/* CONTENEDOR LADO A LADO: Clases en curso + Horarios del día */}
      <div className="asistencia_lado_a_lado">
        {/* COLUMNA IZQUIERDA: Acordeón de clases en curso */}
        <div className="asistencia_bloque_principal">
          <header className="asistencia_header">
            <div className="asistencia_header_info">
              <h3>Clases en curso</h3>
              <p>Alumnos por clase</p>
            </div>
            {!cargaAsistencia && totalPresentes > 0 && (
              <div className="asistencia_contador_badge">
                <span className="punto_activo" aria-hidden="true"></span>
                <strong>{totalPresentes}</strong> presentes
              </div>
            )}
          </header>

          {cargaAsistencia ? (
            <ComponenteCargando local />
          ) : esMensajeSinClaseActual(errorAsistencia) ? (
            <SinClasesEnCurso />
          ) : errorAsistencia ? (
            <CompoError mensaje={errorAsistencia} />
          ) : asistencia.length === 0 ? (
            <SinClasesEnCurso />
          ) : (
            <div className="clases_acordeon" role="list" aria-label="Clases en curso">
              {clasesVista.map((clase) => (
                  <div
                    key={clase.id}
                    className={clase.claseCss}
                    role="listitem"
                  >
                    {/* Encabezado clickeable de la clase */}
                    <button
                      type="button"
                      className="clase_encabezado"
                      onClick={() => toggleClase(clase.id)}
                      aria-expanded={clase.expandida}
                      aria-label={clase.ariaLabel}
                    >
                      <div className="clase_encabezado_contenido">
                        <div className="clase_encabezado_fila_principal">
                          <span className="clase_horario">{clase.horario}</span>
                          <span className="clase_nombre">{clase.nombre}</span>
                        </div>

                        <div className="clase_encabezado_fila_detalles">
                          {clase.tipoClase !== null && clase.nivel !== null ? (
                            <>
                              <span className="clase_tipo">
                                Tipo: {clase.tipoClase}
                              </span>
                              <span className="clase_profesor">
                                {clase.profesor}
                              </span>
                              <span className="clase_nivel">
                                Nivel: {clase.nivel}
                              </span>
                            </>
                          ) : (
                            <span className="clase_profesor">
                              {clase.profesor}
                            </span>
                          )}
                          <span className="clase_sala" title={clase.sala}>
                            {clase.sala}
                          </span>
                          <span className="horario_badge_en_curso">En curso</span>
                          {clase.expandida && clase.presentes > 0 && (
                            <span className="clase_presentes">
                              {clase.presentesEtiqueta}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="clase_flecha" aria-hidden="true">
                        {clase.expandida ? (
                          <ChevronUp size={18} />
                        ) : (
                          <ChevronDown size={18} />
                        )}
                      </div>
                    </button>

                    {/* Panel expandido con alumnos de esta clase */}
                    {clase.expandida && (
                      <div className="clase_alumnos">
                        {clase.alumnos.length === 0 ? (
                          <div className="horario_vacio" role="status">
                            <p>Sin alumnos registrados en esta clase.</p>
                          </div>
                        ) : (
                          <div className="asistencia_lista">
                            {clase.alumnos.map((alumno) => (
                              <article
                                className="asistencia_item"
                                role="listitem"
                                key={alumno.key}
                                aria-label={alumno.ariaLabel}
                                >
                                  <div
                                  className={`asistencia_icono ${alumno.varianteAvatar}`}
                                  aria-hidden="true"
                                >
                                  {alumno.iniciales}
                                </div>

                                <div className="asistencia_nombre">
                                  <p>{alumno.nombre}</p>
                                  <span>{alumno.apellido}</span>
                                </div>

                                <div className="asistencia_estado_wrapper">
                                  <div className={`asistencia_estado ${alumno.badge.clase}`}>
                                    {alumno.badge.mostrarEcualizador ? (
                                      <div className="asistencia_ecualizador">
                                        <span />
                                        <span />
                                        <span />
                                      </div>
                                    ) : (
                                      <div className="asistencia_punto" />
                                    )}
                                    {alumno.badge.etiqueta}
                                  </div>
                                </div>
                              </article>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
              ))}
            </div>
          )}
        </div>

        {/* COLUMNA DERECHA: Horarios del día */}
        <div className="horarios_del_dia">
          <header className="horarios_header">
            <h3>Horarios del día</h3>
            <p>Clases programadas para hoy</p>
          </header>

          <div className="horarios_acordeon" role="list" aria-label="Horarios del día">
            {cargaHorarios ? (
              <ComponenteCargando local />
            ) : errorHorarios ? (
              <div className="horarios_error" role="status">
                <p>{errorHorarios}</p>
              </div>
            ) : horariosDelDia.length === 0 ? (
              <div className="horarios_vacio_dia" role="status">
                <h3>Sin asistencias hoy</h3>
                <p>No hay alumnos registrados en clases para hoy.</p>
              </div>
            ) : (
              horariosVista.map((horario) => (
                  <div
                    key={horario.id}
                    className={horario.claseCss}
                    role="listitem"
                  >
                    {/* Encabezado clickeable del horario */}
                    <button
                      type="button"
                      className="horario_encabezado"
                      onClick={() => toggleHorario(horario.id)}
                      aria-expanded={horario.expandido}
                      aria-label={horario.ariaLabel}
                    >
                      <div className="horario_encabezado_contenido">
                        <div className="horario_encabezado_fila_principal">
                          <span className="horario_hora">
                            {horario.hora}
                          </span>
                          <span className="horario_tipo">{horario.tipoClase}</span>
                        </div>

                        <div className="horario_encabezado_fila_detalles">
                          <span className="horario_profesor">
                            {horario.profesor}
                          </span>
                          <span className="horario_nivel">Nivel: {horario.nivel}</span>
                          <span
                            className="horario_sala"
                            title={horario.sala}
                          >
                            {horario.sala}
                          </span>
                          {horario.enCurso && (
                            <span className="horario_badge_en_curso">En curso</span>
                          )}
                        </div>
                      </div>

                      <div className="horario_flecha" aria-hidden="true">
                        {horario.expandido ? (
                          <ChevronUp size={18} />
                        ) : (
                          <ChevronDown size={18} />
                        )}
                      </div>
                    </button>

                    {/* Panel expandido con alumnos */}
                    {horario.expandido && (
                      <div className="horario_alumnos">
                        {horario.alumnos.length === 0 ? (
                          <div className="horario_vacio" role="status">
                            <p>Sin alumnos registrados en este horario.</p>
                          </div>
                        ) : (
                          <div className="asistencia_lista">
                            {horario.alumnos.map((alumno) => (
                                <article
                                  className="asistencia_item"
                                  role="listitem"
                                  key={alumno.key}
                                  aria-label={alumno.ariaLabel}
                                >
                                  <div
                                    className={`asistencia_icono ${alumno.varianteAvatar}`}
                                    aria-hidden="true"
                                  >
                                    {alumno.iniciales}
                                  </div>

                                  <div className="asistencia_nombre">
                                    <p>{alumno.nombre}</p>
                                    <span>{alumno.apellido}</span>
                                  </div>

                                  <div className="asistencia_estado_wrapper">
                                    <div className={`asistencia_estado ${alumno.badge.clase}`}>
                                      {alumno.badge.mostrarEcualizador ? (
                                        <div className="asistencia_ecualizador">
                                          <span />
                                          <span />
                                          <span />
                                        </div>
                                      ) : (
                                        <div className="asistencia_punto" />
                                      )}
                                      {alumno.badge.etiqueta}
                                    </div>
                                  </div>
                                </article>
                              ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
