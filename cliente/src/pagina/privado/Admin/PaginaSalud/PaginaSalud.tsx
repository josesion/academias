import { LuActivity, LuRefreshCw, LuTrash2 } from "react-icons/lu";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  type AlertaConsultaLenta,
  type AlertaErrorHttp500,
  type AlertaRespuestaHttp,
  type DiagnosticoSalud,
} from "../../../../servicio/salud.fetch";
import { usePaginaSalud } from "../../../../hooks/Administrador/usePaginaSalud";
import {
  crearFormateadorEtiquetaTemporal,
  fechaComoAtributo,
  formatearActualizacion,
  formatearDuracion,
  formatearEtiquetaTooltip,
  formatearFecha,
  formatearMemoria,
  formatearUptime,
  formatearValorEje,
  formatearValorPool,
  formatearValorTooltip,
  prepararDatosGraficoSalud,
} from "./PaginaSalud.funciones";
import "./paginasalud.css";

/** Presenta las alertas SQL lentas y su nivel de severidad. */
const PanelConsultasLentas = ({
  grupo,
}: {
  grupo: DiagnosticoSalud["alertas"]["consultasLentas"];
}) => (
  <section className="salud_alertas_panel" aria-labelledby="salud-sql-titulo">
    <header className="salud_alertas_cabecera">
      <div>
        <h2 id="salud-sql-titulo">Consultas SQL lentas</h2>
        <p>Consultas de 300 ms o más, sin parámetros.</p>
      </div>
      <span className="salud_conteo">{grupo.cantidad}</span>
    </header>

    {grupo.registros.length === 0 ? (
      <p className="salud_vacio">No hay consultas lentas registradas.</p>
    ) : (
      <ol className="salud_lista salud_lista_sql">
        {grupo.registros.map((alerta: AlertaConsultaLenta, indice) => (
          <li className="salud_registro" key={`${alerta.fecha}-${indice}`}>
            <div className="salud_registro_meta">
              <span className={`salud_nivel salud_nivel_${alerta.nivel}`}>
                {alerta.nivel === "critico" ? "Crítica" : "Advertencia"}
              </span>
              <strong>{formatearDuracion(alerta.duracionMs)}</strong>
              <time dateTime={fechaComoAtributo(alerta.fecha)}>
                {formatearFecha(alerta.fecha)}
              </time>
            </div>
            <code className="salud_sql">{alerta.sql}</code>
          </li>
        ))}
      </ol>
    )}
  </section>
);

/** Presenta las respuestas HTTP lentas o con estado de error. */
const PanelRespuestasHttp = ({
  grupo,
}: {
  grupo: DiagnosticoSalud["alertas"]["respuestasHttp"];
}) => (
  <section className="salud_alertas_panel" aria-labelledby="salud-http-titulo">
    <header className="salud_alertas_cabecera">
      <div>
        <h2 id="salud-http-titulo">Respuestas HTTP lentas o con error</h2>
        <p>Solicitudes de 500 ms o más, o con estado 500+.</p>
      </div>
      <span className="salud_conteo">{grupo.cantidad}</span>
    </header>

    {grupo.registros.length === 0 ? (
      <p className="salud_vacio">No hay respuestas lentas o con error.</p>
    ) : (
      <ol className="salud_lista">
        {grupo.registros.map((alerta: AlertaRespuestaHttp, indice) => (
          <li className="salud_registro" key={`${alerta.fecha}-${indice}`}>
            <div className="salud_registro_meta">
              <span className="salud_metodo">{alerta.metodo}</span>
              <strong className={alerta.statusCode >= 500 ? "salud_estado_error" : ""}>
                {alerta.statusCode}
              </strong>
              <strong>{formatearDuracion(alerta.duracionMs)}</strong>
              <time dateTime={fechaComoAtributo(alerta.fecha)}>
                {formatearFecha(alerta.fecha)}
              </time>
            </div>
            <code className="salud_ruta">{alerta.ruta}</code>
            {alerta.id_escuela !== undefined && (
              <span className="salud_escuela">Escuela {alerta.id_escuela}</span>
            )}
          </li>
        ))}
      </ol>
    )}
  </section>
);

