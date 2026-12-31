import { EstadoVacio } from "../../../../componentes/SeccionAlumnos/ComponteVacio/ComponteVacio";
import { RobotError } from "../../../../componentes/SeccionAlumnos/RobotRoto/RobotError";
import { HeroEscuela } from "../../../../componentes/SeccionAlumnos/InfoEscuela/InfoEscuela";
import { CarruselFlayers } from "../../../../componentes/Flayers/Carrucel/CarruselFlayers";
import { EstadoPlanActual } from "../../../../componentes/SeccionAlumnos/EstadoAlumno/EstadoPlan";
import { PlanesEscuelaList } from "../../../../componentes/SeccionAlumnos/TarjetasPlanes/TarjetasPlanes";
import { GrillaHorarios } from "../../../../componentes/SeccionAlumnos/Horarios/Horarios";
import { ListadoClasesAsistidas } from "../../../../componentes/SeccionAlumnos/ListadoClasesAsistidas/ListadoClasesAsistidas";
import { ComponenteCargando } from "../../../../componentes/generales/Cargando/Cargando";
import { CompoError } from "../../../../componentes/generales/Error/Error";
import { ArrowLeft, Calendar, CheckCircle2, Clock } from "lucide-react";
import { usePaginaDataEscuela } from "../../../../hooks/SeccionAlumnos/usePaginaDataEscuela";

import "./dataescuela.css";

