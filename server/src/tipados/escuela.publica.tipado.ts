/**
 * Fila de la tabla `escuelas` que expone el listado público
 * (`GET /api/escuelas_publicas`, spec 054).
 *
 * La respuesta pública no incluye `dni_propietario`, claves `public_id`,
 * `correo`, `fecha_registro` ni `baja`.
 *
 * `urlImagen` llega ya normalizada por la SQL (`NULLIF(urlImagen, '')`), así
 * que un string vacío en la BD se traduce a `null` y el cliente tiene una
 * única condición que evaluar.
 */
export interface EscuelaPublicaRow {
    id_escuela: number;
    razon_social: string | null;
    direccion: string | null;
    celular: string | null;
    urlImagen: string | null;
    urlPortada: string | null;
    rubro: string | null;
    descripcion: string | null;
}

/** Fila interna de la consulta pública, con la clave R2 que no se expone al cliente. */
export interface EscuelaPublicaDBRow extends Omit<EscuelaPublicaRow, "urlPortada"> {
    public_id: string | null;
    public_id_portada: string | null;
}
