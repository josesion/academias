
export enum AlumnoServioCode {
    // Éxito y Estados Esperados
    ALUMNO_ALREADY_EXISTS = "ALUMNO_EXISTE",          
    ALUMNO_ESCHOOL_ALREADY_EXISTS = "ALUMNOESCUELA_EXISTE", 
    ALUMNO_FOUND = "ALUMNO_ENCONTRADO",                
    ALUMNO_CREATED = "ALUMNO_CREAR",
    ALUMNO_DELETE = "ALUMNO_ELIMINAR",
                
    // Fallos (Errores específicos, además de los errores de cliente/BD)
    ALUMNO_NOT_FOUND = "ALUMNO_NO_EXISTE",         
    CREATION_FAILED = "CREATION_FALLO",            
    // Operación de Usuario/Asignación
    USER_ALUMNO_UPDATE = "ALUMNO_MODIFICAR"    

}


export interface AlumnoBase {
    dni: number;
    apellido: string;
    nombre: string;
}


export interface RetornoRegistroAlumno  {
        celular  : string | null,
        dni: string | undefined;
        apellido: string;
        nombre: string;
        email : string | null,
        es_menor?: boolean,
        email_tutor?: string,
        dni_tutor?: string,
        cuenta_tutor_nueva?: boolean,
        contrasenaTemporal?: string,
        pin_asistencia?: string
}

export interface DataAlumnosListado {
    dni_alumno: number,
    nombre: string,
    apellido: string,
    email : string | null,
    numero_celular: number | null,
    es_menor: boolean,
    tutor_dni?: number | null,
    tutor_nombre?: string | null,
    tutor_apellido?: string | null,
    tutor_email?: string | null,
    tutor_celular?: number | string | null,
    relacion_con_alumno?: string | null,
    total_registros: number
}

export interface DataAlumnosListadoSinPag {
    Dni: number,
    Nombre: string,
    Apellido: string,
    Celular: number | null,
    Email : string | null,
    es_menor: boolean,
    tutor_dni?: number | null,
    tutor_nombre?: string | null,
    tutor_apellido?: string | null,
    tutor_email?: string | null,
    tutor_celular?: number | string | null,
    relacion_con_alumno?: string | null,
}

export interface RetornoModAlumno extends RetornoRegistroAlumno {
   
}
// de mas
export interface RetornodAlumno extends AlumnoBase{
    celular  : string,
}

export interface RetornoIncripcionAlumnoEscuela {
    dni : string | undefined,
    id_escuela : number
}

export interface RetornoEliminaciom {
    dni : string | undefined;
}

export interface RetornoVerAlumnoExistente {
    dni_alumno : number;
}

export interface ConsultaAlumnoCuentaData {
    dni_alumno: number | string;
    nombre: string;
    apellido_inicial: string;
    pin_ultimos_digitos: string | null;
    ya_vinculado: boolean | number;
}

export interface AcademiaResumenVinculo {
    nombre: string | null;
    direccion: string | null;
    telefono: string | null;
}

export type ConsultaCuentaExistenteResultado =
    | { tipo: "nuevo" }
    | {
        tipo: "alumno_existente";
        nombre: string;
        apellidoInicial: string;
        pinUltimosDigitos: string | null;
        yaVinculado: boolean;
        academia?: AcademiaResumenVinculo;
    }
    | {
        tipo: "tutor_existente";
        nombre: string;
        apellidoInicial: string;
        menores: Array<{ id: string; nombre: string; yaVinculado: boolean }>;
    };

export interface RetornoVincularAlumnoExistente {
    id: string;
    nombre: string;
}