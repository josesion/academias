import { GuiaSeccion } from "../GuiaSeccion";

/**
 * Guía paso a paso: Inscripciones.
 *
 * Explica cómo inscribir un alumno, consultar el listado y anular inscripciones.
 */
export const GuiaInscripcionesPage = () => {
  const pasos = [
    {
      numero: 1,
      titulo: "Acceder al listado de inscripciones",
      descripcion:
        'Desde el menú lateral, ve a "Diario" → "Inscripciones" para abrir el listado de la escuela y sus filtros.',
      imagen: "1",
      nota: "💡 Consejo: El listado muestra primero las inscripciones más recientes. Usá los filtros laterales para encontrar inscripciones específicas rápidamente.",
      rutaPermiso: "/list_inscrip",
    },
    {
      numero: 2,
      titulo: "Iniciar una inscripción",
      descripcion:
        'Podés empezar desde el botón "Inscribir" del panel principal o, si estás en "Diario" → "Inscripciones", abrir el panel lateral de filtros y elegir "Inscribir". En ambos casos se abre el formulario; el alumno y el plan tienen que estar cargados para poder seleccionarlos.',
      imagen: "2",
      nota: "⚠️ En Intermedio, si Caja está cerrada al confirmar, el formulario ofrece abrirla. Al volver al formulario, revisá los datos y confirmá la inscripción otra vez.",
      rutaPermiso: "/list_inscrip",
    },
    {
      numero: 3,
      titulo: "Seleccionar el alumno",
      descripcion:
        "En el formulario, buscá y seleccioná un alumno existente. Si todavía no está cargado, primero agregalo desde 'Mi Escuela' → 'Alumnos Inscriptos'.",
      imagen: "3",
      nota: "💡 Consejo: Podés buscar al alumno escribiendo su nombre o DNI en el campo de búsqueda del select. Solo aparecen los alumnos activos en el listado.",
      rutaPermiso: "/list_inscrip",
    },
    {
      numero: 4,
      titulo: "Elegir el plan de pago",
      descripcion:
        "Seleccioná el plan que corresponda. Los planes disponibles son los que creaste en 'Mi Escuela' → 'Planes Pago'.",
      imagen: "4",
      nota: "Captura: Select de planes de pago con opciones visibles.",
      rutaPermiso: "/list_inscrip",
    },
    {
      numero: 5,
      titulo: "Seleccionar el método de pago",
      descripcion:
        "Solo para Intermedio: elegí un método de pago entre las cuentas que configuraste en 'Ajustes' → 'Tipos de Cuentas'.",
      imagen: "5",
      nota: "Captura: Select de métodos de pago con opciones (solo plan Intermedio).",
      rutaPermiso: "/list_inscrip",
      planExacto: "intermedio",
    },
    {
      numero: 6,
      titulo: "Confirmar la inscripción",
      descripcion:
        "Opcionalmente agregá notas y confirmá la inscripción. En Intermedio, si Caja ya está abierta, el formulario continúa con el método de pago elegido.",
      imagen: "6",
      nota: "✅ Si abriste Caja desde el formulario, volvé a revisar los datos y enviá la inscripción de forma explícita. El flujo de inscripción no requiere que exista un horario.",
      rutaPermiso: "/list_inscrip",
    },
    {
      numero: 7,
      titulo: "Anular una inscripción",
      descripcion:
        "En el listado de inscripciones, haz clic en una inscripción para ver su detalle. Si está activa, verás la opción 'Anular'. Para completar la anulación, debés seleccionar el método de pago que recibirá el reembolso y confirmar.",
      imagen: "7",
      nota: "⚠️ Importante: Si el alumno ya tomó al menos una clase, no podrás anular la inscripción — el sistema bloqueará la opción. Además, al anular debés elegir un método de pago con saldo suficiente: si el saldo disponible en ese método de pago es menor al monto del plan con el que se inscribió el alumno, no podrás anular. Por ejemplo, si el plan cuesta $5.000 y el método de pago tiene solo $2.000 de saldo, la anulación será rechazada. Necesitás tener saldo cubriendo el monto completo del plan.",
      rutaPermiso: "/list_inscrip",
    },
    {
      numero: 8,
      titulo: "Usar los filtros del listado",
      descripcion:
        "En el listado, usa el panel lateral (se abre con una lengüeta) para buscar por texto, filtrar por estado y por rango de fechas. Esto te ayuda a encontrar inscripciones específicas rápidamente.",
      imagen: "8",
      nota: "💡 Consejo: Usá el filtro de estado para ver rápidamente solo las inscripciones activas, anuladas o vencidas. Combinarlo con el filtro de fechas te permite ver inscripciones de un período específico.",
      rutaPermiso: "/list_inscrip",
    },
  ];

  return (
    <GuiaSeccion
      titulo="Inscripciones"
      subtitulo="Aprende a inscribir alumnos y gestionar sus planes."
      carpetaImagenes="inscripciones"
      pasos={pasos}
    />
  );
};
