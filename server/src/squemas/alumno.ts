import { z } from "zod";
import { TutorAltaMenorSchema } from "./tutores";

const emailAlumnoOpcionalSchema = z.preprocess(
    (valor) => valor === "" ? undefined : valor,
    z.string({ message: "El correo debe ser una cadena de texto" })
        .email({ message: "El formato del correo no es válido" })
        .max(255, { message: "El correo es muy largo" })
        .nullable()
        .optional()
);

const celularAlumnoOpcionalSchema = z.preprocess(
    (valor) => valor === "" || valor === null ? undefined : valor,
    z.union([z.string(), z.array(z.string())])
        .transform((valor) => Array.isArray(valor) ? valor.join("") : valor)
        .transform((valor) => valor.replace(/[^0-9]/g, ""))
        .pipe(
            z.string()
                .nonempty({ message: "Celular no debe estar vacío" })
                .min(10, { message: "El celular debe tener al menos 10 dígitos" })
                .max(15, { message: "El celular no puede tener más de 15 dígitos" })
                .regex(/^\d+$/, { message: "El celular debe contener solo números" })
        )
        .optional()
);

export const ConsultarCuentaExistenteSchema = z.object({
    email: z.string({ message: "El correo debe ser una cadena de texto" })
        .trim()
        .email({ message: "El formato del correo no es válido" })
        .max(255, { message: "El correo es muy largo" })
        .transform((email) => email.toLowerCase()),
    tipoAlta: z.enum(["adulto", "menor"]),
    id_escuela: z.number({ message: "id Escuela debe ser numérico" })
        .int({ message: "El id Escuela debe ser un número entero" })
        .positive({ message: "El id Escuela debe ser positivo" })
});

export type ConsultaCuentaExistenteInputs = z.infer<typeof ConsultarCuentaExistenteSchema>;

export const VincularCuentaExistenteSchema = z.object({
    email: z.string({ message: "El correo debe ser una cadena de texto" })
        .trim()
        .email({ message: "El formato del correo no es válido" })
        .max(255, { message: "El correo es muy largo" })
        .transform((email) => email.toLowerCase()),
    tipoAlta: z.enum(["adulto", "menor"]),
    id_alumno: z.string()
        .regex(/^\d{7,9}$/, { message: "El alumno seleccionado no es válido" })
        .optional(),
    id_escuela: z.number({ message: "id Escuela debe ser numérico" })
        .int({ message: "El id Escuela debe ser un número entero" })
        .positive({ message: "El id Escuela debe ser positivo" }),
    id_usuario: z.number({ message: "id Usuario debe ser numérico" })
        .int({ message: "El id Usuario debe ser un número entero" })
        .positive({ message: "El id Usuario debe ser positivo" })
}).superRefine((data, contexto) => {
    if (data.tipoAlta === "menor" && !data.id_alumno) {
        contexto.addIssue({ code: "custom", path: ["id_alumno"], message: "Seleccioná el menor que se va a vincular" });
    }
    if (data.tipoAlta === "adulto" && data.id_alumno) {
        contexto.addIssue({ code: "custom", path: ["id_alumno"], message: "No se debe enviar un alumno para el vínculo adulto" });
    }
});

export type VincularCuentaExistenteInputs = z.infer<typeof VincularCuentaExistenteSchema>;

