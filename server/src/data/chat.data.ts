import { tryCatchDatos } from "../utils/tryCatchBD";
import { buscarExistenteEntidad } from "../hooks/buscarExistenteEntidad";
import { iudEntidad } from "../hooks/iudEntidad";
import { listarEntidadSinPaginacion } from "../hooks/funcionListarSinPag";
import type { TipadoData } from "../tipados/tipado.data";
import { ClientError } from "../utils/error";
import { iud, select, withDbConnection } from "../utils/baseDatos";

export interface ChatSalaRow {
    id_chat_sala: number;
    id_escuela: number;
    nombre: string;
    descripcion: string | null;
    estado: "activos" | "inactivos";
    id_categoria: number | null;
    orden: number;
    solo_lectura: number;
    categoria_nombre?: string | null;
    fecha_creacion: string | Date;
}

export interface ChatMensajeRow {
    id_chat_mensaje: number;
    id_usuario: number;
    contenido: string;
    fecha_creacion: string;
    id_mensaje_padre: number | null;
    es_fijado: number;
    fecha_borrado: string | Date | null;
    respuestas: number;
    emisor_nombre: string;
    emisor_apellido: string;
    emisor_rol: string;
    emisor_razon_social: string | null;
    representado_nombre: string | null;
    representado_apellido: string | null;
}

export interface ChatCategoriaRow {
    id: number;
    id_escuela: number;
    nombre: string;
    orden: number;
    activo: number;
}

export interface ChatReaccionRow {
    id_mensaje: number;
    emoji: string;
    cantidad: number | string;
    activa: number | string;
}

export interface ChatSilencioRow {
    dni_alumno: number;
    nombre: string;
    apellido: string;
    fecha_creacion: string | Date;
}

export interface ChatConversacionPrivadaRow {
    id_chat_privado: number;
    id_chat_sala: number;
    nombre_sala: string;
    id_usuario_a: number;
    dni_alumno_contexto_a: number;
    id_usuario_b: number;
    dni_alumno_contexto_b: number;
}

export interface ChatActorPrivadoRow {
    id_usuario: number;
    rol: string;
    id_escuela: number;
}

export interface ChatMensajePrivadoRow {
    id_chat_mensaje_privado: number;
    id_chat_privado: number;
    id_usuario: number;
    dni_alumno_contexto: number;
    contenido: string;
    fecha_creacion: string;
    emisor_nombre: string;
    emisor_apellido: string;
    emisor_rol: string;
    emisor_razon_social: string | null;
    representado_nombre: string | null;
    representado_apellido: string | null;
}

export interface ChatEstadoBloqueoPrivado {
    bloqueadoPorMi: boolean;
    bloqueadoPorOtro: boolean;
}

export interface ChatConteoNoLeidoRow {
    id_chat_sala: number;
    nombre_sala: string;
    dni_alumno_contexto: number;
    id_usuario_emisor: number;
    dni_alumno_contexto_emisor: number;
    mensajes_no_leidos: number | string;
}

export interface ChatLecturaGrupalReceptorRow {
    id_chat_sala: number;
    nombre_sala: string;
    id_usuario: number | null;
    rol: string | null;
    id_escuela: number | null;
    dni_alumno_contexto: number | null;
}

export interface ChatReceptorLote {
    indice: number;
    id_usuario: number;
    rol: string;
    id_escuela: number;
    dni_alumno_contexto?: number;
}

export interface ChatIdentidadReceptorRow {
    indice: number;
    rol: string;
    nombre: string;
    apellido: string;
    representado_nombre: string | null;
    representado_apellido: string | null;
}

const mensajeSelect = `SELECT m.id_chat_mensaje, m.id_usuario,
                              CASE WHEN m.fecha_borrado IS NULL THEN m.contenido ELSE '' END AS contenido,
                              DATE_FORMAT(m.fecha_creacion, '%Y-%m-%d %H:%i:%s') AS fecha_creacion,
                              m.id_mensaje_padre, m.es_fijado, m.fecha_borrado,
                              (SELECT COUNT(*) FROM chat_mensajes respuesta
                               WHERE respuesta.id_mensaje_padre = m.id_chat_mensaje) AS respuestas,
                              COALESCE(CASE WHEN m.dni_alumno_contexto IS NOT NULL THEN t.nombre END, u.nombre) AS emisor_nombre,
                              COALESCE(CASE WHEN m.dni_alumno_contexto IS NOT NULL THEN t.apellido END, u.apellido) AS emisor_apellido,
                              u.rol AS emisor_rol, e.razon_social AS emisor_razon_social,
                              a.nombre AS representado_nombre, a.apellido AS representado_apellido
                       FROM chat_mensajes m
                       INNER JOIN usuarios u ON u.id_usuario = m.id_usuario
                       LEFT JOIN escuelas e ON e.id_escuela = u.id_escuela
                       LEFT JOIN tutores t ON t.id_usuario = m.id_usuario
                       LEFT JOIN alumnos a ON a.dni_alumno = m.dni_alumno_contexto`;

const validarLimiteHistorial = (limite: number): number => {
    if (!Number.isSafeInteger(limite) || limite < 1 || limite > 101) {
        throw new RangeError("El límite del historial debe ser un entero entre 1 y 101.");
    }
    return limite;
};

interface AlumnoRow {
    dni_alumno: number;
}

const listarSalasGestion = async (id_escuela: number): Promise<TipadoData<ChatSalaRow[]>> => {
    return listarEntidadSinPaginacion<ChatSalaRow>({
        slqListado: `SELECT cs.id_chat_sala, cs.id_escuela, cs.nombre, cs.descripcion, cs.estado,
                            cs.id_categoria, cs.orden, cs.solo_lectura, cc.nombre AS categoria_nombre,
                            cs.fecha_creacion
         FROM chat_salas cs
         LEFT JOIN categorias_chats cc ON cc.id = cs.id_categoria
         WHERE cs.id_escuela = ?
         ORDER BY cs.orden, cs.id_chat_sala;`,
        valores: [id_escuela],
        entidad: "CHAT_SALA",
        estado: "de la academia"
    });
};

const listarSalasAlumno = async (dni_alumno: number): Promise<TipadoData<ChatSalaRow[]>> => {
    return listarEntidadSinPaginacion<ChatSalaRow>({
        slqListado: `SELECT DISTINCT cs.id_chat_sala, cs.id_escuela, cs.nombre, cs.descripcion,
                        cs.estado, cs.id_categoria, cs.orden, cs.solo_lectura,
                        cc.nombre AS categoria_nombre, cs.fecha_creacion
         FROM chat_salas cs
         LEFT JOIN categorias_chats cc ON cc.id = cs.id_categoria AND cc.activo = 1
         INNER JOIN alumnos_en_escuela aee
            ON aee.id_escuela = cs.id_escuela AND aee.dni_alumno = ?
         INNER JOIN alumnos a ON a.dni_alumno = aee.dni_alumno
         INNER JOIN inscripciones i
            ON i.id_escuela = cs.id_escuela AND i.dni_alumno = aee.dni_alumno
         WHERE cs.estado = 'activos'
           AND a.estado = 'activos'
           AND aee.estado = 'activos'
           AND i.estado = 'activos'
           AND (i.fecha_fin IS NULL OR i.fecha_fin >= CURDATE())
         ORDER BY cs.orden, cs.id_chat_sala;`,
        valores: [dni_alumno],
        entidad: "CHAT_SALA",
        estado: "disponibles"
    });
};

const existeSalaGestion = async (id_chat_sala: number, id_escuela: number): Promise<boolean> => {
    const resultado = await buscarExistenteEntidad<{ id_chat_sala: number }>({
        slqEntidad: `SELECT id_chat_sala
                     FROM chat_salas
                     WHERE id_chat_sala = ? AND id_escuela = ?
                     LIMIT 1;`,
        valores: [id_chat_sala, id_escuela],
        entidad: "CHAT_SALA"
    });
    return resultado.code === "CHAT_SALA_EXISTE";
};

