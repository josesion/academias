import { z } from "zod";


export const MetricasAlumnoSchema = z.object({
    id_usuario: z.number({ message: "id Usuario debe ser numérico" })
        .int({ message: "id Usuario debe ser entero" })
        .positive({ message: "id Usuario debe ser positivo" }),
    correo: z.string({ message: "El correo es requerido" })
        .email({ message: "El formato del correo no es válido" }),
    dni_alumno: z.string({ message: "El DNI del alumno debe ser texto" })
        .regex(/^\d{7,9}$/, { message: "El DNI del alumno debe tener entre 7 y 9 dígitos" })
        .optional(),
});

export const DataEscuelaSchema = z.object({
    id_usuario: z.number({ message: "id Usuario debe ser numérico" })
        .int({ message: "id Usuario debe ser entero" })
        .positive({ message: "id Usuario debe ser positivo" }),
    id_escuela: z.number({ message: "id Escuela debe ser numerico" })
        .min(1, { message: "El id debe ser mayor o igual a 1" }), 
    correo: z.string({ message: "El correo es requerido" })
        .email({ message: "El formato del correo no es válido" }),
    dni_alumno: z.string({ message: "El DNI del alumno debe ser texto" })
        .regex(/^\d{7,9}$/, { message: "El DNI del alumno debe tener entre 7 y 9 dígitos" })
        .optional(),
        
});

export const IdEscuelaSchema = z.object({
    id_escuela: z.number({ message: "id Escuela debe ser numerico" })
        .min(1, { message: "El id debe ser mayor o igual a 1" }), 
            
});


export const AsistenciasInscripcionSchema = z.object({
    // --- Inscripción cuyo historial de asistencias se consulta ---
    id_inscripcion: z.number({ message: "id Inscripción debe ser numérico" })
        .min(1, { message: "El id debe ser mayor o igual a 1" }),
    page: z.coerce.number({ message: "page debe ser numérico" })
        .int({ message: "page debe ser un número entero." })
        .min(1, { message: "page debe ser mayor o igual a 1." })
        .default(1),
    limit: z.coerce.number({ message: "limit debe ser numérico" })
        .int({ message: "limit debe ser un número entero." })
        .min(1, { message: "limit debe ser al menos 1." })
        .max(50, { message: "limit no puede exceder 50." })
        .default(50),
});

export const MisAlumnosSchema = z.object({
    id_usuario: z.number({ message: "id Usuario debe ser numérico" })
        .int({ message: "id Usuario debe ser entero" })
        .positive({ message: "id Usuario debe ser positivo" }),
});


export type MetricasAlumnosInputs = z.infer<typeof MetricasAlumnoSchema>;
export type DataEscuelaInputs = z.infer<typeof DataEscuelaSchema>;
export type IdEscuelaInputs = z.infer<typeof IdEscuelaSchema>;
export type AsistenciasInscripcionInputs = z.input<typeof AsistenciasInscripcionSchema>;
export type MisAlumnosInputs = z.infer<typeof MisAlumnosSchema>;