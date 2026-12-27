interface Paginacion {
    pagina?: number;
    limite?: number; 
}

export interface inscripcionData{
    id_plan                     : number ,
    
    dni_alumno?                 : number,
    email_alumno?               : string | null,
    fecha_inicio                : string,
    fecha_fin                   : string,
    monto                       : number | null,
    clases_asignadas_inscritas  : number,
    meses_asignados_inscritos   :number
}; 

export interface ResultInscripcion {
    id_plan : number,
    dni_alumno : number,
    id : number
};

export  interface DataPlan {
    id: number;
    descripcion : string;
    monto: number;
    clases: number;
    meses: number;
};

 export interface DataAlumno {
    Dni : string | undefined,
    Nombre : string , 
    Apellido : string,
    email : string | null,
    es_menor?: boolean | number,
    tutor_nombre?: string | null,
    tutor_apellido?: string | null,
};

/**
 * Filtro para buscar alumnos en el formulario de inscripción.
 * Busca por un término que puede corresponder al DNI, nombre, apellido o correo.
 */
export interface FiltroAlumno extends Paginacion {
    dni?: string;
    email?: string;
    busqueda?: string;
    nombre?: string;
    apellido?: string;
    estado: string;
};

export interface FiltroPlan extends Paginacion {
    descripcion: string;
    estado: string;
};

export interface FiltroBusqueda {
    dni_alumno : string,
    email_alumno?: string,
    nombre_alumno : string,
    fecha_desde : string,
    fecha_hasta : string,
    estado : "activos" | "vencidos"| "todos",
    pagina : number | 1 ,
    limit : number | 10
};


export interface InscripcionListadoResult {
  estado :string,  
  id_inscripcion: number;
  dni_alumno: number;
  email_alumno: string | null;
  nombre_completo: string;
  es_menor: boolean | number;
  tutor_nombre: string | null;
  tutor_apellido: string | null;
  tipo_alumno?: string;
  nombre_plan: string;
  clases_usadas: number;
  clases_totales: number;
  fecha_inicio: string; // Formato YYYY-MM-DD
  vigencia: string;     // Formato YYYY-MM-DD
  monto_pagado: string; // Viene como string de la DB
  metodo_pago: 'efectivo' | 'transferencia' | 'debito' | 'credito' | string;
};


export interface AnulacionInscripcion {
    id_cuenta: number;
    id_inscripcion: number;
    estadoInsc: 'activos' | 'vencidos' | 'anulados'; // Esto se llama Literal Type, para que no entre cualquier fruta
    monto: number;
    metodo_pago: 'efectivo' | 'transferencia' | 'debito' | 'credito' | string;
    descripcion: string;
}

/**
 * Filtro para el listado de inscripciones del dashboard.
 * "por_vencer" → ordenadas por vigencia ASC (las más cercanas arriba).
 * "ultimas" → ordenadas por fecha_inicio DESC (las más nuevas arriba).
 * "todos" → fecha de inicio descendente, hasta 20 resultados.
 */
export type FiltroInscripcionDashboard = "por_vencer" | "ultimas" | "todos";

/**
 * Inscripción tal como la devuelve el endpoint del dashboard
 * (GET /api/inscripciones_dashboard). Extende el listado estándar
 * con el campo calculado de días hasta vencimiento. `fecha_inicio` usa el
 * formato YYYY-MM-DD y se utiliza para ordenar las inscripciones recientes.
 */
export interface InscripcionDashboard {
    id_inscripcion: number;
    dni_alumno: number;
    nombre_completo: string;
    nombre_plan: string;
    fecha_inicio: string;     // YYYY-MM-DD
    vigencia: string;         // YYYY-MM-DD
    monto_pagado: string;
    estado: string;
    dias_hasta_vencimiento: number;
}