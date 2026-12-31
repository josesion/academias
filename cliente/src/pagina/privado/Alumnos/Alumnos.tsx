// ===================================
//  SECCIÓN : IMPORTACIONES
// (Componentes de UI y Hooks de Lógica)
// ===================================
import { useEffect, useRef, useState } from "react";
import { AmbVistas } from "../../../componentes/Crud/AbmVista/AbmVista";
import { Boton } from "../../../componentes/generales/Boton/Boton";
import { useModalAccesible } from "../../../hooks/useModalAccesible";
import { useAbmAlumnos } from "../../../utils/abmAlumnos";

// ===================================
// COMPONENTE PRINCIPAL
// ===================================
export const AmbAlumnos = () => {
  const [pasoAlta, setPasoAlta] = useState<"pregunta" | "busqueda" | "confirmar" | null>(null);
  const [tipoAltaBusqueda, setTipoAltaBusqueda] = useState<"adulto" | "menor">("adulto");
  const [emailBusqueda, setEmailBusqueda] = useState("");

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
    cargandoFormulario,
    enProceso,
    estadoListado,
    filtroData,
    tipoFormulario,
    accionEliminar,
    textoboton,
    entidad,
    tituloPagina,
    cuentaAdultoExistente,
    cuentaTutorExistente,
    menorSeleccionadoId,
    estadoVinculoAdulto,
    mensajeVinculoAdulto,
    estadoVinculoMenor,
    mensajeVinculoMenor,
    errorConsultaCuenta,
    cargandoConsultaCuenta,
    estadoConsultaCuenta,
    cargandoVinculoAdulto,
    cargandoVinculoMenor,
    handleConsultarCuentaExistente,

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
    handleVincularAdulto,
    handleSeleccionarMenor,
    handleVincularMenor,
    handleAgregarNuevoHijo,
    handleCerrarVinculo,
    handleCancelarResumen,
  } = useAbmAlumnos();

  const consultarCuentaRef = useRef(handleConsultarCuentaExistente);
  consultarCuentaRef.current = handleConsultarCuentaExistente;

  useEffect(() => {
    const correo = emailBusqueda.trim();
    const correoCompleto = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
    if (pasoAlta !== "busqueda" || correo.length < 6 || !correoCompleto) return;

    const timeout = window.setTimeout(() => {
      void consultarCuentaRef.current(correo, tipoAltaBusqueda);
    }, 400);

    return () => window.clearTimeout(timeout);
  }, [emailBusqueda, pasoAlta, tipoAltaBusqueda]);

  const cerrarFlujoAlta = () => {
    setPasoAlta(null);
    setEmailBusqueda("");
    setTipoAltaBusqueda("adulto");
    handleCerrarVinculo();
  };

  const { refDialog } = useModalAccesible({ abierto: pasoAlta !== null, onCerrar: cerrarFlujoAlta });

  const esMenor = formData.es_menor === true || Number(formData.es_menor) === 1;
  const correoBusquedaLimpio = emailBusqueda.trim();
  const correoBusquedaValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoBusquedaLimpio);
  const mensajeEstadoConsulta = correoBusquedaLimpio.length < 6
    ? "Ingresá al menos 6 caracteres para verificar el correo."
    : !correoBusquedaValido
      ? "Completá una dirección de correo válida para verificarla."
      : estadoConsultaCuenta === "buscando"
        ? "Verificando si existe una cuenta..."
        : estadoConsultaCuenta === "existe"
          ? "Existe una cuenta con este correo."
          : estadoConsultaCuenta === "no_existe"
            ? "No existe una cuenta con este correo."
            : estadoConsultaCuenta === "error"
              ? errorConsultaCuenta || "No se pudo verificar la cuenta. Intentá nuevamente."
              : "Verificaremos el correo automáticamente.";
  const camposTutor = new Set([
    "tutor_nombre",
    "tutor_apellido",
    "tutor_dni",
    "tutor.email",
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
    <>
    <AmbVistas
      // PROPS DE FORMULARIO Y MODAL ===
      modal={modal}
      modalEliminar={modalEliminar}
      tipoFormulario={tipoFormulario}
      entidad={entidad}
      dataTourPrefix="alumno"
      tituloPagina={tituloPagina}
      // Lógica para elegir qué inputs mostrar
      inputsEntidad={inputsVisibles}
      formData={formData}
      // Manejo de Errores y Validación
      errorsZod={errorsZod}
      errorGenerico={errorGenerico ?? errorConsultaCuenta}
      cargandoFormulario={cargandoFormulario || cargandoConsultaCuenta}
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
      onHandleAgregar={() => {
        handleCancelarResumen();
        setEmailBusqueda("");
        setTipoAltaBusqueda("adulto");
        setPasoAlta("pregunta");
      }}
      onHandleEstado={handleEstado}
      // PROPS DE ESTADO DE LISTADO Y ACCIONES ===
      carga={carga}
      enProceso={enProceso}
      error={estadoListado.error} // Usando el error del estadoListado
      statuscode={estadoListado.statuscode} // Usando el statuscode del estadoListado
      errorCodeListado={estadoListado.code}
      errorMessageListado={estadoListado.message}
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
    {pasoAlta && (
      <div className="modal_overlay_fix alumno-vinculo-overlay" role="presentation">
        <div
          ref={refDialog}
          className="alumno-vinculo-dialog alumno-alta-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="alumno-vinculo-titulo"
        >
        {pasoAlta === "confirmar" && cuentaAdultoExistente && estadoVinculoAdulto ? (
          <>
          <h2 id="alumno-vinculo-titulo">
            {estadoVinculoAdulto === "exito"
              ? "Alumno vinculado"
              : estadoVinculoAdulto === "ya_vinculado"
                ? "Ya está en esta academia"
                : "Cuenta existente en ELPHIS"}
          </h2>
          <div className="alumno-vinculo-detalle" id="alumno-vinculo-descripcion">
            <p>
              Alumno: <strong>{cuentaAdultoExistente.nombre} {cuentaAdultoExistente.apellidoInicial}.</strong>
            </p>
            {cuentaAdultoExistente.pinUltimosDigitos && (
              <p>PIN de asistencia terminado en <strong>••{cuentaAdultoExistente.pinUltimosDigitos}</strong></p>
            )}
          </div>
          {estadoVinculoAdulto === "confirmar" && (
            <p>Se conservarán la cuenta y el PIN existentes. No se mostrarán ni cambiarán otros datos.</p>
          )}
          {estadoVinculoAdulto === "ya_vinculado" && (
            <>
              <p>Este alumno ya está asociado a esta academia. No hace falta volver a vincularlo.</p>
              <div className="alumno-vinculo-detalle" aria-label="Datos de la academia asociada">
                <p><strong>Academia:</strong> {cuentaAdultoExistente.academia?.nombre || "Academia actual"}</p>
                {cuentaAdultoExistente.academia?.direccion && (
                  <p><strong>Domicilio:</strong> {cuentaAdultoExistente.academia.direccion}</p>
                )}
                {cuentaAdultoExistente.academia?.telefono && (
                  <p><strong>Teléfono:</strong> {cuentaAdultoExistente.academia.telefono}</p>
                )}
              </div>
            </>
          )}
          {mensajeVinculoAdulto && (
            <p
              className={estadoVinculoAdulto === "error" ? "alumno-vinculo-error" : "alumno-vinculo-exito"}
              role={estadoVinculoAdulto === "error" ? "alert" : "status"}
            >
              {mensajeVinculoAdulto}
            </p>
          )}
          <div className="alumno-vinculo-acciones">
            {estadoVinculoAdulto === "confirmar" || estadoVinculoAdulto === "error" ? (
              <>
                <Boton
                  texto={estadoVinculoAdulto === "error" ? "Reintentar vínculo" : "Vincular alumno a mi academia"}
                  logo="Check"
                  clase="aceptar"
                  type="button"
                  onClick={handleVincularAdulto}
                  cargando={cargandoVinculoAdulto}
                  disable={cargandoVinculoAdulto}
                />
                <Boton
                  texto="Volver a la búsqueda"
                  logo="Cancel"
                  clase="flechas"
                  type="button"
                  onClick={() => {
                    handleCancelarResumen();
                    setPasoAlta("busqueda");
                  }}
                  disable={cargandoVinculoAdulto}
                />
              </>
            ) : (
              <Boton
                texto="Listo"
                logo="Check"
                clase="aceptar"
                type="button"
                onClick={cerrarFlujoAlta}
              />
            )}
          </div>
          </>
        ) : pasoAlta === "confirmar" && cuentaTutorExistente && estadoVinculoMenor ? (
          <>
          <h2 id="alumno-vinculo-titulo">
            {estadoVinculoMenor === "exito" ? "Menor vinculado" : "Tutor existente en ELPHIS"}
          </h2>
          <div className="alumno-vinculo-detalle">
            <p>
              Tutor: <strong>{cuentaTutorExistente.nombre} {cuentaTutorExistente.apellidoInicial}.</strong>
            </p>
          </div>
          {estadoVinculoMenor !== "exito" && (
            <>
              {cuentaTutorExistente.menores.length === 0 ? (
                <p>Esta cuenta todavía no tiene menores registrados para seleccionar.</p>
              ) : (
                <fieldset className="alumno-vinculo-menores">
                  <legend>¿Cuál menor se inscribe en esta academia?</legend>
                  {cuentaTutorExistente.menores.map((menor, indice) => {
                    const nombreRepetido = cuentaTutorExistente.menores.filter(
                      (otroMenor) => otroMenor.nombre === menor.nombre
                    ).length > 1;

                    return (
                      <label className="alumno-vinculo-menor" key={`${menor.id}-${indice}`}>
                        <input
                          type="radio"
                          name="menor_existente"
                          value={menor.id}
                          checked={menorSeleccionadoId === menor.id}
                          disabled={menor.yaVinculado || cargandoVinculoMenor}
                          onChange={() => handleSeleccionarMenor(menor.id)}
                        />
                        <span>
                          {menor.nombre}{nombreRepetido ? ` (opción ${indice + 1})` : ""}
                        </span>
                        {menor.yaVinculado && <small>Ya está asociado a esta academia</small>}
                      </label>
                    );
                  })}
                </fieldset>
              )}
              {mensajeVinculoMenor && (
                <p
                  className={estadoVinculoMenor === "error" ? "alumno-vinculo-error" : ""}
                  role={estadoVinculoMenor === "error" ? "alert" : "status"}
                >
                  {mensajeVinculoMenor}
                </p>
              )}
            </>
          )}
          {estadoVinculoMenor === "exito" && mensajeVinculoMenor && (
            <p className="alumno-vinculo-exito" role="status">{mensajeVinculoMenor}</p>
          )}
          <div className="alumno-vinculo-acciones">
            {estadoVinculoMenor === "exito" ? (
              <Boton
                texto="Listo"
                logo="Check"
                clase="aceptar"
                type="button"
                onClick={cerrarFlujoAlta}
              />
            ) : (
              <>
                <Boton
                  texto={estadoVinculoMenor === "error" ? "Reintentar vínculo" : "Vincular menor seleccionado"}
                  logo="Check"
                  clase="aceptar"
                  type="button"
                  onClick={handleVincularMenor}
                  cargando={cargandoVinculoMenor}
                  disable={
                    cargandoVinculoMenor
                    || !menorSeleccionadoId
                    || Boolean(cuentaTutorExistente.menores.find((menor) => menor.id === menorSeleccionadoId)?.yaVinculado)
                  }
                />
                <Boton
                  texto="Agregar nuevo hijo"
                  logo="Add"
                  clase="agregar"
                  type="button"
                  onClick={() => {
                    handleAgregarNuevoHijo(emailBusqueda);
                    setPasoAlta(null);
                  }}
                  disable={cargandoVinculoMenor}
                />
                <Boton
                  texto="Volver a la búsqueda"
                  logo="Cancel"
                  clase="flechas"
                  type="button"
                  onClick={() => {
                    handleCancelarResumen();
                    setPasoAlta("busqueda");
                  }}
                  disable={cargandoVinculoMenor}
                />
              </>
            )}
          </div>
          </>
        ) : pasoAlta === "pregunta" ? (
          <>
            <h2 id="alumno-vinculo-titulo">¿Ya está en el sistema?</h2>
            <p>Elegí cómo continuar con el alta de esta persona.</p>
            <div className="alumno-vinculo-acciones">
              <Boton
                texto="Sí, ya tiene cuenta"
                logo="Check"
                clase="aceptar"
                type="button"
                onClick={() => setPasoAlta("busqueda")}
              />
              <Boton
                texto="No, es un alta nueva"
                logo="Add"
                clase="agregar"
                type="button"
                dataTour="alumno-alta-nueva"
                onClick={() => {
                  setPasoAlta(null);
                  handleAgragar(tipoAltaBusqueda === "menor"
                    ? { es_menor: true, "tutor.email": emailBusqueda }
                    : { email: emailBusqueda });
                }}
              />
              <Boton
                texto="Cancelar"
                logo="Cancel"
                clase="flechas"
                type="button"
                onClick={cerrarFlujoAlta}
              />
            </div>
          </>
        ) : (
          <>
            <h2 id="alumno-vinculo-titulo">Buscar cuenta existente</h2>
            <p>Ingresá el correo del alumno adulto o del tutor para encontrar la cuenta.</p>
            <form
              className="alumno-busqueda-form"
              onSubmit={(evento) => {
                evento.preventDefault();
              }}
            >
              <label className="alumno-alta-menor-toggle">
                <input
                  type="checkbox"
                  checked={tipoAltaBusqueda === "menor"}
                  onChange={(evento) => {
                    setTipoAltaBusqueda(evento.target.checked ? "menor" : "adulto");
                    handleCancelarResumen();
                  }}
                />
                <span>Menor</span>
              </label>
              <label className="alumno-alta-campo" htmlFor="alumno-cuenta-email">
                {tipoAltaBusqueda === "menor" ? "Correo del tutor" : "Correo electrónico"}
                <input
                  id="alumno-cuenta-email"
                  type="email"
                  autoComplete="email"
                  placeholder="correo@ejemplo.com"
                  value={emailBusqueda}
                  aria-describedby="alumno-cuenta-estado"
                  onChange={(evento) => {
                    setEmailBusqueda(evento.target.value);
                    handleCancelarResumen();
                  }}
                />
              </label>
              <p
                id="alumno-cuenta-estado"
                className={`alumno-cuenta-estado alumno-cuenta-estado--${estadoConsultaCuenta}`}
                role={estadoConsultaCuenta === "error" ? "alert" : "status"}
                aria-live="polite"
              >
                {mensajeEstadoConsulta}
              </p>
              <div className="alumno-vinculo-acciones">
                <Boton
                  texto="Seleccionar cuenta"
                  logo="Check"
                  clase="aceptar"
                  type="button"
                  onClick={() => setPasoAlta("confirmar")}
                  cargando={estadoConsultaCuenta === "buscando"}
                  disable={estadoConsultaCuenta !== "existe" || cargandoConsultaCuenta}
                />
                <Boton
                  texto="Volver"
                  logo="Back"
                  clase="flechas"
                  type="button"
                  onClick={() => {
                    handleCancelarResumen();
                    setPasoAlta("pregunta");
                  }}
                  disable={cargandoConsultaCuenta}
                />
                <Boton
                  texto="Cancelar"
                  logo="Cancel"
                  clase="flechas"
                  type="button"
                  onClick={cerrarFlujoAlta}
                  disable={cargandoConsultaCuenta}
                />
              </div>
            </form>
          </>
        )}
        </div>
      </div>
    )}
    </>
  );
};
