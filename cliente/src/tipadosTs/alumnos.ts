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

/** Datos para consultar una cuenta previa al alta de un alumno. */
export interface ConsultaCuentaExistenteRequest {
    email: string;
    tipoAlta: "adulto" | "menor";
}

/** Resultado mínimo que permite distinguir un alta nueva de una cuenta existente. */
export type ConsultaCuentaExistenteResultado =
    | { tipo: "nuevo" }
    | {
        tipo: "alumno_existente";
        nombre: string;
        apellidoInicial: string;
        pinUltimosDigitos: string | null;
        yaVinculado: boolean;
        academia?: {
            nombre: string | null;
            direccion: string | null;
            telefono: string | null;
        };
    }
    | {
        tipo: "tutor_existente";
        nombre: string;
        apellidoInicial: string;
        menores: Array<{ id: string; nombre: string; yaVinculado: boolean }>;
    };

/** Datos para vincular una cuenta existente sin recrear su registro de alumno. */
export interface VincularCuentaExistenteRequest {
    email: string;
    tipoAlta: "adulto" | "menor";
    id_alumno?: string;
}

/** Resultado de un vínculo nuevo o ya existente. */
export interface VincularCuentaExistenteResultado {
    id: string;
    nombre: string;
}