const crearSala = async (
    datos: {
        id_escuela: number;
        id_usuario: number;
        nombre: string;
        descripcion: string | null;
        id_categoria?: number | null;
        orden?: number;
        solo_lectura?: boolean;
    }
): Promise<number> => {
    const resultado = await iudEntidad({
        slqEntidad: `INSERT INTO chat_salas
                        (id_escuela, creada_por, nombre, descripcion, id_categoria, orden, solo_lectura)
                     VALUES (?, ?, ?, ?, ?, ?, ?);`,
        valores: [
            datos.id_escuela,
            datos.id_usuario,
            datos.nombre,
            datos.descripcion,
            datos.id_categoria ?? null,
            datos.orden ?? 0,
            datos.solo_lectura ? 1 : 0
        ],
        entidad: "CHAT_SALA",
        metodo: "CREAR",
        datosRetorno: { id_chat_sala: 0 }
    });
    if (resultado.error || !resultado.data?.id) throw new Error("No se pudo crear la sala de chat.");
    return resultado.data.id;
};

const modificarSala = async (
    datos: {
        id_chat_sala: number;
        id_escuela: number;
        nombre: string;
        descripcion: string | null;
        id_categoria?: number | null;
        orden?: number;
        solo_lectura?: boolean;
    }
): Promise<void> => {
    const campos: string[] = ["nombre = ?", "descripcion = ?"];
    const valores: unknown[] = [datos.nombre, datos.descripcion];
    if (datos.id_categoria !== undefined) {
        campos.push("id_categoria = ?");
        valores.push(datos.id_categoria);
    }
    if (datos.orden !== undefined) {
        campos.push("orden = ?");
        valores.push(datos.orden);
    }
    if (datos.solo_lectura !== undefined) {
        campos.push("solo_lectura = ?");
        valores.push(datos.solo_lectura ? 1 : 0);
    }
    valores.push(datos.id_chat_sala, datos.id_escuela);
    try {
        await iudEntidad({
            slqEntidad: `UPDATE chat_salas SET ${campos.join(", ")}
                         WHERE id_chat_sala = ? AND id_escuela = ?;`,
            valores,
            entidad: "CHAT_SALA",
            metodo: "MODIFICAR",
            datosRetorno: { id_chat_sala: datos.id_chat_sala }
        });
    } catch (error) {
        if (!(error instanceof ClientError) || error.code !== "MODIFICAR_NOT_FOUND") throw error;
        if (await existeSalaGestion(datos.id_chat_sala, datos.id_escuela)) return;
        throw error;
    }
};

const cerrarSala = async (id_chat_sala: number, id_escuela: number): Promise<void> => {
    await iudEntidad({
        slqEntidad: `UPDATE chat_salas SET estado = 'inactivos'
                     WHERE id_chat_sala = ? AND id_escuela = ?;`,
        valores: [id_chat_sala, id_escuela],
        entidad: "CHAT_SALA",
        metodo: "MODIFICAR",
        datosRetorno: { id_chat_sala }
    });
};

/**
 * Elimina atómicamente una sala y sus mensajes, respuestas y reacciones.
 * @async
 * @function eliminarSala
 * @param {number} id_chat_sala Identificador de la sala.
 * @param {number} id_escuela Identificador de la academia propietaria.
 * @returns {Promise<void>} Se resuelve al confirmar la transacción.
 * @example await eliminarSala(12, 4);
 */
const eliminarSala = async (id_chat_sala: number, id_escuela: number): Promise<void> => {
    await withDbConnection(async (connection) => {
        await connection.beginTransaction();
        try {
            const [salas] = await connection.execute(
                `SELECT id_chat_sala FROM chat_salas
                 WHERE id_chat_sala = ? AND id_escuela = ?
                 FOR UPDATE;`,
                [id_chat_sala, id_escuela]
            );
            if (!Array.isArray(salas) || salas.length === 0) {
                throw new ClientError("La sala no existe en esta academia.", 404, "SALA_NO_EXISTE");
            }
            await connection.execute(
                `DELETE mr FROM mensajes_reacciones mr
                 INNER JOIN chat_mensajes m ON m.id_chat_mensaje = mr.id_mensaje
                 WHERE m.id_chat_sala = ?;`,
                [id_chat_sala]
            );
            await connection.execute(
                `UPDATE chat_mensajes SET id_mensaje_padre = NULL
                 WHERE id_chat_sala = ?;`,
                [id_chat_sala]
            );
            await connection.execute(
                `DELETE FROM chat_mensajes WHERE id_chat_sala = ?;`,
                [id_chat_sala]
            );
            await connection.execute(
                `DELETE FROM chat_salas
                 WHERE id_chat_sala = ? AND id_escuela = ?;`,
                [id_chat_sala, id_escuela]
            );
            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        }
    });
};

const obtenerAlumnoAdulto = async (id_usuario: number): Promise<AlumnoRow | undefined> => {
    const resultado = await buscarExistenteEntidad<AlumnoRow>({
        slqEntidad: `SELECT a.dni_alumno
                     FROM alumnos a
                     INNER JOIN usuarios u ON u.correo = a.email
                     WHERE u.id_usuario = ?
                       AND u.rol = 'alumno'
                       AND a.es_menor = 0
                       AND a.estado = 'activos'
                     LIMIT 1;`,
        valores: [id_usuario],
        entidad: "ALUMNO"
    });
    return resultado.code === "ALUMNO_EXISTE" ? resultado.data : undefined;
};

const verificarMenorTutor = async (id_usuario: number, dni_alumno: number): Promise<AlumnoRow | undefined> => {
    const resultado = await buscarExistenteEntidad<AlumnoRow>({
        slqEntidad: `SELECT a.dni_alumno
                     FROM alumnos a
                     INNER JOIN tutor_alumno ta ON ta.dni_alumno = a.dni_alumno
                     INNER JOIN tutores t ON t.id_tutor = ta.id_tutor
                     INNER JOIN usuarios u ON u.id_usuario = t.id_usuario
                     WHERE u.id_usuario = ?
                       AND u.rol = 'alumno'
                       AND a.dni_alumno = ?
                       AND a.es_menor = 1
                       AND a.estado = 'activos'
                       AND t.estado = 'activos'
                       AND COALESCE(ta.estado, 'activos') = 'activos'
                     LIMIT 1;`,
        valores: [id_usuario, dni_alumno],
        entidad: "ALUMNO"
    });
    return resultado.code === "ALUMNO_EXISTE" ? resultado.data : undefined;
};

const alumnoPuedeAccederSala = async (id_chat_sala: number, dni_alumno: number): Promise<boolean> => {
    const resultado = await listarEntidadSinPaginacion<{ id_chat_sala: number }>({
        slqListado: `SELECT cs.id_chat_sala
         FROM chat_salas cs
         INNER JOIN alumnos_en_escuela aee
            ON aee.id_escuela = cs.id_escuela AND aee.dni_alumno = ?
         INNER JOIN alumnos a ON a.dni_alumno = aee.dni_alumno
         INNER JOIN inscripciones i
            ON i.id_escuela = cs.id_escuela AND i.dni_alumno = aee.dni_alumno
         WHERE cs.id_chat_sala = ?
           AND cs.estado = 'activos'
           AND a.estado = 'activos'
           AND aee.estado = 'activos'
           AND i.estado = 'activos'
           AND (i.fecha_fin IS NULL OR i.fecha_fin >= CURDATE())
         LIMIT 1;`,
        valores: [dni_alumno, id_chat_sala],
        entidad: "CHAT_ACCESO",
        estado: "autorizado"
    });
    return !resultado.error;
};

const titularPuedeAccederSala = async (id_chat_sala: number, id_escuela: number): Promise<boolean> => {
    const resultado = await listarEntidadSinPaginacion<{ id_chat_sala: number }>({
        slqListado: `SELECT cs.id_chat_sala
                     FROM chat_salas cs
                     WHERE cs.id_chat_sala = ?
                       AND cs.id_escuela = ?
                       AND cs.estado = 'activos'
                     LIMIT 1;`,
        valores: [id_chat_sala, id_escuela],
        entidad: "CHAT_ACCESO",
        estado: "autorizado"
    });
    return !resultado.error;
};

