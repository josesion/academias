import { Fragment, type ReactNode } from "react";
import { GuiaSeccion } from "../GuiaSeccion";
import { useContextoAyudaPanel, useSubseccionGuia } from "../../../../hooks/ayuda/useGuiaSeccion";
import { obtenerRutaImagenGuia } from "../GuiaSeccion.funciones";

/**
 * Guía paso a paso: Panel Principal.
 *
 * Explica las secciones del dashboard principal y cómo interpretar las métricas.
 */

export const GuiaPanelPage = () => {
  const { esIntermedio } = useContextoAyudaPanel();

  const pasos = [
    {
      numero: 1,
      titulo: "Conocer el panel principal",
      descripcion:
        "Al ingresar al sistema, verás el panel principal con un saludo personalizado que incluye tu nombre, el nombre de tu escuela y la fecha actual. Este es tu centro de control.",
      imagen: "1",
      nota: "Captura: Panel principal completo con todas las secciones visibles.",
      rutaPermiso: "/user_manager_priv",
    },
    {
      numero: 2,
      titulo: "Revisar las métricas superiores",
      descripcion:
        "En la parte superior verás tarjetas con métricas clave: Alumnos (con planes activos), Alumnos Nuevos (inscripciones del mes), Próximos vencimientos (que vencen en 7 días), Vencidos (este mes) y Total caja (si tienes plan Intermedio).",
      imagen: "2",
      nota: "Captura: Tarjetas de métricas superiores del dashboard.",
      rutaPermiso: "/user_manager_priv",
    },
    {
      numero: 3,
      titulo: "Usar los botones de acción rápida",
      descripcion: (
        <Fragment>
          <p>
            En el encabezado del panel encontrarás botones que te permiten actuar sin salir de la página principal.
            Presioná "Asistencia rápida" para abrir un modal con varias opciones:
          </p>
          <SubSeccionExpandible
            titulo="Registrar un alumno individual"
            icono="👤"
            imagen="3.1"
            nota="Captura: Modal de asistencia rápida en modo alumno, buscando por nombre o DNI."
          >
            <p>
              En la pestaña <strong>"Alumno"</strong>, buscá al alumno por nombre o DNI, seleccioná la clase del día y presioná <strong>"Registrar asistencia"</strong>.
            </p>
            <p>
              Ideal para registrar la presencia de un solo alumno de forma rápida.
            </p>
          </SubSeccionExpandible>
          <SubSeccionExpandible
            titulo="Registrar asistencia grupal con plantilla"
            icono="📋"
            imagen="3.2"
            nota="Captura: Modal de asistencia rápida en modo plantilla, con la lista de alumnos y checkboxes."
          >
            <p>
              En la pestaña <strong>"Plantilla"</strong>, seleccioná una plantilla predefinida (por ejemplo, "Grupo lunes Salsa") y la clase del día.
            </p>
            <p>
              Se mostrará una tabla con todos los alumnos del grupo; marcá con un checkbox a los que asistieron y presioná <strong>"Registrar grupo"</strong>.
            </p>
            <p>
              Ideal para tomar asistencia de varios alumnos a la vez en segundos.
            </p>
          </SubSeccionExpandible>
          <SubSeccionExpandible
            titulo="Crear una nueva plantilla"
            icono="➕"
            imagen="3.3"
            nota="Captura: Pestaña 'Plantillas' del modal, mostrando el formulario para crear una nueva plantilla con nombre y búsqueda de alumnos."
          >
            <p>
              Ve a la pestaña <strong>"Plantillas"</strong> del mismo modal de asistencia rápida.
            </p>
            <p>
              Ponéle un nombre al grupo (por ejemplo, "Martes Tango Principiante"), buscá y agregá los alumnos que pertenecen a ese grupo, y confirmá.
            </p>
            <p>
              Después podés usar esa plantilla cada vez que necesites tomar asistencia grupal sin tener que buscar alumno por alumno.
            </p>
          </SubSeccionExpandible>
          <div className="guia-desc-columna" style={{ marginTop: "0.75rem" }}>
            <p className="guia-desc-columna-titulo">
              📝 Inscribir
            </p>
            <p>
              El botón "Inscribir" abre el formulario rápido sin salir del panel. Para continuar, seleccioná un alumno y un plan.
            </p>
            <p>
              {esIntermedio
                ? "En Intermedio también elegís un método de pago. Si Caja está cerrada al confirmar, podés abrirla desde el formulario; al volver, revisá los datos y enviá la inscripción otra vez."
                : "En este plan el formulario no requiere método de pago ni una caja abierta."}
            </p>
            <p className="guia-desc-nota">
              💡 La inscripción no necesita que exista un horario como requisito técnico.
            </p>
          </div>
        </Fragment>
      ),
      imagen: "3",
      nota: esIntermedio
        ? "Captura: Botones 'Asistencia rápida' y 'Inscribir' en el encabezado del panel."
        : "Captura: Botón 'Asistencia rápida' en el encabezado del panel.",
      rutaPermiso: "/user_manager_priv",
    },
    {
      numero: 4,
      titulo: "Consultar inscripciones recientes",
      descripcion:
        "El listado de inscripciones muestra las más recientes con indicadores de color: 🔴 Rojo (7 días o menos para vencer), 🟡 Amarillo (14 días o menos), 🟢 Verde (más de 14 días). Puedes filtrar por 'Todas', 'Por vencer' o 'Últimas'.",
      imagen: "4",
      nota: "Captura: Listado de inscripciones con los filtros e indicadores de color.",
      rutaPermiso: "/user_manager_priv",
    },
    {
      numero: 5,
      titulo: "Ver clases y asistencia del día",
      descripcion:
        "La sección de clases muestra los horarios del día con el estado de cada clase (en curso / sin curso) y las asistencias registradas hasta el momento.",
      imagen: "5",
      nota: "Captura: Sección de clases del día con estados y asistencias.",
      rutaPermiso: "/user_manager_priv",
    },
    {
      numero: 6,
      titulo: "Revisar el historial de movimientos",
      descripcion:
        "La línea de tiempo reúne acciones registradas en distintos módulos y las agrupa por fecha. Cada registro muestra la acción, el módulo, la hora, una descripción y quién la realizó. Deslizá horizontalmente o usá las flechas laterales para consultar más registros.",
      imagen: "6",
      nota: "Captura: Carrusel horizontal del historial de movimientos.",
      rutaPermiso: "/user_manager_priv",
    },
    {
      numero: 7,
      titulo: "Atender alertas de vencimiento",
      descripcion:
        "Si tu suscripción del sistema está por vencer (7 días o menos), aparecerá una alerta flotante recordándote renovar. No la ignores para no perder acceso al sistema.",
      imagen: "panel-alerta-vencimiento",
      nota: "Captura: Alerta flotante de vencimiento de suscripción.",
      rutaPermiso: "/user_manager_priv",
    },
  ];

  return (
    <GuiaSeccion
      titulo="Panel Principal"
      subtitulo="Conoce las secciones y métricas del dashboard principal."
      carpetaImagenes="panel"
      pasos={pasos}
    />
  );
};