/** Presenta los resúmenes de errores 500 capturados por el servidor. */
const PanelErrores500 = ({
  grupo,
}: {
  grupo: DiagnosticoSalud["alertas"]["errores500"];
}) => (
  <section className="salud_alertas_panel salud_alertas_panel_ancho" aria-labelledby="salud-500-titulo">
    <header className="salud_alertas_cabecera">
      <div>
        <h2 id="salud-500-titulo">Errores HTTP 500</h2>
        <p>Resúmenes capturados por el manejador global.</p>
      </div>
      <span className="salud_conteo salud_conteo_error">{grupo.cantidad}</span>
    </header>

    {grupo.registros.length === 0 ? (
      <p className="salud_vacio">No hay errores 500 registrados.</p>
    ) : (
      <ol className="salud_lista">
        {grupo.registros.map((alerta: AlertaErrorHttp500, indice) => (
          <li className="salud_registro salud_error_registro" key={`${alerta.fecha}-${indice}`}>
            <div className="salud_registro_meta">
              <strong className="salud_estado_error">500</strong>
              <time dateTime={fechaComoAtributo(alerta.fecha)}>
                {formatearFecha(alerta.fecha)}
              </time>
              {alerta.metodo && <span className="salud_metodo">{alerta.metodo}</span>}
              {alerta.ruta && <code className="salud_ruta">{alerta.ruta}</code>}
            </div>
            <p>{alerta.mensaje}</p>
          </li>
        ))}
      </ol>
    )}
  </section>
);