const validarReceptoresSala = async (id_chat_sala: number, receptores: ChatReceptorLote[]): Promise<number[]> => {
    const autorizados = new Set<number>();
    const titulares = receptores.filter((receptor) => receptor.rol === "usuario" && receptor.dni_alumno_contexto === undefined);
    const escuelas = [...new Set(titulares.map((receptor) => receptor.id_escuela).filter((id) => Number.isInteger(id) && id > 0))];

    if (escuelas.length > 0) {
        const resultado = await listarEntidadSinPaginacion<{ id_escuela: number }>({
            slqListado: `SELECT DISTINCT cs.id_escuela
                         FROM chat_salas cs
                         WHERE cs.id_chat_sala = ?
                           AND cs.estado = 'activos'
                           AND cs.id_escuela IN (${escuelas.map(() => "?").join(", ")});`,
            valores: [id_chat_sala, ...escuelas],
            entidad: "CHAT_ACCESO",
            estado: "autorizado"
        });
        const escuelasAutorizadas = new Set((resultado.data ?? []).map((fila) => Number(fila.id_escuela)));
        titulares.forEach((receptor) => {
            if (escuelasAutorizadas.has(receptor.id_escuela)) autorizados.add(receptor.indice);
        });
    }

    const alumnosAdultos = receptores.filter((receptor) => receptor.rol === "alumno" && receptor.dni_alumno_contexto === undefined);
    const usuariosAdultos = [...new Set(alumnosAdultos.map((receptor) => receptor.id_usuario).filter((id) => Number.isInteger(id) && id > 0))];
    if (usuariosAdultos.length > 0) {
        const resultado = await listarEntidadSinPaginacion<{ id_usuario: number }>({
            slqListado: `SELECT DISTINCT u.id_usuario
                         FROM chat_salas cs
                         INNER JOIN alumnos_en_escuela aee ON aee.id_escuela = cs.id_escuela
                         INNER JOIN alumnos a ON a.dni_alumno = aee.dni_alumno
                         INNER JOIN inscripciones i ON i.id_escuela = cs.id_escuela AND i.dni_alumno = a.dni_alumno
                         INNER JOIN usuarios u ON u.correo = a.email
                         WHERE cs.id_chat_sala = ?
                           AND cs.estado = 'activos'
                           AND u.id_usuario IN (${usuariosAdultos.map(() => "?").join(", ")})
                           AND u.rol = 'alumno'
                           AND a.es_menor = 0
                           AND a.estado = 'activos'
                           AND aee.estado = 'activos'
                           AND i.estado = 'activos'
                           AND (i.fecha_fin IS NULL OR i.fecha_fin >= CURDATE());`,
            valores: [id_chat_sala, ...usuariosAdultos],
            entidad: "CHAT_ACCESO",
            estado: "autorizado"
        });
        const usuariosAutorizados = new Set((resultado.data ?? []).map((fila) => Number(fila.id_usuario)));
        alumnosAdultos.forEach((receptor) => {
            if (usuariosAutorizados.has(receptor.id_usuario)) autorizados.add(receptor.indice);
        });
    }

    const tutores = receptores.filter((receptor) => receptor.rol === "alumno"
        && receptor.dni_alumno_contexto !== undefined
        && Number.isInteger(receptor.dni_alumno_contexto)
        && receptor.dni_alumno_contexto > 0
        && Number.isInteger(receptor.id_usuario)
        && receptor.id_usuario > 0);
    if (tutores.length > 0) {
        const paresTutorAlumno = [...new Map(tutores.map((receptor) => [
            `${receptor.id_usuario}:${receptor.dni_alumno_contexto}`,
            receptor
        ])).values()];
        const resultado = await listarEntidadSinPaginacion<{ id_usuario: number; dni_alumno: number }>({
            slqListado: `SELECT DISTINCT u.id_usuario, a.dni_alumno
                         FROM chat_salas cs
                         INNER JOIN alumnos_en_escuela aee ON aee.id_escuela = cs.id_escuela
                         INNER JOIN alumnos a ON a.dni_alumno = aee.dni_alumno
                         INNER JOIN inscripciones i ON i.id_escuela = cs.id_escuela AND i.dni_alumno = a.dni_alumno
                         INNER JOIN tutor_alumno ta ON ta.dni_alumno = a.dni_alumno
                         INNER JOIN tutores t ON t.id_tutor = ta.id_tutor
                         INNER JOIN usuarios u ON u.id_usuario = t.id_usuario
                         WHERE cs.id_chat_sala = ?
                           AND cs.estado = 'activos'
                           AND a.dni_alumno IN (${[...new Set(paresTutorAlumno.map((receptor) => receptor.dni_alumno_contexto))].map(() => "?").join(", ")})
                           AND u.rol = 'alumno'
                           AND a.es_menor = 1
                           AND a.estado = 'activos'
                           AND aee.estado = 'activos'
                           AND i.estado = 'activos'
                           AND (i.fecha_fin IS NULL OR i.fecha_fin >= CURDATE())
                           AND t.estado = 'activos'
                           AND COALESCE(ta.estado, 'activos') = 'activos'
                           AND (${paresTutorAlumno.map(() => "(u.id_usuario = ? AND a.dni_alumno = ?)").join(" OR ")});`,
            valores: [
                id_chat_sala,
                ...[...new Set(paresTutorAlumno.map((receptor) => receptor.dni_alumno_contexto))],
                ...paresTutorAlumno.flatMap((receptor) => [receptor.id_usuario, receptor.dni_alumno_contexto])
            ],
            entidad: "CHAT_ACCESO",
            estado: "autorizado"
        });
        const paresAutorizados = new Set((resultado.data ?? []).map((fila) => `${Number(fila.id_usuario)}:${Number(fila.dni_alumno)}`));
        tutores.forEach((receptor) => {
            if (paresAutorizados.has(`${receptor.id_usuario}:${receptor.dni_alumno_contexto}`)) autorizados.add(receptor.indice);
        });
    }

    return [...autorizados];
};

const listarIdentidadReceptoresSala = async (receptores: ChatReceptorLote[]): Promise<ChatIdentidadReceptorRow[]> => {
    const clavesReceptores = new Set<string>();
    const receptoresUnicos = receptores.filter((receptor) => {
        const clave = `${receptor.id_usuario}:${receptor.dni_alumno_contexto ?? ""}`;
        if (clavesReceptores.has(clave)) return false;
        clavesReceptores.add(clave);
        return true;
    });
    if (receptoresUnicos.length === 0) return [];

    const filasReceptores = receptoresUnicos.map(() =>
        "SELECT ? AS indice, ? AS id_usuario, ? AS rol, ? AS dni_alumno_contexto"
    ).join(" UNION ALL ");
    const resultado = await listarEntidadSinPaginacion<ChatIdentidadReceptorRow>({
        slqListado: `SELECT receptores.indice, receptores.rol,
                            COALESCE(CASE WHEN receptores.dni_alumno_contexto IS NOT NULL THEN t.nombre END, u.nombre) AS nombre,
                            COALESCE(CASE WHEN receptores.dni_alumno_contexto IS NOT NULL THEN t.apellido END, u.apellido) AS apellido,
                            a.nombre AS representado_nombre, a.apellido AS representado_apellido
                     FROM (${filasReceptores}) receptores
                     INNER JOIN usuarios u ON u.id_usuario = receptores.id_usuario
                     LEFT JOIN tutores t ON t.id_usuario = u.id_usuario AND t.estado = 'activos'
                     LEFT JOIN alumnos a ON a.dni_alumno = receptores.dni_alumno_contexto
                     ORDER BY receptores.indice;`,
        valores: receptoresUnicos.flatMap((receptor) => [
            receptor.indice,
            receptor.id_usuario,
            receptor.rol,
            receptor.dni_alumno_contexto ?? null
        ]),
        entidad: "CHAT_PRESENCIA",
        estado: "autorizada"
    });
    return resultado.data ?? [];
};