/** Presenta la información de la academia y las secciones del alumno. */
export const DataEscuela = () => {
  const {
    state,
    data,
    alumnosVinculados,
    opcionesAlumnos,
    dniAlumno,
    dniAlumnoSeleccionado,
    errorAlumnosVinculados,
    modalHorario,
    horariosId,
    novedadesId,
    planesId,
    grillaId,
    historialId,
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
  } = usePaginaDataEscuela();

  return (
    // NO va `<main>` ni `role="main"`: el layout ya aporta el unico landmark
    // `main` de la pagina. Un segundo `main` anidado es invalido.
    <div className="data-escuela-container">
      {/* Encabezado de la pagina (solo para lectores de pantalla): el nombre de
          la academia viene del `HeroEscuela`, pero hace falta un <h1> propio
          para que la pagina tenga un titulo principal. */}
      <header className="data-escuela-encabezado">
        <h1 className="visually-hidden">Datos de la academia</h1>
      </header>

      {/* 1. Navegación Superior */}
      <nav className="nav-superior" aria-label="Navegación de la academia">
        <button className="btn-volver" onClick={volverAlPanel}>
          <ArrowLeft size={18} aria-hidden="true" />
          <span>Volver al Panel Principal</span>
        </button>
      </nav>

      {alumnosVinculados.length > 0 && (
        <section className="seccion-contenedor" aria-label="Seleccionar alumno">
          <label className="seccion-titulo" htmlFor="alumno-activo-detalle">
            Consultar información de
          </label>
          <select
            id="alumno-activo-detalle"
            className="escuelas-toolbar_buscar_input"
            value={dniAlumnoSeleccionado}
            onChange={cambiarAlumno}
          >
            <option value="" disabled>
              {dniAlumno ? "El alumno no pertenece a esta cuenta" : "Seleccioná un alumno"}
            </option>
            {opcionesAlumnos.map((alumno) => (
              <option key={alumno.key} value={alumno.value}>
                {alumno.etiqueta}
              </option>
            ))}
          </select>
          </section>
        )}
        {errorAlumnosVinculados && <p role="alert">{errorAlumnosVinculados}</p>}

      {/* 2. Cabecera Institucional y Horarios Juntos Arriba (Grid Superior) */}
      <section className="top-dashboard-grid" aria-label="Informacion de la academia" data-tour="datos-escuela-informacion">
        {state.carga.infoEscuela ? (
          <ComponenteCargando local />
        ) : data?.heroEscuela ? (
          <HeroEscuela
            escuela={data.heroEscuela}
            carga={state.carga.infoEscuela}
          />
        ) : state.error ? null : (
          <EstadoVacio variante="escuela" />
        )}

        <div className="card-horarios-lateral">
          <div className="horarios-texto">
            <h2 id={horariosId} className="seccion-titulo-inline">Horarios de Clases</h2>
            <p>Consultá días, salones y niveles de la academia.</p>
          </div>
          <button
            className="btn-principal"
            onClick={abrirModalHorario}
            aria-haspopup="dialog"
            aria-controls={grillaId}
            data-tour="datos-escuela-horarios"
          >
            <Calendar size={18} aria-hidden="true" />
            <span>Ver Grilla</span>
          </button>
        </div>
      </section>

      {/* 3. Sección de Novedades / Flyers */}
      <section className="seccion-bloque" aria-labelledby={novedadesId}>
        <h2 id={novedadesId} className="seccion-titulo">Novedades y Anuncios</h2>
        {state.carga.infoEscuela ? (
          <ComponenteCargando local />
        ) : data?.flayer ? (
          <CarruselFlayers
            flayers={data.flayer}
            tipo="carrusel"
          />
        ) : state.error ? null : (
          <EstadoVacio variante="flayers" />
        )}
      </section>

      {/* 5. Sección de Planes de Pago y Estado del Alumno */}
      <section className="seccion-bloque" aria-labelledby={planesId} data-tour="datos-escuela-plan">
        <h2 id={planesId} className="visually-hidden">Planes de pago</h2>

        <div className="">
          {state.carga.infoEscuela ? (
            <ComponenteCargando local />
          ) : data?.inscripcion ? (
            <EstadoPlanActual
              inscripcion={data.inscripcion}
              carga={state.carga.infoEscuela}
              onVerClases={abrirModalClases}
            />
          ) : state.error ? null : (
            <EstadoVacio variante="inscripcion" />
          )}
        </div>

        {state.carga.infoEscuela ? (
          <ComponenteCargando local />
        ) : data?.planes ? (
          <PlanesEscuelaList
            planes={data.planes}
            idPlanActual={data.inscripcion?.id_plan}
            carga={state.carga.infoEscuela}
          />
        ) : state.error ? null : (
          <EstadoVacio variante="planes" />
        )}
      </section>

      {/* 6. Próximas clases de esta academia */}
      {proximasClases.length > 0 && (
        <section className="seccion-bloque" aria-label="Próximas clases">
          <h2 className="seccion-titulo">Próximas clases esta semana</h2>
          <ul className="historial-asistencias-lista" role="list">
            {proximasClases.map((clase) => (
              <li
                key={clase.key}
                className="historial-asistencia-item"
              >
                <div className="historial-asistencia_icono" aria-hidden="true">
                  {clase.icono === "clock" ? (
                    <Clock size={18} />
                  ) : (
                    <CheckCircle2 size={18} />
                  )}
                </div>
                <div className="historial-asistencia_info">
                  <span className="historial-asistencia_titulo">{clase.titulo}</span>
                  <span className="historial-asistencia_detalle">{clase.detalle}</span>
                </div>
                {clase.esProxima && (
                  <span className="dias-restantes-badge">
                    Próxima
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 7. Historial de asistencias — visible en la página, no solo en modal */}
      <section className="historial-asistencias-seccion" aria-labelledby={historialId}>
        <h2 id={historialId} className="seccion-titulo">Historial de asistencias</h2>

        {state.carga.infoEscuela ? (
          <ComponenteCargando local />
        ) : state.error ? null : state.carga.clasesAsistidas ? (
          <ComponenteCargando local />
        ) : state.errorClasesAsistidas ? (
          <CompoError mensaje={state.errorClasesAsistidas} />
        ) : ultimasAsistencias.length > 0 ? (
          <ul className="historial-asistencias-lista" role="list">
            {ultimasAsistencias.map((asistencia) => (
              <li
                key={asistencia.key}
                className="historial-asistencia-item"
              >
                <div className="historial-asistencia_icono" aria-hidden="true">
                  <CheckCircle2 size={18} />
                </div>
                <div className="historial-asistencia_info">
                  <span className="historial-asistencia_titulo">{asistencia.titulo}</span>
                  <span className="historial-asistencia_detalle">{asistencia.detalle}</span>
                </div>
                <span className="historial-asistencia_fecha">{asistencia.fecha}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="historial-asistencias-vacio">
            <p>Aún no tenés clases registradas en esta academia.</p>
          </div>
        )}
      </section>

      {/* --- MODAL DE HORARIOS --- */}
      {modalHorario && (
        <GrillaHorarios
          horarios={state.horario ?? []}
          onCerrar={cerrarModalHorario}
          abierto
          carga={state.carga.horario}
          error={state.errorHorario}
          onReintentar={reintentarHorario}
        />
      )}

      {/* --- MODAL DE CLASES ASISTIDAS --- */}
      {state.modal.clasesAsistidas && (
        <ListadoClasesAsistidas
          abierto={state.modal.clasesAsistidas}
          clases={state.clasesAsistidas}
          carga={state.carga.clasesAsistidas}
          error={state.errorClasesAsistidas}
          onCerrar={cerrarModalClases}
          onReintentar={reintentarClases}
        />
      )}

      {/* --- AVISO DE ERROR FLOTANTE (robot roto) --- */}
      {state.error && (
        <div className="robot-error-flotante" role="alert">
          <RobotError
            mensaje="Algo salió mal al cargar los datos de la academia. Por favor, intentá nuevamente."
            onReintentar={cerrarMensajeError}
          />
        </div>
      )}
    </div>
  );
};
