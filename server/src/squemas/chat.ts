import { z } from "zod";

const dniSchema = z.coerce.number().int().positive();

export const CrearChatSalaSchema = z.object({
    nombre: z.string().trim().min(1).max(100),
    descripcion: z.string().trim().max(500).nullable().optional(),
    id_categoria: z.coerce.number().int().positive().nullable().optional(),
    orden: z.coerce.number().int().default(0),
    solo_lectura: z.boolean().default(false)
});

export const ModificarChatSalaSchema = z.object({
    nombre: z.string().trim().min(1).max(100),
    descripcion: z.string().trim().max(500).nullable().optional(),
    id_categoria: z.coerce.number().int().positive().nullable().optional(),
    orden: z.coerce.number().int().optional(),
    solo_lectura: z.boolean().optional()
});

export const IdChatSalaSchema = z.coerce.number().int().positive();

export const HistorialChatSchema = z.object({
    dniAlumnoContexto: dniSchema.optional(),
    limite: z.coerce.number().int().min(1).max(100).default(50),
    antes: z.coerce.number().int().positive().optional()
});

export const CrearCategoriaChatSchema = z.object({
    nombre: z.string().trim().min(1).max(100),
    orden: z.coerce.number().int().default(0)
});

export const ModificarCategoriaChatSchema = CrearCategoriaChatSchema;

export const IdCategoriaChatSchema = z.coerce.number().int().positive();

export const CrearMensajeComunidadSchema = z.object({
    contenido: z.string().trim().min(1).max(2000),
    id_mensaje_padre: z.coerce.number().int().positive().optional()
});

export const HiloChatSchema = HistorialChatSchema.extend({
    id_mensaje_padre: z.coerce.number().int().positive()
});

export const ChatFijadoSchema = z.object({
    es_fijado: z.boolean()
});

export const ChatReaccionSchema = z.object({
    emoji: z.string().trim().min(1).max(32)
});

export const CrearChatSilencioSchema = z.object({
    dni_alumno: dniSchema
});

export const ChatSocketUnirseSchema = z.object({
    salaId: z.coerce.number().int().positive(),
    dniAlumnoContexto: dniSchema.optional()
});

export const ChatSocketMensajeSchema = z.object({
    salaId: z.coerce.number().int().positive(),
    contenido: z.string().trim().min(1).max(2000),
    dniAlumnoContexto: dniSchema.optional()
});

export const ChatSocketPrivadoAbrirSchema = z.object({
    salaId: z.coerce.number().int().positive(),
    participanteId: z.string().uuid()
});

export const ChatSocketPrivadoMensajeSchema = z.object({
    salaId: z.coerce.number().int().positive(),
    idChatPrivado: z.coerce.number().int().positive(),
    contenido: z.string().trim().min(1).max(2000)
});

export const ChatSocketPrivadoEstadoSchema = z.object({
    salaId: z.coerce.number().int().positive(),
    idChatPrivado: z.coerce.number().int().positive()
});

export const ChatSocketPrivadoLeerSchema = ChatSocketPrivadoEstadoSchema.extend({
    hastaMensajeId: z.coerce.number().int().positive()
});

export const ChatSocketGrupalLeerSchema = z.object({
    salaId: z.coerce.number().int().positive(),
    hastaMensajeId: z.coerce.number().int().nonnegative()
});

export type CrearChatSalaInput = z.infer<typeof CrearChatSalaSchema>;
export type ModificarChatSalaInput = z.infer<typeof ModificarChatSalaSchema>;
export type HistorialChatInput = z.infer<typeof HistorialChatSchema>;