const listarMensajesAutorizados = async (
    id_chat_sala: number,
    dni_alumno: number,
    limite: number,
    antes?: number
): Promise<ChatMensajeRow[]> => {
    const limiteSeguro = validarLimiteHistorial(limite);
    const cursorSql = antes === undefined ? "" : "AND m.id_chat_mensaje < ?";
    const valores: unknown[] = [id_chat_sala, dni_alumno];
    if (antes !== undefined) valores.push(antes);

    const resultado = await listarEntidadSinPaginacion<ChatMensajeRow>({
        slqListado: `${mensajeSelect}
         WHERE m.id_chat_sala = ?
           AND m.id_mensaje_padre IS NULL
           AND EXISTS (
               SELECT 1
               FROM chat_salas cs
               INNER JOIN alumnos_en_escuela aee
                  ON aee.id_escuela = cs.id_escuela AND aee.dni_alumno = ?
               INNER JOIN alumnos al ON al.dni_alumno = aee.dni_alumno
               INNER JOIN inscripciones i
                  ON i.id_escuela = cs.id_escuela AND i.dni_alumno = aee.dni_alumno
               WHERE cs.id_chat_sala = m.id_chat_sala
                 AND cs.estado = 'activos'
                 AND al.estado = 'activos'
                 AND aee.estado = 'activos'
                 AND i.estado = 'activos'
                 AND (i.fecha_fin IS NULL OR i.fecha_fin >= CURDATE())
           )
           ${cursorSql}
         ORDER BY m.id_chat_mensaje DESC
         LIMIT ${limiteSeguro};`,
        valores,
        entidad: "CHAT_MENSAJE",
        estado: "disponibles"
    });
    return resultado.data ?? [];
};

const listarMensajesGestionAutorizados = async (
    id_chat_sala: number,
    id_escuela: number,
    limite: number,
    antes?: number
): Promise<ChatMensajeRow[]> => {
    const limiteSeguro = validarLimiteHistorial(limite);
    const cursorSql = antes === undefined ? "" : "AND m.id_chat_mensaje < ?";
    const valores: unknown[] = [id_chat_sala, id_escuela];
    if (antes !== undefined) valores.push(antes);

    const resultado = await listarEntidadSinPaginacion<ChatMensajeRow>({
        slqListado: `${mensajeSelect}
         WHERE m.id_chat_sala = ?
           AND m.id_mensaje_padre IS NULL
           AND EXISTS (
               SELECT 1
               FROM chat_salas cs
               WHERE cs.id_chat_sala = m.id_chat_sala
                 AND cs.id_escuela = ?
                 AND cs.estado = 'activos'
           )
           ${cursorSql}
         ORDER BY m.id_chat_mensaje DESC
         LIMIT ${limiteSeguro};`,
        valores,
        entidad: "CHAT_MENSAJE",
        estado: "disponibles"
    });
    return resultado.data ?? [];
};

const crearMensaje = async (datos: {
    id_chat_sala: number;
    id_usuario: number;
    dni_alumno_contexto: number | null;
    contenido: string;
    id_mensaje_padre?: number | null;
}): Promise<ChatMensajeRow> => {
    const creado = await iudEntidad({
        slqEntidad: `INSERT INTO chat_mensajes
                        (id_chat_sala, id_usuario, dni_alumno_contexto, contenido, id_mensaje_padre)
                     VALUES (?, ?, ?, ?, ?);`,
        valores: [
            datos.id_chat_sala,
            datos.id_usuario,
            datos.dni_alumno_contexto,
            datos.contenido,
            datos.id_mensaje_padre ?? null
        ],
        entidad: "CHAT_MENSAJE",
        metodo: "CREAR",
        datosRetorno: { id_chat_sala: datos.id_chat_sala }
    });
    if (creado.error || !creado.data?.id) throw new Error("No se pudo persistir el mensaje.");
    const filas = await listarEntidadSinPaginacion<ChatMensajeRow>({
        slqListado: `${mensajeSelect}
                     WHERE m.id_chat_mensaje = ?
                     LIMIT 1;`,
        valores: [creado.data.id],
        entidad: "CHAT_MENSAJE",
        estado: "creado"
    });
    if (filas.error || !filas.data?.[0]) throw new Error("El mensaje persistido no pudo recuperarse.");
    return filas.data[0];
};

const obtenerOCrearConversacionPrivada = async (datos: {
    id_chat_sala: number;
    participante_a: { id_usuario: number; dni_alumno_contexto: number };
    participante_b: { id_usuario: number; dni_alumno_contexto: number };
}): Promise<number> => {
    const buscar = async (): Promise<ChatConversacionPrivadaRow | undefined> => {
        const resultado = await listarEntidadSinPaginacion<ChatConversacionPrivadaRow>({
            slqListado: `SELECT cp.id_chat_privado, cp.id_chat_sala, cp.id_usuario_a, cp.dni_alumno_contexto_a,
                                cp.id_usuario_b, cp.dni_alumno_contexto_b
                         FROM chat_conversaciones_privadas cp
                         WHERE cp.id_chat_sala = ?
                           AND cp.id_usuario_a = ? AND cp.dni_alumno_contexto_a = ?
                           AND cp.id_usuario_b = ? AND cp.dni_alumno_contexto_b = ?
                         LIMIT 1;`,
            valores: [
                datos.id_chat_sala,
                datos.participante_a.id_usuario,
                datos.participante_a.dni_alumno_contexto,
                datos.participante_b.id_usuario,
                datos.participante_b.dni_alumno_contexto
            ],
            entidad: "CHAT_PRIVADO",
            estado: "existente"
        });
        return resultado.data?.[0];
    };

    const existente = await buscar();
    if (existente) return Number(existente.id_chat_privado);

    try {
        const creado = await iudEntidad({
            slqEntidad: `INSERT INTO chat_conversaciones_privadas
                            (id_chat_sala, id_usuario_a, dni_alumno_contexto_a, id_usuario_b, dni_alumno_contexto_b)
                         VALUES (?, ?, ?, ?, ?);`,
            valores: [
                datos.id_chat_sala,
                datos.participante_a.id_usuario,
                datos.participante_a.dni_alumno_contexto,
                datos.participante_b.id_usuario,
                datos.participante_b.dni_alumno_contexto
            ],
            entidad: "CHAT_PRIVADO",
            metodo: "CREAR",
            datosRetorno: { id_chat_privado: 0 }
        });
        if (creado.error || !creado.data?.id) throw new Error("No se pudo crear el chat privado.");
        return creado.data.id;
    } catch (error) {
        if ((error as { code?: string })?.code !== "ER_DUP_ENTRY") throw error;
        const carrera = await buscar();
        if (carrera) return Number(carrera.id_chat_privado);
        throw error;
    }
};

const buscarConversacionPrivada = async (id_chat_privado: number): Promise<ChatConversacionPrivadaRow | undefined> => {
    const resultado = await listarEntidadSinPaginacion<ChatConversacionPrivadaRow>({
        slqListado: `SELECT cp.id_chat_privado, cp.id_chat_sala, cs.nombre AS nombre_sala,
                            cp.id_usuario_a, cp.dni_alumno_contexto_a, cp.id_usuario_b, cp.dni_alumno_contexto_b
                     FROM chat_conversaciones_privadas cp
                     INNER JOIN chat_salas cs ON cs.id_chat_sala = cp.id_chat_sala
                     WHERE cp.id_chat_privado = ?
                     LIMIT 1;`,
        valores: [id_chat_privado],
        entidad: "CHAT_PRIVADO",
        estado: "existente"
    });
    return resultado.data?.[0];
};