/** Dibuja la serie temporal a partir de las alertas recientes disponibles. */
const GraficoActividadTemporal = ({ diagnostico }: { diagnostico: DiagnosticoSalud }) => {
  const { puntos, rangoMs, limiteVertical, cantidadAlertas } = prepararDatosGraficoSalud(diagnostico);
  const formatearTickTemporal = crearFormateadorEtiquetaTemporal(rangoMs);

  return (
    <section className="salud_sistema salud_timeline" aria-labelledby="salud-timeline-titulo">
      <header className="salud_seccion_cabecera">
        <div>
          <h2 id="salud-timeline-titulo">Duración de alertas en el tiempo</h2>
          <p>Consultas SQL y respuestas HTTP lentas o con error, medidas en milisegundos.</p>
        </div>
      </header>

      {puntos.length === 0 ? (
        <div className="salud_grafico_vacio" role="status">
          <LuActivity aria-hidden="true" />
          <p>
            Todavía no hay alertas con duración para graficar. Se mostrarán cuando una consulta
            tarde 300 ms o más o una respuesta HTTP supere los umbrales configurados.
          </p>
        </div>
      ) : (
        <figure className="salud_grafico">
          <div className="salud_grafico_leyenda" aria-label="Series del gráfico">
            <span>
              <i className="salud_grafico_muestra salud_grafico_muestra_sql" aria-hidden="true" />
              Consultas SQL
            </span>
            <span>
              <i className="salud_grafico_muestra salud_grafico_muestra_http" aria-hidden="true" />
              Respuestas HTTP
            </span>
          </div>

          <div
            className="salud_grafico_contenedor"
            role="img"
            aria-label={`Gráfico temporal de duración de ${cantidadAlertas} alertas SQL y HTTP retenidas.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={puntos} margin={{ top: 12, right: 12, bottom: 4, left: 0 }}>
                <CartesianGrid stroke="var(--borde)" vertical={false} />
                <XAxis
                  dataKey="fechaMs"
                  type="number"
                  scale="time"
                  domain={["dataMin", "dataMax"]}
                  tickFormatter={formatearTickTemporal}
                  tick={{ fill: "var(--texto-secundario)", fontSize: 11 }}
                  axisLine={{ stroke: "var(--borde)" }}
                  tickLine={{ stroke: "var(--borde)" }}
                  minTickGap={24}
                />
                <YAxis
                  domain={[0, limiteVertical]}
                  tickFormatter={formatearValorEje}
                  tick={{ fill: "var(--texto-secundario)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip
                  cursor={{ stroke: "var(--borde-hover)" }}
                  contentStyle={{
                    background: "var(--fondo-superficie)",
                    border: "1px solid var(--borde-hover)",
                    borderRadius: "var(--radio-sm)",
                    color: "var(--texto-principal)",
                    boxShadow: "var(--sombra-md)",
                  }}
                  labelStyle={{
                    color: "var(--texto-secundario)",
                    fontFamily: "var(--fuente-principal)",
                    fontSize: "var(--texto-xs)",
                  }}
                  itemStyle={{
                    color: "var(--texto-principal)",
                    fontFamily: "var(--fuente-principal)",
                    fontSize: "var(--texto-sm)",
                    fontWeight: "600",
                  }}
                  labelFormatter={formatearEtiquetaTooltip}
                  formatter={formatearValorTooltip}
                />
                <Line
                  type="monotone"
                  dataKey="consultasLentas"
                  name="Consultas SQL"
                  stroke="var(--color-secundario)"
                  strokeWidth={2.5}
                  dot={{ r: 3, strokeWidth: 1 }}
                  activeDot={{ r: 5 }}
                  connectNulls
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="respuestasHttp"
                  name="Respuestas HTTP"
                  stroke="var(--color-exito)"
                  strokeWidth={2.5}
                  dot={{ r: 3, strokeWidth: 1 }}
                  activeDot={{ r: 5 }}
                  connectNulls
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <figcaption className="salud_grafico_nota">
            Solo se grafican alertas retenidas en memoria (hasta 100 por categoría); los espacios
            sin eventos no representan mediciones ni un historial continuo.
          </figcaption>
        </figure>
      )}
    </section>
  );
};

/** Renderiza el diagnóstico y delega su estado y operaciones al hook de salud. */
export const PaginaSalud = () => {
  const {
    diagnostico,
    cargando,
    actualizando,
    limpiando,
    error,
    aviso,
    actualizadoEn,
    modalLimpiezaRef,
    cargarDiagnostico,
    abrirConfirmacion,
    cerrarConfirmacion,
    manejarLimpieza,
    manejarCancelacionModal,
    manejarClickModal,
  } = usePaginaSalud();

  return (
    <section className="pagina_salud">
      <header className="salud_encabezado">
        <div className="salud_titulos">
          <h1>Salud del sistema</h1>
          <p>Estado de MySQL, uso de Node.js y actividad reciente del servidor.</p>
        </div>

        <div className="salud_acciones">
          <button
            className="salud_boton salud_boton_secundario"
            type="button"
            onClick={cargarDiagnostico}
            disabled={actualizando || limpiando}
            aria-busy={actualizando}
          >
            <LuRefreshCw aria-hidden="true" className={actualizando ? "salud_girando" : ""} />
            Actualizar
          </button>
          <button
            className="salud_boton salud_boton_peligro"
            type="button"
            onClick={abrirConfirmacion}
            disabled={!diagnostico || limpiando || actualizando}
          >
            <LuTrash2 aria-hidden="true" />
            Limpiar alertas
          </button>
        </div>
      </header>

      <dialog
        ref={modalLimpiezaRef}
        className="salud_modal"
        aria-labelledby="salud-modal-limpieza-titulo"
        aria-describedby="salud-modal-limpieza-descripcion"
        onCancel={manejarCancelacionModal}
        onClose={cerrarConfirmacion}
        onClick={manejarClickModal}
      >
        <h2 id="salud-modal-limpieza-titulo">¿Limpiar todas las alertas?</h2>
        <p id="salud-modal-limpieza-descripcion">
          Se vaciarán las consultas lentas, respuestas HTTP y errores 500 guardados en memoria.
          Esta acción no se puede deshacer.
        </p>
        <div className="salud_modal_acciones">
          <button
            className="salud_boton"
            type="button"
            onClick={cerrarConfirmacion}
            disabled={limpiando}
            autoFocus
          >
            Cancelar
          </button>
          <button
            className="salud_boton salud_boton_peligro"
            type="button"
            onClick={manejarLimpieza}
            disabled={limpiando}
            aria-busy={limpiando}
          >
            <LuTrash2 aria-hidden="true" />
            {limpiando ? "Limpiando…" : "Sí, limpiar alertas"}
          </button>
        </div>
      </dialog>

      {aviso && (
        <p className="salud_mensaje salud_mensaje_exito" role="status">
          {aviso}
        </p>
      )}
      {error && (
        <div className="salud_mensaje salud_mensaje_error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={cargarDiagnostico}>
            Reintentar
          </button>
        </div>
      )}

      {cargando && !diagnostico ? (
        <div className="salud_carga" role="status" aria-live="polite" aria-busy="true">
          <span className="salud_spinner" aria-hidden="true" />
          Consultando el estado del servidor…
        </div>
      ) : diagnostico ? (
        <>
          <section
            className={`salud_mysql ${diagnostico.mysql.estado === "ok" ? "salud_mysql_ok" : "salud_mysql_error"}`}
            aria-labelledby="salud-mysql-titulo"
          >
            <div className="salud_mysql_icono" aria-hidden="true">
              <LuActivity />
            </div>
            <div className="salud_mysql_texto">
              <h2 id="salud-mysql-titulo">Conexión a MySQL</h2>
              <p>
                {diagnostico.mysql.estado === "ok"
                  ? "El ping SELECT 1 respondió correctamente."
                  : "El ping no respondió correctamente; el resto del diagnóstico sigue disponible."}
              </p>
            </div>
            <div className="salud_mysql_resultado" role="status">
              <span className="salud_mysql_estado">
                {diagnostico.mysql.estado === "ok" ? "Operativo" : "Sin respuesta"}
              </span>
              <strong>{formatearDuracion(diagnostico.mysql.latenciaMs)}</strong>
            </div>
          </section>

          <section className="salud_sistema" aria-labelledby="salud-runtime-titulo">
            <header className="salud_seccion_cabecera">
              <div>
                <h2 id="salud-runtime-titulo">Proceso y conexiones</h2>
                <p>{formatearActualizacion(actualizadoEn)}</p>
              </div>
            </header>
            <dl className="salud_metricas">
              <div>
                <dt>Uptime</dt>
                <dd>{formatearUptime(diagnostico.node.uptime)}</dd>
              </div>
              <div>
                <dt>Memoria RSS</dt>
                <dd>{formatearMemoria(diagnostico.node.memoriaMb.rss)}</dd>
              </div>
              <div>
                <dt>Heap usado / total</dt>
                <dd>
                  {formatearMemoria(diagnostico.node.memoriaMb.heapUsed)} / {formatearMemoria(diagnostico.node.memoriaMb.heapTotal)}
                </dd>
              </div>
              <div>
                <dt>Pool MySQL</dt>
                <dd>{diagnostico.mysql.pool.disponible ? "Estadísticas disponibles" : "Estadísticas no expuestas"}</dd>
              </div>
              <div>
                <dt>Conexiones totales</dt>
                <dd>{formatearValorPool(diagnostico.mysql.pool.conexionesTotales)}</dd>
              </div>
              <div>
                <dt>Conexiones libres</dt>
                <dd>{formatearValorPool(diagnostico.mysql.pool.conexionesLibres)}</dd>
              </div>
              <div>
                <dt>En espera</dt>
                <dd>{formatearValorPool(diagnostico.mysql.pool.conexionesEnCola)}</dd>
              </div>
            </dl>
          </section>

          <GraficoActividadTemporal diagnostico={diagnostico} />

          <div className="salud_alertas_grid">
            <PanelConsultasLentas grupo={diagnostico.alertas.consultasLentas} />
            <PanelRespuestasHttp grupo={diagnostico.alertas.respuestasHttp} />
            <PanelErrores500 grupo={diagnostico.alertas.errores500} />
          </div>
        </>
      ) : error ? null : (
        <div className="salud_sin_datos" role="status">
          El diagnóstico todavía no está disponible. Usá “Reintentar” para volver a consultar.
        </div>
      )}
    </section>
  );
};