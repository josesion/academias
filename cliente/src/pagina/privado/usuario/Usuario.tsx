import "./usuario.css";
import { useRef, useState, useEffect, useId, useContext } from "react";
import { RutasProtegidasContext } from "../../../contexto/protectRutas";

import { TarjetaMetrica } from "../../../componentes/Metricas/TajetaMetricas/TarjetaMetrica";
import { AlertaVencimiento } from "../../../componentes/AlertaVencimiento/AlertaVencimiento";
import { Asistencia } from "../../../componentes/Horarios/Asistencias/Asistencias";
import { MetricasHistorial } from "../../../componentes/Historial/Historial.metricas";
import { AsistenciaRapida } from "../../../componentes/AsistenciaRapida/AsistenciaRapida";
import { InscripcionRapida } from "../../../componentes/Inscripciones/InscripcionRapida/InscripcionRapida";
import { PanelClima } from "../../../componentes/PanelClima/PanelClima";
import { Boton } from "../../../componentes/generales/Boton/Boton";
import { ListadoInscripcionesDashboard } from "../../../componentes/ListadoInscripcionesDashboard/ListadoInscripcionesDashboard";
import { PortadaEscuela } from "../../../componentes/generales/PortadaEscuela/PortadaEscuela";
import { metricasUsuarioSeting } from "../../../hookNegocios/metricasUsuarios";
import { useAbmDatosEscuela } from "../../../hookNegocios/abmDatosEscuela";
import { diasHastaVencimiento } from "../../../utils/fecha";
import { useEstadoCajaDashboard } from "../../../hooks/dashboard/useEstadoCajaDashboard";