const mensajePrivadoSelect = `SELECT m.id_chat_mensaje_privado, m.id_chat_privado, m.id_usuario,
                                     m.dni_alumno_contexto, m.contenido,
                                     DATE_FORMAT(m.fecha_creacion, '%Y-%m-%d %H:%i:%s') AS fecha_creacion,
                                     COALESCE(CASE WHEN m.dni_alumno_contexto > 0 THEN t.nombre END, u.nombre) AS emisor_nombre,
                                     COALESCE(CASE WHEN m.dni_alumno_contexto > 0 THEN t.apellido END, u.apellido) AS emisor_apellido,
                                     u.rol AS emisor_rol, e.razon_social AS emisor_razon_social,
                                     a.nombre AS representado_nombre, a.apellido AS representado_apellido
                              FROM chat_mensajes_privados m
                              INNER JOIN usuarios u ON u.id_usuario = m.id_usuario
                              LEFT JOIN escuelas e ON e.id_escuela = u.id_escuela
                              LEFT JOIN tutores t ON t.id_usuario = m.id_usuario AND t.estado = 'activos'
                              LEFT JOIN alumnos a ON a.dni_alumno = NULLIF(m.dni_alumno_contexto, 0)`;

const listarMensajesPrivadosAutorizados = async (
    id_chat_privado: number,
    id_usuario: number,
    dni_alumno_contexto: number
): Promise<ChatMensajePrivadoRow[]> => {
    const resultado = await listarEntidadSinPaginacion<ChatMensajePrivadoRow>({
        slqListado: `${mensajePrivadoSelect}
                     INNER JOIN chat_conversaciones_privadas cp ON cp.id_chat_privado = m.id_chat_privado
                     INNER JOIN chat_salas cs ON cs.id_chat_sala = cp.id_chat_sala
                     WHERE m.id_chat_privado = ?
                       AND cs.estado = 'activos'
                       AND ((cp.id_usuario_a = ? AND cp.dni_alumno_contexto_a = ?)
                         OR (cp.id_usuario_b = ? AND cp.dni_alumno_contexto_b = ?))
                     ORDER BY m.id_chat_mensaje_privado DESC
                     LIMIT 101;`,
        valores: [id_chat_privado, id_usuario, dni_alumno_contexto, id_usuario, dni_alumno_contexto],
        entidad: "CHAT_PRIVADO_MENSAJE",
        estado: "disponibles"
    });
    return resultado.data ?? [];
};

const listarConteosPrivadosNoLeidos = async (id_usuario: number): Promise<ChatConteoNoLeidoRow[]> => {
    return select<ChatConteoNoLeidoRow>(
        `SELECT cp.id_chat_sala, cs.nombre AS nombre_sala,
                cp.dni_alumno_contexto_a AS dni_alumno_contexto,
                m.id_usuario AS id_usuario_emisor,
                m.dni_alumno_contexto AS dni_alumno_contexto_emisor,
                COUNT(m.id_chat_mensaje_privado) AS mensajes_no_leidos
         FROM chat_conversaciones_privadas cp
         INNER JOIN chat_salas cs ON cs.id_chat_sala = cp.id_chat_sala AND cs.estado = 'activos'
         INNER JOIN chat_mensajes_privados m ON m.id_chat_privado = cp.id_chat_privado
         LEFT JOIN chat_lecturas_privadas l
            ON l.id_chat_privado = cp.id_chat_privado
           AND l.id_usuario = cp.id_usuario_a
           AND l.dni_alumno_contexto = cp.dni_alumno_contexto_a
         WHERE cp.id_usuario_a = ?
           AND m.id_chat_mensaje_privado > COALESCE(l.ultimo_mensaje_leido, 0)
           AND (m.id_usuario <> cp.id_usuario_a OR m.dni_alumno_contexto <> cp.dni_alumno_contexto_a)
         GROUP BY cp.id_chat_sala, cs.nombre, cp.dni_alumno_contexto_a,
                  m.id_usuario, m.dni_alumno_contexto
         UNION ALL
         SELECT cp.id_chat_sala, cs.nombre AS nombre_sala,
                cp.dni_alumno_contexto_b AS dni_alumno_contexto,
                m.id_usuario AS id_usuario_emisor,
                m.dni_alumno_contexto AS dni_alumno_contexto_emisor,
                COUNT(m.id_chat_mensaje_privado) AS mensajes_no_leidos
         FROM chat_conversaciones_privadas cp
         INNER JOIN chat_salas cs ON cs.id_chat_sala = cp.id_chat_sala AND cs.estado = 'activos'
         INNER JOIN chat_mensajes_privados m ON m.id_chat_privado = cp.id_chat_privado
         LEFT JOIN chat_lecturas_privadas l
            ON l.id_chat_privado = cp.id_chat_privado
           AND l.id_usuario = cp.id_usuario_b
           AND l.dni_alumno_contexto = cp.dni_alumno_contexto_b
         WHERE cp.id_usuario_b = ?
           AND m.id_chat_mensaje_privado > COALESCE(l.ultimo_mensaje_leido, 0)
           AND (m.id_usuario <> cp.id_usuario_b OR m.dni_alumno_contexto <> cp.dni_alumno_contexto_b)
         GROUP BY cp.id_chat_sala, cs.nombre, cp.dni_alumno_contexto_b,
                  m.id_usuario, m.dni_alumno_contexto
         ORDER BY id_chat_sala, dni_alumno_contexto;`,
        [id_usuario, id_usuario]
    );
};

const listarConteosGrupalesNoLeidos = async (id_usuario: number): Promise<ChatConteoNoLeidoRow[]> => {
    return select<ChatConteoNoLeidoRow>(
        `SELECT l.id_chat_sala, cs.nombre AS nombre_sala,
                l.dni_alumno_contexto,
                m.id_usuario AS id_usuario_emisor,
                COALESCE(m.dni_alumno_contexto, 0) AS dni_alumno_contexto_emisor,
                COUNT(m.id_chat_mensaje) AS mensajes_no_leidos
         FROM chat_lecturas_grupales l
         INNER JOIN chat_salas cs ON cs.id_chat_sala = l.id_chat_sala AND cs.estado = 'activos'
         INNER JOIN chat_mensajes m
            ON m.id_chat_sala = l.id_chat_sala
           AND m.id_chat_mensaje > l.ultimo_mensaje_leido
         WHERE l.id_usuario = ?
           AND (m.id_usuario <> l.id_usuario
                OR COALESCE(m.dni_alumno_contexto, 0) <> l.dni_alumno_contexto)
         GROUP BY l.id_chat_sala, cs.nombre, l.dni_alumno_contexto,
                  m.id_usuario, COALESCE(m.dni_alumno_contexto, 0)
         ORDER BY l.id_chat_sala, l.dni_alumno_contexto;`,
        [id_usuario]
    );
};

const listarReceptoresLecturaGrupal = async (id_chat_sala: number): Promise<ChatLecturaGrupalReceptorRow[]> => {
    return select<ChatLecturaGrupalReceptorRow>(
        `SELECT cs.id_chat_sala, cs.nombre AS nombre_sala,
                l.id_usuario, u.rol, u.id_escuela, l.dni_alumno_contexto
         FROM chat_salas cs
         LEFT JOIN chat_lecturas_grupales l ON l.id_chat_sala = cs.id_chat_sala
         LEFT JOIN usuarios u ON u.id_usuario = l.id_usuario
         WHERE cs.id_chat_sala = ? AND cs.estado = 'activos';`,
        [id_chat_sala]
    );
};

