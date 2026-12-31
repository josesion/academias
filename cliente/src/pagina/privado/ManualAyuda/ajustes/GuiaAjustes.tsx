import { Fragment } from "react";
import { GuiaSeccion } from "../GuiaSeccion";

/**
 * Guía paso a paso: Ajustes.
 *
 * Explica cómo configurar niveles, géneros musicales, categorías y tipos de cuenta.
 */
export const GuiaAjustesPage = () => {
  const pasos = [
    {
      numero: 1,
      titulo: "Acceder a la sección de Ajustes",
      descripcion: (
        <Fragment>
          <p>
            Desde el menú lateral, ve a <strong>"Ajustes"</strong>. Las opciones que aparecen dependen del plan y el rubro de tu escuela. No hace falta completar todos los catálogos para iniciar la app.
          </p>
        </Fragment>
      ),
      imagen: "ajustes-click",
      nota: "Captura: Ícono de engranaje en el menú lateral — hacer clic aquí para abrir Ajustes.",
    },
    {
      numero: 2,
      titulo: "Gestionar Niveles",
      descripcion:
        'En el rubro baile, ve a "Ajustes" → "Niveles" para administrar los niveles que se seleccionan al crear horarios. Esta opción no aparece en el menú de gym y no es una configuración obligatoria para iniciar la app.',
      imagen: "ajustes-niveles-listado",
      nota: "Captura: Listado de niveles con botones de acción.",
      rutaPermiso: "/user_nivel",
      rubros: ["baile"],
    },
    {
      numero: 3,
      titulo: "Dar de alta o dar de baja un nivel",
      descripcion:
        'Para dar de alta un nivel, presioná "Agregar", ingresá su nombre y confirmá. Para desactivarlo, usá la acción correspondiente del listado y confirmá en el modal.',
      imagen: "ajustes-niveles-alta-y-baja",
      nota: "Captura: Modal de alta de nivel y modal de confirmación de baja.",
      rutaPermiso: "/user_nivel",
      rubros: ["baile"],
    },
    {
      numero: 4,
      titulo: "Gestionar Géneros Musicales o Tipos de Entrenamiento",
      descripcion:
        'Ve a "Ajustes" → "Géneros Musicales"; en gym el menú muestra esta entidad como "Entrenamientos". Administrá los tipos que se eligen al crear horarios.',
      imagen: "ajustes-tipos-listado",
      nota: "Captura: Listado de géneros musicales o tipos de entrenamiento.",
      rutaPermiso: "/user_tipo",
    },
    {
      numero: 5,
      titulo: "Dar de alta o dar de baja un género o tipo",
      descripcion:
        'Para dar de alta un género o tipo nuevo, presioná "Agregar", ingresá el nombre y confirmá. Para desactivarlo, usá la acción correspondiente del listado y confirmá en el modal.',
      imagen: "ajustes-tipos-alta-y-baja",
      nota: "Captura: Modal de alta de género/tipo y modal de confirmación de baja.",
      rutaPermiso: "/user_tipo",
    },
    {
      numero: 6,
      titulo: "Gestionar Salas",
      descripcion:
        'Ve a "Ajustes" → "Salas" para registrar los espacios disponibles. Al preparar horarios, primero elegí una sala como contexto; no se afirma que todas las escuelas deban completar este catálogo para iniciar la app.',
      imagen: "ajustes-salas-listado",
      nota: "Captura: Listado de salas disponibles.",
      rutaPermiso: "/user_sala",
    },
    {
      numero: 7,
      titulo: "Gestionar Categorías de Cajas",
      descripcion: (
        <Fragment>
          <p>
            Ve a <strong>"Ajustes"</strong> → <strong>"Categoría Cajas"</strong> si tu plan tiene habilitado ese módulo (desde Intermedio).
            Estas categorías clasifican movimientos manuales de ingreso o egreso <strong>más allá de las inscripciones</strong>.
          </p>
          <p>
            Si vas a registrar un movimiento manual, elegí una categoría disponible. Esto no es un requisito para inscribir ni para cobrar una inscripción.
          </p>
          <div className="guia-desc-columnas">
            <div className="guia-desc-columna">
              <p className="guia-desc-columna-titulo">
                ➕ Ingresos extraordinarios
              </p>
              <p>Ejemplos de nombres que la escuela puede configurar para clasificar ingresos manuales (no son opciones predefinidas):</p>
              <ul>
                <li><strong>"Venta de camisetas"</strong> — si vendés indumentaria de la escuela.</li>
                <li><strong>"Evento especial"</strong> — si hacés un show o competencia y cobrás entrada.</li>
                <li><strong>"Multas"</strong> — si cobrás penalizaciones por inasistencia o retraso.</li>
                <li><strong>"Donación"</strong> — si alguien te hace un aporte voluntario.</li>
              </ul>
            </div>
            <div className="guia-desc-columna">
              <p className="guia-desc-columna-titulo">
                ➖ Egresos extraordinarios
              </p>
              <p>Ejemplos de nombres que la escuela puede configurar para clasificar egresos manuales (no son opciones predefinidas):</p>
              <ul>
                <li><strong>"Pago de limpieza"</strong> — si contratas a alguien para limpiar.</li>
                <li><strong>"Mantenimiento"</strong> — reparaciones de equipos o instalaciones.</li>
                <li><strong>"Pago de luz"</strong> — servicios públicos del local.</li>
                <li><strong>"Compra de materiales"</strong> — sábanas, toallas, productos de limpieza.</li>
              </ul>
            </div>
          </div>
          <p>
            Al registrar un movimiento manual de ingreso o egreso, elegí una categoría disponible para clasificarlo. Esto no automatiza cobros ni penalizaciones.
          </p>
          <p className="guia-desc-nota">
            💡 Las categorías son opcionales para la puesta en marcha y no son un requisito para abrir Caja o inscribir alumnos.
          </p>
        </Fragment>
      ),
      imagen: "ajustes-categorias-caja-listado",
      nota: "Captura: Listado de categorías de caja con tipo ingreso/egreso.",
      rutaPermiso: "/user_categoria_caja",
    },
    {
      numero: 8,
      titulo: "Dar de alta o dar de baja una categoría de caja",
      descripcion:
        'Para dar de alta una categoría, presioná "Agregar", ingresá el nombre, elegí si es ingreso o egreso y confirmá. Para desactivarla, usá la acción correspondiente del listado.',
      imagen: "ajustes-categorias-caja-alta-y-baja",
      nota: "Captura: Modal de alta de categoría con selector de tipo y modal de confirmación de baja.",
      rutaPermiso: "/user_categoria_caja",
    },
    {
      numero: 9,
      titulo: "Gestionar Tipos de Cuentas",
      descripcion: (
        <Fragment>
          <p>
            Ve a <strong>"Ajustes"</strong> → <strong>"Tipos Cuentas"</strong> si tu plan tiene habilitado ese módulo (desde Intermedio).
            En Intermedio, necesitás al menos una cuenta de pago activa para abrir Caja; el método de pago se elige en el formulario de inscripción.
          </p>
          <p className="guia-desc-nota">
            💡 Antes de abrir Caja, verificá si ya hay una cuenta de pago activa en el listado.
          </p>
        </Fragment>
      ),
      imagen: "ajustes-tipos-cuenta-listado",
      nota: "Captura: Listado de tipos de cuenta/métodos de pago.",
      rutaPermiso: "/user_tipo_cuenta",
    },
    {
      numero: 10,
      titulo: "Dar de alta o dar de baja un tipo de cuenta",
      descripcion:
        'Para dar de alta un método de pago, presioná "Agregar", completá el nombre y los campos disponibles, y confirmá. Para desactivarlo, usá la acción correspondiente del listado.',
      imagen: "ajustes-tipos-cuenta-alta-y-baja",
      nota: "Captura: Modal de alta de tipo de cuenta y modal de confirmación de baja.",
      rutaPermiso: "/user_tipo_cuenta",
    },
  ];

  return (
    <GuiaSeccion
      titulo="Ajustes"
      subtitulo="Información de Ajustes disponible según el plan y el rubro."
      carpetaImagenes="ajustes"
      pasos={pasos}
    />
  );
};
