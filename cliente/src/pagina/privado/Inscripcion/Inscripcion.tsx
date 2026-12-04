import { useId } from "react";
import { InscripcionForm } from "../../../componentes/Inscripciones/FormInscripcion/Inscripcion";
import { useIncripcionesUsuarios } from "../../../hookNegocios/Inscripciones";
import "./inscripcion.css";

/**
 * Renderiza la página de inscripción y sus acciones de pago.
 *
 * @returns {JSX.Element} Formulario principal de inscripción.
 */
export const InscripcionPage = () => {
  // Hooks de inscripciones
  const {
    // plan,
    // alumno,
    // notas,
    // enviando,
    // errorGenerico,
    // listadoPlan,
    // listadoAlumno,
    state,
    handleCachearPlan,
    handleCachearAlumno,
    handleCachearMetodoPago,
    handleTextAreaNotas,
    handleInscribir,
    handleCancelar,
  } = useIncripcionesUsuarios();

  const formId = useId();

  return (
    // NO va `<main>` ni `role="main"`: el layout ya aporta el unico landmark
    // `main` de la pagina. Un segundo `main` anidado es invalido.
    <div className="usuario_contenedor">
      {/* Carga global mientras se envia la inscripcion */}
      {state.enviando && (
        <div className="carga-global" aria-live="polite" aria-busy="true">
          <div className="spinner" aria-hidden="true" />
          <span className="visually-hidden">Procesando inscripcion...</span>
        </div>
      )}

      {/* Encabezado de la pagina. El <h1> visible ya estaba (spec 016). */}
      <header className="pagina_inscripcion_encabezado">
        <h1 className="pagina_inscripcion_titulo">Inscribir Alumnos</h1>
      </header>

      <section aria-labelledby={formId} className="pagina_inscripcion_seccion">
        <h2 id={formId} className="visually-hidden">Formulario de inscripcion</h2>
        <InscripcionForm
          errorGenerico={state.errorGenerico}
          listadoPlan={state.listadoPlan}
          busquedaAlumno={state.filtrosBusqueda.filtroBusquedaAlumno.busqueda ?? ""}
          plan={state.plan}
          handleCachearPlan={handleCachearPlan}
          listadoAlumno={state.listadoAlumno}
          alumno={state.alumno}
          handleCachearAlumno={handleCachearAlumno}
          inscribir={handleInscribir}
          cancelar={handleCancelar}
          handleCachearMetodoPago={handleCachearMetodoPago}
          handleTextAreaNotas={handleTextAreaNotas}
          notas={state.notas}
          enviando={state.enviando}
          listaMetodo={state.listadoMetodoPago}
          metodoPagoSeleccionado={state.cuenta}
        />
      </section>
    </div>
  );
};