const marcarMensajesPrivadosLeidos = async (
    id_chat_privado: number,
    id_usuario: number,
    dni_alumno_contexto: number,
    hasta_mensaje_id?: number
): Promise<number> => {
    let ultimo_mensaje = Number(hasta_mensaje_id);
    const filas = await select<{ ultimo_mensaje: number | string }>(
        `SELECT COALESCE(MAX(id_chat_mensaje_privado), 0) AS ultimo_mensaje
         FROM chat_mensajes_privados
         WHERE id_chat_privado = ?
           AND (? IS NULL OR id_chat_mensaje_privado <= ?);`,
        [id_chat_privado, hasta_mensaje_id ?? null, hasta_mensaje_id ?? null]
    );
    ultimo_mensaje = Number(filas[0]?.ultimo_mensaje ?? 0);
    if (!Number.isSafeInteger(ultimo_mensaje) || ultimo_mensaje <= 0) return 0;

    await iud(
        `INSERT INTO chat_lecturas_privadas
            (id_chat_privado, id_usuario, dni_alumno_contexto, ultimo_mensaje_leido)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            ultimo_mensaje_leido = GREATEST(ultimo_mensaje_leido, VALUES(ultimo_mensaje_leido)),
            actualizado_en = CURRENT_TIMESTAMP;`,
        [id_chat_privado, id_usuario, dni_alumno_contexto, ultimo_mensaje]
    );
    return ultimo_mensaje;
};

const marcarMensajesGrupalesLeidos = async (
    id_chat_sala: number,
    id_usuario: number,
    dni_alumno_contexto: number,
    hasta_mensaje_id: number
): Promise<number> => {
    const filas = await select<{ ultimo_mensaje: number | string }>(
        `SELECT COALESCE(MAX(id_chat_mensaje), 0) AS ultimo_mensaje
         FROM chat_mensajes
         WHERE id_chat_sala = ? AND id_chat_mensaje <= ?;`,
        [id_chat_sala, hasta_mensaje_id]
    );
    const ultimo_mensaje = Number(filas[0]?.ultimo_mensaje ?? 0);
    if (!Number.isSafeInteger(ultimo_mensaje) || ultimo_mensaje < 0) {
        throw new Error("No se pudo determinar el último mensaje grupal leído.");
    }

    await iud(
        `INSERT INTO chat_lecturas_grupales
            (id_chat_sala, id_usuario, dni_alumno_contexto, ultimo_mensaje_leido)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            ultimo_mensaje_leido = GREATEST(ultimo_mensaje_leido, VALUES(ultimo_mensaje_leido)),
            actualizado_en = CURRENT_TIMESTAMP;`,
        [id_chat_sala, id_usuario, dni_alumno_contexto, ultimo_mensaje]
    );
    const cursorActual = await select<{ ultimo_mensaje_leido: number | string }>(
        `SELECT ultimo_mensaje_leido
         FROM chat_lecturas_grupales
         WHERE id_chat_sala = ? AND id_usuario = ? AND dni_alumno_contexto = ?
         LIMIT 1;`,
        [id_chat_sala, id_usuario, dni_alumno_contexto]
    );
    const ultimoCursor = Number(cursorActual[0]?.ultimo_mensaje_leido ?? ultimo_mensaje);
    return Number.isSafeInteger(ultimoCursor) && ultimoCursor >= 0 ? ultimoCursor : ultimo_mensaje;
};

const crearMensajePrivado = async (datos: {
    id_chat_privado: number;
    id_usuario: number;
    dni_alumno_contexto: number;
    contenido: string;
}): Promise<ChatMensajePrivadoRow> => {
    const creado = await iudEntidad({
        slqEntidad: `INSERT INTO chat_mensajes_privados
                        (id_chat_privado, id_usuario, dni_alumno_contexto, contenido)
                     VALUES (?, ?, ?, ?);`,
        valores: [datos.id_chat_privado, datos.id_usuario, datos.dni_alumno_contexto, datos.contenido],
        entidad: "CHAT_PRIVADO_MENSAJE",
        metodo: "CREAR",
        datosRetorno: { id_chat_privado: datos.id_chat_privado }
    });
    if (creado.error || !creado.data?.id) throw new Error("No se pudo persistir el mensaje privado.");

    const filas = await listarEntidadSinPaginacion<ChatMensajePrivadoRow>({
        slqListado: `${mensajePrivadoSelect}
                     WHERE m.id_chat_mensaje_privado = ?
                     LIMIT 1;`,
        valores: [creado.data.id],
        entidad: "CHAT_PRIVADO_MENSAJE",
        estado: "creado"
    });
    if (filas.error || !filas.data?.[0]) throw new Error("El mensaje privado persistido no pudo recuperarse.");
    return filas.data[0];
};

const obtenerEstadoBloqueoPrivado = async (
    id_chat_sala: number,
    id_usuario: number,
    id_otro_usuario: number
): Promise<ChatEstadoBloqueoPrivado> => {
    const resultado = await listarEntidadSinPaginacion<{
        bloqueadoPorMi: number;
        bloqueadoPorOtro: number;
    }>({
        slqListado: `SELECT
                         EXISTS(SELECT 1 FROM chat_bloqueos_privados
                                WHERE id_chat_sala = ? AND id_usuario_bloqueador = ? AND id_usuario_bloqueado = ?) AS bloqueadoPorMi,
                         EXISTS(SELECT 1 FROM chat_bloqueos_privados
                                WHERE id_chat_sala = ? AND id_usuario_bloqueador = ? AND id_usuario_bloqueado = ?) AS bloqueadoPorOtro;`,
        valores: [id_chat_sala, id_usuario, id_otro_usuario, id_chat_sala, id_otro_usuario, id_usuario],
        entidad: "CHAT_PRIVADO_BLOQUEO",
        estado: "consultado"
    });
    const estado = resultado.data?.[0];
    return {
        bloqueadoPorMi: Number(estado?.bloqueadoPorMi ?? 0) === 1,
        bloqueadoPorOtro: Number(estado?.bloqueadoPorOtro ?? 0) === 1
    };
};

const crearBloqueoPrivado = async (datos: {
    id_chat_sala: number;
    id_usuario_bloqueador: number;
    id_usuario_bloqueado: number;
}): Promise<void> => {
    try {
        await iudEntidad({
            slqEntidad: `INSERT INTO chat_bloqueos_privados
                            (id_chat_sala, id_usuario_bloqueador, id_usuario_bloqueado)
                         VALUES (?, ?, ?);`,
            valores: [datos.id_chat_sala, datos.id_usuario_bloqueador, datos.id_usuario_bloqueado],
            entidad: "CHAT_PRIVADO_BLOQUEO",
            metodo: "CREAR",
            datosRetorno: { id_chat_sala: datos.id_chat_sala }
        });
    } catch (error) {
        if ((error as { code?: string })?.code !== "ER_DUP_ENTRY") throw error;
    }
};

const eliminarBloqueoPrivado = async (datos: {
    id_chat_sala: number;
    id_usuario_bloqueador: number;
    id_usuario_bloqueado: number;
}): Promise<void> => {
    try {
        await iudEntidad({
            slqEntidad: `DELETE FROM chat_bloqueos_privados
                         WHERE id_chat_sala = ? AND id_usuario_bloqueador = ? AND id_usuario_bloqueado = ?;`,
            valores: [datos.id_chat_sala, datos.id_usuario_bloqueador, datos.id_usuario_bloqueado],
            entidad: "CHAT_PRIVADO_BLOQUEO",
            metodo: "ELIMINAR",
            datosRetorno: { id_chat_sala: datos.id_chat_sala }
        });
    } catch (error) {
        if (!(error instanceof ClientError) || error.code !== "ELIMINAR_NOT_FOUND") throw error;
    }
};

const listarCategoriasGestion = async (id_escuela: number): Promise<ChatCategoriaRow[]> =>
    select<ChatCategoriaRow>(
        `SELECT id, id_escuela, nombre, orden, activo
         FROM categorias_chats
         WHERE id_escuela = ?
         ORDER BY orden, id;`,
        [id_escuela]
    );

const listarCategoriasAlumno = async (dni_alumno: number): Promise<ChatCategoriaRow[]> =>
    select<ChatCategoriaRow>(
        `SELECT DISTINCT cc.id, cc.id_escuela, cc.nombre, cc.orden, cc.activo
         FROM categorias_chats cc
         INNER JOIN chat_salas cs ON cs.id_categoria = cc.id AND cs.estado = 'activos'
         INNER JOIN alumnos_en_escuela aee
            ON aee.id_escuela = cs.id_escuela AND aee.dni_alumno = ?
         INNER JOIN alumnos a ON a.dni_alumno = aee.dni_alumno
         INNER JOIN inscripciones i
            ON i.id_escuela = cs.id_escuela AND i.dni_alumno = aee.dni_alumno
         WHERE cc.activo = 1
           AND a.estado = 'activos'
           AND aee.estado = 'activos'
           AND i.estado = 'activos'
           AND (i.fecha_fin IS NULL OR i.fecha_fin >= CURDATE())
         ORDER BY cc.orden, cc.id;`,
        [dni_alumno]
    );

