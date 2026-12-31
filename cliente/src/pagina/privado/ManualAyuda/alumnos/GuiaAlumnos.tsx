import { GuiaSeccion } from "../GuiaSeccion";

/**
 * Guía paso a paso: Alumnos y Profesores.
 *
 * Explica cómo dar de alta, modificar y gestionar alumnos y profesores.
 */
export const GuiaAlumnosPage = () => {
  const pasos = [
    {
      numero: 1,
      titulo: "Acceder al listado de alumnos",
      descripcion:
        'Desde el menú lateral, ve a "Mi Escuela" → "Alumnos Inscriptos". Verás el listado completo de todos los alumnos registrados con búsqueda y filtros por estado.',
      imagen: "1",
      nota: "💡 Consejo: Usá la barra de búsqueda para encontrar alumnos por nombre, apellido o DNI. Los filtros de estado te permiten ver solo los alumnos activos o desactivados.",
      rutaPermiso: "/user_alumno",
    },
    {
      numero: 2,
      titulo: "Dar de alta un nuevo alumno",
      descripcion:
        'Al presionar "Agregar", primero elegí si vas a vincular una cuenta existente o iniciar un alta nueva. El formulario incluye correo, apellido, DNI, nombre, celular y la opción "Es menor"; al marcarla aparecen los datos de tutoría.',
      imagen: "2",
      nota: "💡 Si la persona ya tiene cuenta, usá la búsqueda y vinculación en lugar de crear una cuenta nueva.",
      rutaPermiso: "/user_alumno",
    },
    {
      numero: 3,
      titulo: "Modificar datos de un alumno",
      descripcion:
        "En el listado, abrí la acción de edición del alumno para ver el formulario con los campos que se pueden modificar.",
      imagen: "3",
      nota: "💡 Los controles muestran los campos editables del registro seleccionado.",
      rutaPermiso: "/user_alumno",
    },
    {
      numero: 4,
      titulo: "Activar o desactivar un alumno",
      descripcion:
        "En el listado, usá la acción de estado para activar o desactivar al alumno y confirmá el cambio.",
      imagen: "4",
      nota: "💡 Revisá el estado actual en el listado antes de volver a activar o desactivar el registro.",
      rutaPermiso: "/user_alumno",
    },
    {
      numero: 5,
      titulo: "Gestionar profesores",
      descripcion:
        'Ve a "Mi Escuela" → "Profesores" para administrar profesores. Antes de crear un horario, cargá el profesor que vas a seleccionar.',
      imagen: "5",
      nota: "💡 Consejo: Los profesores se gestionan igual que los alumnos, pero además se asignan a los horarios de clase. Asegurate de dar de alta a un profesor antes de crear un horario que lo requiera.",
      rutaPermiso: "/user_profesores",
    },
  ];

  return (
    <GuiaSeccion
      titulo="Alumnos y Profesores"
      subtitulo="Aprende a dar de alta, modificar y gestionar alumnos y profesores."
      carpetaImagenes="alumnos"
      pasos={pasos}
    />
  );
};
