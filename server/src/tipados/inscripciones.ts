
export interface InscripcionListado {
  estado : string,
  id_inscripcion: number;
  dni_alumno: number;
  email_alumno: string | null;
  nombre_completo: string;
  es_menor: boolean | number;
  tutor_nombre: string | null;
  tutor_apellido: string | null;
  nombre_plan: string;
  clases_usadas: number;
  clases_totales: number;
  fecha_inicio: string; // Formato YYYY-MM-DD
  vigencia: string;     // Formato YYYY-MM-DD
  monto_pagado: string; // Viene como string de la DB
  metodo_pago: 'efectivo' | 'transferencia' | 'debito' | 'credito' | string;
}