const existeCategoriaGestion = async (id: number, id_escuela: number): Promise<boolean> => {
    const filas = await select<{ id: number }>(
        `SELECT id FROM categorias_chats WHERE id = ? AND id_escuela = ? LIMIT 1;`,
        [id, id_escuela]
    );
    return filas.length > 0;
};

const crearCategoria = async (datos: { id_escuela: number; nombre: string; orden: number }): Promise<number> => {
    const resultado = await iud(
        `INSERT INTO categorias_chats (id_escuela, nombre, orden) VALUES (?, ?, ?);`,
        [datos.id_escuela, datos.nombre, datos.orden]
    );
    return resultado.insertId;
};

const modificarCategoria = async (datos: {
    id: number;
    id_escuela: number;
    nombre: string;
    orden: number;
}): Promise<void> => {
    await iud(
        `UPDATE categorias_chats SET nombre = ?, orden = ? WHERE id = ? AND id_escuela = ?;`,
        [datos.nombre, datos.orden, datos.id, datos.id_escuela]
    );
};

const categoriaTieneSalasActivas = async (id: number, id_escuela: number): Promise<boolean> => {
    const filas = await select<{ id_chat_sala: number }>(
        `SELECT cs.id_chat_sala
         FROM chat_salas cs
         INNER JOIN categorias_chats cc ON cc.id = cs.id_categoria
         WHERE cc.id = ? AND cc.id_escuela = ? AND cs.estado = 'activos'
         LIMIT 1;`,
        [id, id_escuela]
    );
    return filas.length > 0;
};

const desactivarCategoria = async (id: number, id_escuela: number): Promise<void> => {
    await iud(
        `UPDATE categorias_chats SET activo = 0 WHERE id = ? AND id_escuela = ?;`,
        [id, id_escuela]
    );
};

const obtenerSalaComunidad = async (id_chat_sala: number): Promise<ChatSalaRow | undefined> => {
    const filas = await select<ChatSalaRow>(
        `SELECT cs.id_chat_sala, cs.id_escuela, cs.nombre, cs.descripcion, cs.estado,
                cs.id_categoria, cs.orden, cs.solo_lectura, cc.nombre AS categoria_nombre, cs.fecha_creacion
         FROM chat_salas cs
         LEFT JOIN categorias_chats cc ON cc.id = cs.id_categoria
         WHERE cs.id_chat_sala = ?
         LIMIT 1;`,
        [id_chat_sala]
    );
    return filas[0];
};

const obtenerMensajeSala = async (
    id_chat_sala: number,
    id_chat_mensaje: number
): Promise<{ id_chat_mensaje: number; id_chat_sala: number; id_mensaje_padre: number | null; fecha_borrado: string | null } | undefined> => {
    const filas = await select<{
        id_chat_mensaje: number;
        id_chat_sala: number;
        id_mensaje_padre: number | null;
        fecha_borrado: string | null;
    }>(
        `SELECT id_chat_mensaje, id_chat_sala, id_mensaje_padre, fecha_borrado
         FROM chat_mensajes
         WHERE id_chat_sala = ? AND id_chat_mensaje = ?
         LIMIT 1;`,
        [id_chat_sala, id_chat_mensaje]
    );
    return filas[0];
};

const obtenerMensajeCompleto = async (
    id_chat_sala: number,
    id_chat_mensaje: number
): Promise<ChatMensajeRow | undefined> => {
    const filas = await listarEntidadSinPaginacion<ChatMensajeRow>({
        slqListado: `${mensajeSelect}
                     WHERE m.id_chat_sala = ? AND m.id_chat_mensaje = ?
                     LIMIT 1;`,
        valores: [id_chat_sala, id_chat_mensaje],
        entidad: "CHAT_MENSAJE",
        estado: "existente"
    });
    return filas.data?.[0];
};

const estaSilenciado = async (id_chat_sala: number, dni_alumno: number): Promise<boolean> => {
    const filas = await select<{ existe: number }>(
        `SELECT EXISTS(
            SELECT 1 FROM chat_silencios WHERE id_chat_sala = ? AND dni_alumno = ?
         ) AS existe;`,
        [id_chat_sala, dni_alumno]
    );
    return Number(filas[0]?.existe ?? 0) === 1;
};

const listarHiloAutorizado = async (
    id_chat_sala: number,
    id_mensaje_padre: number,
    limite: number,
    antes?: number
): Promise<ChatMensajeRow[]> => {
    const limiteSeguro = validarLimiteHistorial(limite);
    const cursorSql = antes === undefined ? "" : "AND m.id_chat_mensaje < ?";
    const valores: unknown[] = [id_chat_sala, id_mensaje_padre];
    if (antes !== undefined) valores.push(antes);
    const filas = await listarEntidadSinPaginacion<ChatMensajeRow>({
        slqListado: `${mensajeSelect}
                     WHERE m.id_chat_sala = ?
                       AND m.id_mensaje_padre = ?
                       ${cursorSql}
                     ORDER BY m.id_chat_mensaje DESC
                     LIMIT ${limiteSeguro};`,
        valores,
        entidad: "CHAT_HILO",
        estado: "disponibles"
    });
    return filas.data ?? [];
};

const listarFijadosAutorizados = async (id_chat_sala: number): Promise<ChatMensajeRow[]> => {
    const filas = await listarEntidadSinPaginacion<ChatMensajeRow>({
        slqListado: `${mensajeSelect}
                     WHERE m.id_chat_sala = ?
                       AND m.es_fijado = 1
                       AND m.fecha_borrado IS NULL
                     ORDER BY m.id_chat_mensaje DESC;`,
        valores: [id_chat_sala],
        entidad: "CHAT_FIJADO",
        estado: "disponibles"
    });
    return filas.data ?? [];
};

const actualizarFijado = async (datos: {
    id_chat_sala: number;
    id_escuela: number;
    id_chat_mensaje: number;
    es_fijado: boolean;
}): Promise<void> => {
    await iud(
        `UPDATE chat_mensajes m
         INNER JOIN chat_salas cs ON cs.id_chat_sala = m.id_chat_sala
         SET m.es_fijado = ?
         WHERE m.id_chat_sala = ? AND cs.id_escuela = ?
           AND m.id_chat_mensaje = ? AND m.fecha_borrado IS NULL;`,
        [datos.es_fijado ? 1 : 0, datos.id_chat_sala, datos.id_escuela, datos.id_chat_mensaje]
    );
};

const borrarMensajeLogico = async (datos: {
    id_chat_sala: number;
    id_escuela: number;
    id_chat_mensaje: number;
    borrado_por: number;
}): Promise<void> => {
    await iud(
        `UPDATE chat_mensajes m
         INNER JOIN chat_salas cs ON cs.id_chat_sala = m.id_chat_sala
         SET m.fecha_borrado = CURRENT_TIMESTAMP, m.borrado_por = ?, m.es_fijado = 0
         WHERE m.id_chat_sala = ? AND cs.id_escuela = ?
           AND m.id_chat_mensaje = ? AND m.fecha_borrado IS NULL;`,
        [datos.borrado_por, datos.id_chat_sala, datos.id_escuela, datos.id_chat_mensaje]
    );
};

const listarReaccionesMensajes = async (ids: number[], id_usuario: number): Promise<ChatReaccionRow[]> => {
    if (ids.length === 0) return [];
    const placeholders = ids.map(() => "?").join(", ");
    return select<ChatReaccionRow>(
        `SELECT id_mensaje, emoji, COUNT(*) AS cantidad,
                MAX(CASE WHEN id_usuario = ? THEN 1 ELSE 0 END) AS activa
         FROM mensajes_reacciones
         WHERE id_mensaje IN (${placeholders})
         GROUP BY id_mensaje, emoji
         ORDER BY id_mensaje, emoji;`,
        [id_usuario, ...ids]
    );
};