/**
 * Sub-sección expandible dentro de un paso del manual.
 *
 * Permite colapsar y expandir contenido detallado con imagen opcional.
 */
function SubSeccionExpandible({
  titulo,
  icono,
  imagen,
  nota,
  children,
}: {
  titulo: string;
  icono: string;
  imagen?: string;
  nota?: string;
  children: ReactNode;
}) {
  const { expandido, alternar, imagenNoDisponible, manejarErrorImagen } = useSubseccionGuia();

  return (
    <div className="guia-subseccion">
      <button
        type="button"
        className="guia-subseccion-header"
        onClick={alternar}
        aria-expanded={expandido}
      >
        <span className="guia-subseccion-icono">{icono}</span>
        <span className="guia-subseccion-titulo">{titulo}</span>
        <span className={`guia-subseccion-flecha ${expandido ? "abierto" : ""}`}>▼</span>
      </button>
      {expandido && (
        <div className="guia-subseccion-contenido">
          {children}
          {imagen && (
            <div className="guia-subseccion-imagen-wrapper">
              {imagenNoDisponible ? (
                <div className="guia-seccion-paso-imagen-placeholder">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <path d="M21 15l-5-5L5 21" />
                  </svg>
                  <span className="guia-seccion-paso-imagen-placeholder-texto">{imagen}.png</span>
                </div>
              ) : (
                <img
                  src={obtenerRutaImagenGuia("panel", imagen)}
                  alt={titulo}
                  className="guia-seccion-paso-imagen"
                  onError={manejarErrorImagen}
                />
              )}
              {nota && <p className="guia-seccion-paso-nota">{nota}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