export const CrearAlumnoSchema = z.object({
dni :       z.string({message : "El dni debe ser una cadena de texto"})
                .optional(),

nombre :    z.string({message: "EL nombre debe ser una cadena de texto"})
                .nonempty({message : "Nombre no debe estar vacio"})
                .min(4,{message: "El nombre debe tener min. 4 letras"})
                .max(60 ,{message: "El nombre es muy largo"}) ,

apellido :   z.string({message: "EL Apellido debe ser una cadena de texto"})
                .nonempty({message : "Apellido no debe estar vacio"})
                .min(4,{message: "El Apellido debe tener min. 4 letras"})
                .max(60 ,{message: "El Apellido es muy largo"}) ,

email: emailAlumnoOpcionalSchema,

celular: celularAlumnoOpcionalSchema,

es_menor: z.boolean().default(false),

tutor: TutorAltaMenorSchema.optional(),

id_escuela :    z.number({message : "id Escuela debe ser numerico"}) 
                        .min(0 , {message : "El id debe ser mayor de 0"})
                        .positive({ message: 'El limite debe ser un número positivo.' }),
                   
id_usuario :    z.number({message : "id Usuario debe ser numerico"}) 
                        .min(0 , {message : "El id debe ser mayor de 0"})
                        .positive({ message: 'El limite debe ser un número positivo.' })                        
                
}).superRefine((data, contexto) => {
    if (data.es_menor) {
        if (!data.tutor) {
            contexto.addIssue({ code: "custom", path: ["tutor"], message: "El menor debe tener un tutor" });
        }
        if (data.dni && !/^\d{7,9}$/.test(data.dni)) {
            contexto.addIssue({ code: "custom", path: ["dni"], message: "El DNI del menor debe tener entre 7 y 9 dígitos" });
        }
        return;
    }

    if (!data.email) {
        contexto.addIssue({ code: "custom", path: ["email"], message: "El correo del alumno es obligatorio" });
    }
    if (!data.celular) {
        contexto.addIssue({ code: "custom", path: ["celular"], message: "El celular del alumno es obligatorio" });
    }
});

export const ModificarAlumnoSchema = z.object({
    ...CrearAlumnoSchema.shape,
    dni: z.string({ message: "El DNI es obligatorio para modificar al alumno" })
        .regex(/^\d{7,9}$/, { message: "El DNI debe tener entre 7 y 9 dígitos" }),
    es_menor: z.boolean().optional(),
    tutor: TutorAltaMenorSchema.optional(),
});

export const CrearAlumnoEscuelaSchema = z.object({
        dni :    z.string({message : "El dni debe ser una cadena de texto"})
                .optional(),
        email:   z.string({message: "El correo debe ser una cadena de texto"})
                .optional(),

        id_escuela :    z.number({message : "id Escuela debe ser numerico"}) 
                        .min(0 , {message : "El id debe ser mayor de 0"})
                        .positive({ message: 'El limite debe ser un número positivo.' }),

});        

export const EliminarAlumnoEscuelaSchema = z.object({
        dni :    z.string({message : "El dni debe ser una cadena de texto"})
                .optional(),
        email:   z.string({message: "El correo debe ser una cadena de texto"})
                .optional(),

        id_escuela:  z.number({message:"id escuela debe ser de tipo numerico"})
                .int({ message: 'El id escuela debe ser un número entero.' })
                .min(0, { message: 'El id escuela debe ser un número  mayor a 0.' }),      
                        
        estado:z.enum([ "activos", "inactivos"]), 
                
                
       id_usuario :    z.number({message : "id Usuario debe ser numerico"}) 
                        .min(0 , {message : "El id debe ser mayor de 0"})
                        .positive({ message: 'El limite debe ser un número positivo.' })                 

});


export const listaAlumnosSchema = z.object({
dni :       z.string({message : "El dni debe ser una cadena de texto"})
                .optional(),
email:      z.string({message: "El correo debe ser una cadena de texto"})
                .optional(),

nombre: z.string({ message: "El nombre debe ser una cadena de texto" }).max(60).optional(),

busqueda: z.string({ message: "La búsqueda debe ser texto" }).max(100).optional(),

apellido :   z.string({message: "EL Apellido debe ser una cadena de texto"})
                .max(60 ,{message: "El Apellido es muy largo"}).optional(),

escuela : z.number({message:"id escuela debe ser de tipo numerico"})
                .int({ message: 'id escuela debe ser un número entero.' })
                .min(0, { message: 'id escuela debe ser un número  mayor a 0.' }),                

        estado: z.string()
                .min(5, { message: 'El estado debe tener al menos 5 caracteres.' })
                .max(20, { message: 'El estado no puede exceder los 20 caracteres.' }),

        limit : z.number({message:"Limit debe ser de tipo numerico"})
                .int({ message: 'El limite debe ser un número entero.' })
                .positive({ message: 'El limite debe ser un número positivo.' }),

        offset :z.number({message:"Limit debe ser de tipo numerico"})
                .int({ message: 'El offset debe ser un número entero.' })
                .min(0, { message: 'El offset debe ser un número  mayor a 0.' }),
                
        pagina : z.number({message:"Pagina debe ser de tipo numerico"})
                .int({ message: 'La pagina debe ser un número entero.' })
                .min(1, { message: 'La pagina debe ser un número  mayor a 0.' }),
                
       id_usuario :    z.number({message : "id Usuario debe ser numerico"}) 
                        .min(0 , {message : "El id debe ser mayor de 0"})
                        .positive({ message: 'El limite debe ser un número positivo.' })   

});


