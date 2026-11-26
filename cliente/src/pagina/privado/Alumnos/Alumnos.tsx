// ===================================
//  SECCIÓN : IMPORTACIONES
// (Componentes de UI y Hooks de Lógica)
// ===================================
import { AmbVistas } from "../../../componentes/Crud/AbmVista/AbmVista";
import { useAbmAlumnos } from "../../../utils/abmAlumnos";

// ===================================
// COMPONENTE PRINCIPAL
// ===================================
export const AmbAlumnos = () => {
  //  Desestructuración del Custom Hook (Lógica de Negocio)
  const {
    //  Estados y Datos
    inputsFiltro,
    inputsFormulario,
    estados,
    dataListado,
    modal,
    modalEliminar,
    formData,
    barraPaginacion,
    carga,
    enProceso,
    estadoListado,
    filtroData,
    tipoFormulario,
    accionEliminar,
    textoboton,
    entidad,
    tituloPagina,

    //  Errores y Validaciones
    errorsZod,
    errorGenerico,

    //  Manejadores de Eventos
    handleChangeBuscador,
    handleCancelar,
    handleSubmit,
    handleChangeFormulario,
    handleItemsFormulario,
    handleAgragar,
    handleEstado,
    handlePaginaCambiada,
    handleModificar,
    handleEliminar,
    handleCancelarEliminar,
    handleSubmitEliminar,
  } = useAbmAlumnos();

  const esMenor = formData.es_menor === true || Number(formData.es_menor) === 1;
  const camposTutor = new Set([
    "tutor_nombre",
    "tutor_apellido",
    "tutor_dni",
    "tutor_email",
    "tutor_celular",
    "relacion_con_alumno",
  ]);
  const inputsVisibles = inputsFormulario
    .filter((input) => {
      if (input.name === "es_menor") return tipoFormulario === "alta";
      return esMenor || !camposTutor.has(input.name || "");
    })
    .map((input) => {
      if (input.name === "pin_asistencia") {
        return { ...input, readonly: true };
      }
      if (input.name === "dni" && tipoFormulario === "modificar") {
        return { ...input, readonly: true };
      }
      if (input.name === "email") {
        return {
          ...input,
          readonly: tipoFormulario === "modificar" && !esMenor,
          hint: esMenor
            ? "Opcional. Contacto propio del menor."
            : "Este correo es el usuario de acceso del alumno adulto.",
        };
      }
      return input;
    });

  //  Renderizado (Paso de props al componente de Vista)
  return (
    <AmbVistas
      // PROPS DE FORMULARIO Y MODAL ===
      modal={modal}
      modalEliminar={modalEliminar}
      tipoFormulario={tipoFormulario}
      entidad={entidad}
      tituloPagina={tituloPagina}
      // Lógica para elegir qué inputs mostrar
      inputsEntidad={inputsVisibles}
      formData={formData}
      // Manejo de Errores y Validación
      errorsZod={errorsZod}
      errorGenerico={errorGenerico}
      // Handlers de Formulario
      onHandleCancelar={handleCancelar}
      onHandleChangeFormulario={handleChangeFormulario}
      onHandleItemsFormulario={handleItemsFormulario}
      onHandleSubmit={handleSubmit}
      //  PROPS DE FILTRO Y LISTADO ===
      inputsFiltro={inputsFiltro}
      filtroData={filtroData}
      estados={estados}
      onHandleChangeBuscador={handleChangeBuscador}
      onHandleAgregar={handleAgragar}
      onHandleEstado={handleEstado}
      // PROPS DE ESTADO DE LISTADO Y ACCIONES ===
      carga={carga}
      enProceso={enProceso}
      error={estadoListado.error} // Usando el error del estadoListado
      statuscode={estadoListado.statuscode} // Usando el statuscode del estadoListado
      // Acciones de la tabla
      onEliminar={handleEliminar}
      onModificar={handleModificar}
      // Acciones de Modal de Eliminación
      onHandleCancelarEliminar={handleCancelarEliminar}
      onHandleSubmitEliminar={handleSubmitEliminar}
      accionEliminar={accionEliminar}
      // Paginación y Datos
      botonTexto={textoboton}
      barraPaginacion={barraPaginacion}
      dataAlumnosListado={dataListado}
      onHandlePaginaCambiada={handlePaginaCambiada}
    />
  );
};