const alternarReaccion = async (datos: {
    id_chat_sala: number;
    id_chat_mensaje: number;
    id_usuario: number;
    emoji: string;
}): Promise<boolean> => {
    return withDbConnection(async (connection) => {
        await connection.beginTransaction();
        try {
            const [mensajes] = await connection.execute(
                `SELECT id_chat_mensaje FROM chat_mensajes
                 WHERE id_chat_sala = ? AND id_chat_mensaje = ? AND fecha_borrado IS NULL
                 FOR UPDATE;`,
                [datos.id_chat_sala, datos.id_chat_mensaje]
            );
            if (!Array.isArray(mensajes) || mensajes.length === 0) {
                throw new ClientError("El mensaje no existe o fue eliminado.", 404, "CHAT_MENSAJE_NO_EXISTE");
            }
            const [reacciones] = await connection.execute(
                `SELECT id FROM mensajes_reacciones
                 WHERE id_mensaje = ? AND id_usuario = ? AND emoji = ?
                 FOR UPDATE;`,
                [datos.id_chat_mensaje, datos.id_usuario, datos.emoji]
            );
            const activa = !Array.isArray(reacciones) || reacciones.length === 0;
            if (activa) {
                await connection.execute(
                    `INSERT INTO mensajes_reacciones (id_mensaje, id_usuario, emoji) VALUES (?, ?, ?);`,
                    [datos.id_chat_mensaje, datos.id_usuario, datos.emoji]
                );
            } else {
                await connection.execute(
                    `DELETE FROM mensajes_reacciones WHERE id_mensaje = ? AND id_usuario = ? AND emoji = ?;`,
                    [datos.id_chat_mensaje, datos.id_usuario, datos.emoji]
                );
            }
            await connection.commit();
            return activa;
        } catch (error) {
            await connection.rollback();
            throw error;
        }
    });
};

const crearSilencio = async (datos: {
    id_chat_sala: number;
    dni_alumno: number;
    silenciado_por: number;
}): Promise<void> => {
    await iud(
        `INSERT INTO chat_silencios (id_chat_sala, dni_alumno, silenciado_por)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE silenciado_por = VALUES(silenciado_por);`,
        [datos.id_chat_sala, datos.dni_alumno, datos.silenciado_por]
    );
};

const quitarSilencio = async (id_chat_sala: number, dni_alumno: number): Promise<void> => {
    await iud(
        `DELETE FROM chat_silencios WHERE id_chat_sala = ? AND dni_alumno = ?;`,
        [id_chat_sala, dni_alumno]
    );
};

const listarSilencios = async (id_chat_sala: number): Promise<ChatSilencioRow[]> =>
    select<ChatSilencioRow>(
        `SELECT cs.dni_alumno, a.nombre, a.apellido, cs.fecha_creacion
         FROM chat_silencios cs
         INNER JOIN alumnos a ON a.dni_alumno = cs.dni_alumno
         WHERE cs.id_chat_sala = ?
         ORDER BY a.apellido, a.nombre;`,
        [id_chat_sala]
    );

const buscarActorPrivado = async (id_usuario: number): Promise<ChatActorPrivadoRow | undefined> => {
    const resultado = await listarEntidadSinPaginacion<ChatActorPrivadoRow>({
        slqListado: `SELECT id_usuario, rol, id_escuela
                     FROM usuarios
                     WHERE id_usuario = ?
                     LIMIT 1;`,
        valores: [id_usuario],
        entidad: "CHAT_PRIVADO_PARTICIPANTE",
        estado: "existente"
    });
    return resultado.data?.[0];
};

export const method = {
    listarSalasGestion: tryCatchDatos(listarSalasGestion),
    listarSalasAlumno: tryCatchDatos(listarSalasAlumno),
    listarCategoriasGestion: tryCatchDatos(listarCategoriasGestion),
    listarCategoriasAlumno: tryCatchDatos(listarCategoriasAlumno),
    existeCategoriaGestion: tryCatchDatos(existeCategoriaGestion),
    crearCategoria: tryCatchDatos(crearCategoria),
    modificarCategoria: tryCatchDatos(modificarCategoria),
    categoriaTieneSalasActivas: tryCatchDatos(categoriaTieneSalasActivas),
    desactivarCategoria: tryCatchDatos(desactivarCategoria),
    obtenerSalaComunidad: tryCatchDatos(obtenerSalaComunidad),
    obtenerMensajeSala: tryCatchDatos(obtenerMensajeSala),
    obtenerMensajeCompleto: tryCatchDatos(obtenerMensajeCompleto),
    estaSilenciado: tryCatchDatos(estaSilenciado),
    listarHiloAutorizado: tryCatchDatos(listarHiloAutorizado),
    listarFijadosAutorizados: tryCatchDatos(listarFijadosAutorizados),
    actualizarFijado: tryCatchDatos(actualizarFijado),
    borrarMensajeLogico: tryCatchDatos(borrarMensajeLogico),
    listarReaccionesMensajes: tryCatchDatos(listarReaccionesMensajes),
    alternarReaccion: tryCatchDatos(alternarReaccion),
    crearSilencio: tryCatchDatos(crearSilencio),
    quitarSilencio: tryCatchDatos(quitarSilencio),
    listarSilencios: tryCatchDatos(listarSilencios),
    existeSalaGestion: tryCatchDatos(existeSalaGestion),
    crearSala: tryCatchDatos(crearSala),
    modificarSala: tryCatchDatos(modificarSala),
    cerrarSala: tryCatchDatos(cerrarSala),
    eliminarSala: tryCatchDatos(eliminarSala),
    obtenerAlumnoAdulto: tryCatchDatos(obtenerAlumnoAdulto),
    verificarMenorTutor: tryCatchDatos(verificarMenorTutor),
    alumnoPuedeAccederSala: tryCatchDatos(alumnoPuedeAccederSala),
    titularPuedeAccederSala: tryCatchDatos(titularPuedeAccederSala),
    validarReceptoresSala: tryCatchDatos(validarReceptoresSala),
    listarIdentidadReceptoresSala: tryCatchDatos(listarIdentidadReceptoresSala),
    listarMensajesAutorizados: tryCatchDatos(listarMensajesAutorizados),
    listarMensajesGestionAutorizados: tryCatchDatos(listarMensajesGestionAutorizados),
    crearMensaje: tryCatchDatos(crearMensaje),
    obtenerOCrearConversacionPrivada: tryCatchDatos(obtenerOCrearConversacionPrivada),
    buscarConversacionPrivada: tryCatchDatos(buscarConversacionPrivada),
    listarMensajesPrivadosAutorizados: tryCatchDatos(listarMensajesPrivadosAutorizados),
    listarConteosPrivadosNoLeidos: tryCatchDatos(listarConteosPrivadosNoLeidos),
    listarConteosGrupalesNoLeidos: tryCatchDatos(listarConteosGrupalesNoLeidos),
    listarReceptoresLecturaGrupal: tryCatchDatos(listarReceptoresLecturaGrupal),
    marcarMensajesPrivadosLeidos: tryCatchDatos(marcarMensajesPrivadosLeidos),
    marcarMensajesGrupalesLeidos: tryCatchDatos(marcarMensajesGrupalesLeidos),
    crearMensajePrivado: tryCatchDatos(crearMensajePrivado),
    obtenerEstadoBloqueoPrivado: tryCatchDatos(obtenerEstadoBloqueoPrivado),
    crearBloqueoPrivado: tryCatchDatos(crearBloqueoPrivado),
    eliminarBloqueoPrivado: tryCatchDatos(eliminarBloqueoPrivado),
    buscarActorPrivado: tryCatchDatos(buscarActorPrivado)
};