export const listaAlumnoSinPaginacionSchema = z.object({
dni :       z.string({message : "El dni debe ser una cadena de texto"})
                .optional(),
email:      z.string({message: "El correo debe ser una cadena de texto"})
                .optional(),

nombre: z.string({ message: "El nombre debe ser una cadena de texto" }).max(60).optional(),

busqueda: z.string({ message: "La búsqueda debe ser texto" }).max(100).optional(),

escuela : z.number({message:"Limit debe ser de tipo numerico"})
                .int({ message: 'El offset debe ser un número entero.' })
                .min(0, { message: 'El offset debe ser un número  mayor a 0.' }),                

estado: z.string()
                .min(5, { message: 'El estado debe tener al menos 5 caracteres.' })
                .max(20, { message: 'El estado no puede exceder los 20 caracteres.' }),

       id_usuario :    z.number({message : "id Usuario debe ser numerico"}) 
                        .min(0 , {message : "El id debe ser mayor de 0"})
                        .positive({ message: 'El limite debe ser un número positivo.' })   

});

export const CrearAlumnoTreansaccionSchema = z.object({
// --- Datos propios del Alumno ---
    dni: z.string({ message: "El dni debe ser una cadena de texto" })
        .optional(),

    // --- Datos personales (compartidos) ---
    nombre: z.string({ message: "EL nombre debe ser una cadena de texto" })
        .nonempty({ message: "Nombre no debe estar vacio" })
        .min(2, { message: "El nombre debe tener min. 2 letras" })
        .max(100, { message: "El nombre es muy largo" }),

    apellido: z.string({ message: "EL Apellido debe ser una cadena de texto" })
        .nonempty({ message: "Apellido no debe estar vacio" })
        .min(2, { message: "El Apellido debe tener min. 2 letras" })
        .max(100, { message: "El Apellido es muy largo" }),

    email: emailAlumnoOpcionalSchema,

    celular: celularAlumnoOpcionalSchema,

    es_menor: z.boolean().default(false),

    tutor: TutorAltaMenorSchema.optional(),

    id_escuela: z.number({ message: "id Escuela debe ser numerico" })
        .min(1, { message: "El id debe ser mayor o igual a 1" }),



    usuario: z.string()
        .min(4, { message: 'El nombre de usuario debe tener al menos 4 caracteres.' })
        .max(50, { message: 'El nombre de usuario no puede exceder los 50 caracteres.' })
        .optional(),



    rol: z.string()
        .default('alumno')
        .optional(),

    estado: z.string()
        .default('activos')
        .optional(),
          
}).superRefine((data, contexto) => {
    if (data.es_menor) {
        if (!data.tutor) {
            contexto.addIssue({ code: "custom", path: ["tutor"], message: "El menor debe tener un tutor" });
        }
        if (data.dni && !/^\d{7,9}$/.test(data.dni)) {
            contexto.addIssue({ code: "custom", path: ["dni"], message: "El DNI del menor debe tener entre 7 y 9 dígitos" });
        }
        return;
    }

    if (!data.email) {
        contexto.addIssue({ code: "custom", path: ["email"], message: "El correo del alumno es obligatorio" });
    }
    if (!data.celular) {
        contexto.addIssue({ code: "custom", path: ["celular"], message: "El celular del alumno es obligatorio" });
    }
});



export type AlumnosInputs = z.infer<typeof CrearAlumnoSchema>;
export type ModificarAlumnoInputs = z.infer<typeof ModificarAlumnoSchema>;
export type AlumnosTransaccionInputs = z.infer<typeof CrearAlumnoTreansaccionSchema>;
export type AlumnoEscuelaInputs = z.infer<typeof CrearAlumnoEscuelaSchema>;
export type EliminarAlumnoInputs = z.infer<typeof EliminarAlumnoEscuelaSchema>; 
export type ListaAlumnoInputs = z.infer<typeof listaAlumnosSchema>; 
export type ListaAlumnoSinPaginacionInputs = z.infer<typeof listaAlumnoSinPaginacionSchema>; 