export const UsuarioPage = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const refTitulo = useRef<HTMLHeadingElement>(null);

  const metricasId = useId();
  const clasesId = useId();
  const historialId = useId();

  const { state, rolTipo, refrescarAsistencia } = metricasUsuarioSeting();
  const { datos: datosEscuela } = useAbmDatosEscuela();
  const { rol } = useContext(RutasProtegidasContext);
  const [logoFallido, setLogoFallido] = useState(false);
  const nombreEscuela = datosEscuela?.razon_social || rol?.razon_social || "la escuela";
  const inicialesEscuela = nombreEscuela
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase())
    .join("") || "ES";

  // Saludo personalizado con nombre, escuela y fecha actual
  const fechaActual = new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date());

  // La tarjeta de vencimiento solo se pinta con carga (skeleton), con error
  // o con 7 días o menos para el vencimiento. Se usa para controlar la
  // visibilidad del PanelClima y del AlertaVencimiento.
  const [alertaVisible, setAlertaVisible] = useState(false);

  useEffect(() => {
    const dias = diasHastaVencimiento(
      state.fechaVencimiento?.fecha_vencimiento,
    );

    setAlertaVisible(
      Boolean(state.carga.vencimiento) ||
        Boolean(state.error.vencimiento) ||
        (dias !== null && dias <= 7),
    );
  }, [
    state.fechaVencimiento,
    state.carga.vencimiento,
    state.error.vencimiento,
  ]);

  useEffect(() => {
    setLogoFallido(false);
  }, [datosEscuela?.urlImagen]);

  // La alerta solo está montada cuando hay fecha de vencimiento; `alertaVisible`
  // también se activa durante la carga o el error, así que se combinan ambos.
  const alertaMontada = Boolean(state.fechaVencimiento) && alertaVisible;

  // Al cerrar el cuadro de clima se devuelve el foco al título de la página
  // para no dejarlo en <body> (spec 053).
  const enfocarTitulo = () => refTitulo.current?.focus();

  // Carga global: se muestra mientras haya cualquier carga crítica inicial
  const cargandoGlobal =
    state.carga.tarjeta ||
    state.carga.clases ||
    state.carga.historial ||
    state.carga.vencimiento;
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modalInscripcionAbierto, setModalInscripcionAbierto] = useState(false);

  const cerrarAsistenciaRapida = () => setModalAbierto(false);
  const cerrarInscripcionRapida = () => setModalInscripcionAbierto(false);

  const { estadoCaja } = useEstadoCajaDashboard();

  return (
    // NO va `<main>` ni `role="main"`: el layout (`menuManager.tsx`) ya aporta
    // el unico `<main id="contenido_principal">` de la pagina (y es el destino
    // del skip link). Un segundo landmark `main` anidado es invalido.
    <div className="usuario_contenedor_metricas" ref={containerRef}>
      {/* Carga global inicial */}
      {cargandoGlobal && (
        <div className="carga-global" aria-live="polite" aria-busy="true">
          <div className="spinner" aria-hidden="true" />
          <span className="visually-hidden">
            Cargando panel de la academia...
          </span>
        </div>
      )}

      <PortadaEscuela
        url={datosEscuela?.urlPortada}
        className="usuario_portada"
        loading="eager"
        mostrarFallback={false}
      />

      {/* Encabezado: logo y títulos, acciones rápidas y clima */}
      <header className="usuario_encabezado">
        <div className="usuario_encabezado_principal">
          <div className="usuario_encabezado_identidad">
            <div className="usuario_logo_escuela">
              {datosEscuela?.urlImagen && !logoFallido ? (
                <img
                  src={datosEscuela.urlImagen}
                  alt={`Logo de ${nombreEscuela}`}
                  onError={() => setLogoFallido(true)}
                />
              ) : (
                <span aria-label={`Logo de ${nombreEscuela} no disponible`}>
                  {inicialesEscuela}
                </span>
              )}
            </div>

            <div className="usuario_encabezado_titulos">
              <span className="usuario_encabezado_etiqueta">Principal</span>

              {rol?.usuario && rol?.razon_social && (
                <p className="usuario_saludo">
                  Hola, {rol.usuario} — Bienvenido a {rol.razon_social} •{" "}
                  {fechaActual}
                </p>
              )}

              <h1 ref={refTitulo} tabIndex={-1}>
                Panel de la academia
              </h1>

              <p>Alumnos, asistencia y actividad reciente de tu escuela.</p>
            </div>
          </div>

          <div className="usuario_encabezado_botones">
            <Boton
              clase="listar"
              texto="Asistencia rápida"
              logo="List"
              onClick={() => setModalAbierto(true)}
              aria-label="Abrir asistencia rápida manual"
            />
            <div className="usuario_inscribir_grupo">
              <Boton
                clase="agregar"
                texto="Inscribir"
                logo="Add"
                onClick={() => setModalInscripcionAbierto(true)}
                disable={rolTipo === "intermedio" && estadoCaja === "cerrada"}
                cargando={false}
                aria-label="Abrir inscripción rápida de alumno"
              />
              {rolTipo === "intermedio" && estadoCaja === "cerrada" && (
                <p className="usuario_aviso_caja">Abrir caja para empezar</p>
              )}
            </div>
          </div>
        </div>

        <PanelClima alertaMontada={alertaMontada} onCerrar={enfocarTitulo} />
      </header>
      <AsistenciaRapida
        abierto={modalAbierto}
        onCerrar={cerrarAsistenciaRapida}
        onAsistenciaRegistrada={refrescarAsistencia}
      />
      <InscripcionRapida
        abierto={modalInscripcionAbierto}
        onCerrar={cerrarInscripcionRapida}
      />

      {/* =======================
          MÉTRICAS SUPERIORES
      ======================== */}
      <section aria-labelledby={metricasId} className="usuario_metricas_grupo1">
        <h2 id={metricasId} className="visually-hidden">
          Métricas principales
        </h2>
        <div
          className="usuario_metricas_tarjetas"
          role="list"
          aria-label="Tarjetas de métricas de la academia"
        >
          <TarjetaMetrica
            carga={state.carga.tarjeta}
            tipo="activos"
            titulo="Alumnos"
            valor={state.tarjetas?.total_activos ?? 0}
            porcentaje={state.tarjetas?.porcentaje_activos}
            leyenda="Con planes activos."
          />
          <TarjetaMetrica
            carga={state.carga.tarjeta}
            tipo="nuevos"
            titulo="Alumnos Nuevos"
            valor={state.tarjetas?.nuevos_este_mes ?? 0}
            porcentaje={state.tarjetas?.porcentaje_nuevos_real}
          />
          <TarjetaMetrica
            carga={state.carga.tarjeta}
            tipo="por_vencer"
            titulo="Prox. vencimientos"
            valor={state.tarjetas?.vencen_proximos ?? 0}
            porcentaje={state.tarjetas?.porcentaje_vencen_proximos}
            leyenda="En 7 dias"
          />
          <TarjetaMetrica
            carga={state.carga.tarjeta}
            tipo="vencidos"
            titulo="Vencidos"
            valor={state.tarjetas?.vencidos_este_mes ?? 0}
            porcentaje={state.tarjetas?.porcentaje_vencidos}
            leyenda="De este mes"
          />
          {rolTipo === "intermedio" && (
            <TarjetaMetrica
              carga={state.carga.tarjeta}
              tipo="caja"
              titulo="Total caja"
              valor={state.tarjetas?.total_caja ?? 0}
              leyenda="En esta sesion"
            />
          )}
        </div>
        {/* Inscripciones y Asistencia lado a lado en desktop, columna en móvil */}
        <div className="usuario_inscripciones_asistencia_row">
          <div className="usuario_inscripciones_columna">
            <ListadoInscripcionesDashboard />
          </div>

          <div className="usuario_asistencia_columna">
            <section
              aria-labelledby={clasesId}
              className="usuario_clases_section"
            >
              <h2 id={clasesId} className="visually-hidden">
                Clases y asistencia
              </h2>
              <Asistencia
                asistencia={state.asistencias ?? []}
                clases={state.clases}
                estadoClase={
                  (state.asistencias ?? []).length > 0
                    ? "EN CURSO"
                    : "SIN CURSO"
                }
                cargaClases={state.carga.clases}
                horariosDelDia={state.horariosDelDia ?? []}
                cargaHorarios={state.carga.horariosDelDia}
                errorHorarios={state.error.horariosDelDia}
              />
            </section>
          </div>
        </div>
      </section>

      {/* =======================
          HISTORIAL — Carrusel horizontal al final
      ======================== */}
      <section
        aria-labelledby={historialId}
        className="usuario_seccion_historial"
      >
        <h2 id={historialId} className="visually-hidden">
          Historial de movimientos
        </h2>
        <div role="region" aria-label="Historial de movimientos">
          <MetricasHistorial historial={state.historial ?? []} />
        </div>
      </section>

      {/* Alerta de vencimiento — flotante, no en el flujo */}
      {state.fechaVencimiento && (
        <AlertaVencimiento
          fechaVencimiento={state.fechaVencimiento?.fecha_vencimiento}
          carga={state.carga.vencimiento}
          mensajeError={state.error.vencimiento}
        />
      )}
    </div>
  );
};
