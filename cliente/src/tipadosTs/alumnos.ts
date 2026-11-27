/** Datos básicos que devuelve el backend de un alumno. */
export interface UserData {
    dni?: number | string,
    nombre: string,
    apellido: string,
    email: string | null,
    es_menor?: boolean,
    email_tutor?: string,
    dni_tutor?: string,
    cuenta_tutor_nueva?: boolean,
    pin_asistencia?: string,
    contrasenaTemporal?: string
}

/** Datos del tutor principal enviados al registrar un alumno menor. */
export interface TutorRegistro {
    dni_tutor?: string,
    nombre: string,
    apellido: string,
    email: string,
    celular?: string,
    relacion_con_alumno: string
}

/** Parámetros para el alta y edición de alumnos adultos o menores. */
export interface RegistroResquest {
    dni?: number | string,
    nombre: string,
    apellido: string,
    celular?: string | null,
    email?: string | null,
    es_menor?: boolean | string,
    tutor_dni?: string,
    tutor_nombre?: string,
    tutor_apellido?: string,
    "tutor.email"?: string,
    tutor_celular?: string,
    relacion_con_alumno?: string,
    pin_asistencia?: string
}

/** Filtros para el listado de alumnos y búsqueda unificada de inscripción. */
export interface DataAlumnosListado {
    dni?: string | number,
    email?: string,
    nombre?: string,
    apellido?: string,
    busqueda?: string,
    estado: string,
    escuela?: number,
    limit?: number,
    pagina?: number
}

export interface Paginacion {
    pagina: number,
    limite: number,
}

/** Respuesta del backend con los datos de un alumno del listado. */
export interface AlumnosResponse {
    Apellido: string,
    Dni?: string | number,
    Nombre: string,
    Celular: string | number | null,
    Email?: string | null,
    email?: string | null,
    es_menor?: boolean | number,
    tipo_alumno?: string,
    tutor_nombre?: string | null,
    tutor_apellido?: string | null,
    tutor_email?: string | null,
    pin_asistencia?: string
}

/** Datos para dar de baja o restaurar un alumno por su DNI. */
export interface bajaAlumno {
    email?: string,
    dni: string,
    estado: string
}


