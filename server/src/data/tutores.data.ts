import bcrypt from "bcryptjs";
import { tryCatchDatos } from "../utils/tryCatchBD";
import { listarEntidad } from "../hooks/funcionListar";
import { iudEntidad } from "../hooks/iudEntidad";
import { iudEntidadTransaction } from "../hooks/iudEntidadTRansaccion";
import { buscarExistenteEntidad } from "../hooks/buscarExistenteEntidad";
import { listarEntidadSinPaginacion } from "../hooks/funcionListarSinPag";
import { select } from "../utils/baseDatos";

import { TipadoData } from "../tipados/tipado.data";
import { TutorInputs, TutorMenorInputs, ListaTutorInputs, EliminarTutorInputs, ListaTutorSinPaginacionInputs } from "../squemas/tutores";
import { RetornoRegistroTutor, DataTutoresListado, RetornoModTutor, RetornoEliminacionTutor,
         RetornoVerTutorExistente, DataTutoresListadoSinPag, DataTutoresPorAlumno } from "../tipados/tutores.data";

const generarDni = (): string =>
    String(Math.floor(100000000 + Math.random() * 900000000));

const filasDe = async <T>(conn: any, sql: string, valores: unknown[]): Promise<T[]> => {
    const [filas] = await conn.execute(sql, valores);
    return filas as T[];
};

/** Busca un tutor con cuenta existente y los nombres mínimos de sus menores. */
const consultarTutorCuentaPorEmail = async (email: string, id_escuela: number) => {
    const tutores = await select<{ id_tutor: number; nombre: string; apellido_inicial: string }>(
        `SELECT
            t.id_tutor,
            SUBSTRING_INDEX(TRIM(t.nombre), ' ', 1) AS nombre,
            LEFT(TRIM(t.apellido), 1) AS apellido_inicial
         FROM tutores t
         INNER JOIN usuarios u ON u.id_usuario = t.id_usuario AND u.rol = 'alumno'
         WHERE LOWER(TRIM(t.email)) = LOWER(TRIM(?))
           AND (LOWER(u.correo) = LOWER(TRIM(t.email))
                OR LOWER(u.usuario) = LOWER(TRIM(t.email)))
         LIMIT 2;`,
        [email]
    );

    if (tutores.length > 1) return { ambiguo: true as const };
    if (!tutores[0]) return { ambiguo: false as const, tutor: undefined };

    const menores = await select<{
        dni_alumno: number | string;
        nombre: string;
        ya_vinculado: boolean | number;
    }>(
        `SELECT DISTINCT
            a.dni_alumno,
            SUBSTRING_INDEX(TRIM(a.nombre), ' ', 1) AS nombre,
            EXISTS (
                SELECT 1 FROM alumnos_en_escuela aee
                WHERE aee.dni_alumno = a.dni_alumno AND aee.id_escuela = ?
            ) AS ya_vinculado
         FROM tutor_alumno ta
         INNER JOIN alumnos a ON a.dni_alumno = ta.dni_alumno
         WHERE ta.id_tutor = ? AND a.es_menor = 1
         ORDER BY nombre;`,
        [id_escuela, tutores[0].id_tutor]
    );

    return {
        ambiguo: false as const,
        tutor: { ...tutores[0], menores }
    };
};

/** Busca una persona tutora por correo dentro de la transacción que la modifica. */
export const verTutorExistentePorEmail = async (conn: any, email: string) => {
    const filas = await filasDe<any>(
        conn,
        `SELECT id_tutor, dni_tutor, id_usuario, id_escuela, email
         FROM tutores WHERE email = ? LIMIT 1 FOR UPDATE;`,
        [email]
    );
    return filas[0];
};

/** Busca una persona tutora por DNI dentro de la transacción que la modifica. */
export const verTutorExistentePorDni = async (conn: any, dni_tutor: string | number) => {
    const filas = await filasDe<any>(
        conn,
        `SELECT id_tutor, dni_tutor, id_usuario, id_escuela, email
         FROM tutores WHERE dni_tutor = ? LIMIT 1 FOR UPDATE;`,
        [dni_tutor]
    );
    return filas[0];
};

/** Crea o reutiliza la persona y la cuenta del tutor dentro de una transacción existente. */
export const altaTutorTransaccion = async (
    conn: any,
    tutor: TutorMenorInputs,
    id_escuela: number
): Promise<{ id_tutor: number; id_usuario: number; dni_tutor: string; contrasenaTemporal?: string }> => {
    let tutorExistente = await verTutorExistentePorEmail(conn, tutor.email);
    const usuariosCoincidentes = await filasDe<any>(
        conn,
        `SELECT id_usuario, rol, id_escuela
         FROM usuarios WHERE correo = ? OR usuario = ? FOR UPDATE;`,
        [tutor.email, tutor.email]
    );

    if (usuariosCoincidentes.length > 1) {
        throw new Error("TUTOR_EMAIL_EN_USO");
    }

    let usuario = usuariosCoincidentes[0];
    if (tutorExistente?.id_usuario) {
        const usuarioTutor = await filasDe<any>(
            conn,
            `SELECT id_usuario, rol, id_escuela FROM usuarios WHERE id_usuario = ? FOR UPDATE;`,
            [tutorExistente.id_usuario]
        );
        if (usuario && usuario.id_usuario !== tutorExistente.id_usuario) {
            throw new Error("TUTOR_EMAIL_EN_USO");
        }
        usuario = usuarioTutor[0];
    }

    if (usuario && usuario.rol !== "alumno") {
        throw new Error("TUTOR_EMAIL_EN_USO");
    }

    if (tutorExistente && tutor.dni_tutor && Number(tutor.dni_tutor) !== Number(tutorExistente.dni_tutor)) {
        throw new Error("TUTOR_DNI_EN_USO");
    }

    let dniTutor = tutorExistente?.dni_tutor ? String(tutorExistente.dni_tutor) : tutor.dni_tutor;
    if (!dniTutor) {
        for (let intento = 0; intento < 3; intento++) {
            const candidato = generarDni();
            if (!await verTutorExistentePorDni(conn, candidato)) {
                dniTutor = candidato;
                break;
            }
        }
        if (!dniTutor) throw new Error("TUTOR_DNI_EN_USO");
    }

    if (!tutorExistente) {
        const tutorPorDni = await verTutorExistentePorDni(conn, dniTutor);
        if (tutorPorDni && tutorPorDni.email !== tutor.email) {
            throw new Error("TUTOR_DNI_EN_USO");
        }
        if (tutorPorDni) {
            tutorExistente = tutorPorDni;
            if (tutorExistente.id_usuario) {
                const usuarioTutor = await filasDe<any>(
                    conn,
                    `SELECT id_usuario, rol, id_escuela FROM usuarios WHERE id_usuario = ? FOR UPDATE;`,
                    [tutorExistente.id_usuario]
                );
                if (usuario && usuario.id_usuario !== tutorExistente.id_usuario) {
                    throw new Error("TUTOR_EMAIL_EN_USO");
                }
                usuario = usuarioTutor[0];
                if (usuario && usuario.rol !== "alumno") {
                    throw new Error("TUTOR_EMAIL_EN_USO");
                }
            }
        }
    }

    let contrasenaTemporal: string | undefined;
    let idUsuario = usuario?.id_usuario ?? tutorExistente?.id_usuario;
    let escuelaCuenta = usuario?.id_escuela ?? tutorExistente?.id_escuela ?? id_escuela;

    if (!idUsuario) {
        contrasenaTemporal = String(Math.floor(100000 + Math.random() * 900000));
        const contrasenaHash = await bcrypt.hash(contrasenaTemporal, 10);
        const [resultadoUsuario] = await conn.execute(
            `INSERT INTO usuarios
                (usuario, contrasena, nombre, apellido, celular, rol, correo, estado, id_escuela)
             VALUES (?, ?, ?, ?, ?, 'alumno', ?, 'activos', ?);`,
            [tutor.email, contrasenaHash, tutor.nombre, tutor.apellido, tutor.celular ?? null, tutor.email, id_escuela]
        );
        idUsuario = (resultadoUsuario as any).insertId;
        escuelaCuenta = id_escuela;
    }

    if (tutorExistente) {
        if (!tutorExistente.id_usuario) {
            await conn.execute(
                `UPDATE tutores SET id_usuario = ?, id_escuela = ? WHERE id_tutor = ?;`,
                [idUsuario, escuelaCuenta, tutorExistente.id_tutor]
            );
        }
        return {
            id_tutor: tutorExistente.id_tutor,
            id_usuario: idUsuario,
            dni_tutor: String(tutorExistente.dni_tutor),
            contrasenaTemporal
        };
    }

    const [resultadoTutor] = await conn.execute(
        `INSERT INTO tutores
            (dni_tutor, nombre, apellido, numero_celular, email, id_usuario, id_escuela)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [dniTutor, tutor.nombre, tutor.apellido, tutor.celular ?? null, tutor.email, idUsuario, escuelaCuenta]
    );

    return {
        id_tutor: (resultadoTutor as any).insertId,
        id_usuario: idUsuario,
        dni_tutor: String(dniTutor),
        contrasenaTemporal
    };
};

/** Guarda el vínculo independiente del tutor con el menor dentro de la transacción existente. */
export const vincularAlumno = async (
    conn: any,
    id_tutor: number,
    dni_alumno: string | number,
    relacion_con_alumno: string
): Promise<void> => {
    await conn.execute(
        `INSERT INTO tutor_alumno (id_tutor, dni_alumno, relacion_con_alumno)
         VALUES (?, ?, ?);`,
        [id_tutor, dni_alumno, relacion_con_alumno]
    );
};

/** Verifica si el tutor ya existe en la BD por DNI */
const verTutorExistente = async (dni: string)
: Promise<TipadoData<RetornoVerTutorExistente | undefined>> => {

    const dniNumber = Number(dni);
    const slq: string = `SELECT dni_tutor FROM tutores WHERE dni_tutor = ?;`;
    const valor: unknown[] = [dniNumber];

    return await buscarExistenteEntidad<RetornoVerTutorExistente>({
        slqEntidad: slq,
        valores: valor,
        entidad: "Tutor",
    });
};

/** Registra un nuevo tutor */
const registrarTutor = async (parametros: TutorInputs)
: Promise<TipadoData<RetornoRegistroTutor>> => {

    const resultado = await iudEntidadTransaction(async (conn) => {
        const tutorCreado = await altaTutorTransaccion(conn, parametros, parametros.id_escuela);
        await vincularAlumno(
            conn,
            tutorCreado.id_tutor,
            parametros.dni_alumno,
            parametros.relacion_con_alumno
        );
        const [alumnoRows]: any = await conn.execute(
            `SELECT nombre, pin_asistencia FROM alumnos WHERE dni_alumno = ?;`,
            [parametros.dni_alumno]
        );

        return {
            id: tutorCreado.id_tutor,
            dni_tutor: tutorCreado.dni_tutor,
            nombre: parametros.nombre,
            apellido: parametros.apellido,
            celular: parametros.celular ?? "",
            email: parametros.email,
            relacion_con_alumno: parametros.relacion_con_alumno,
            dni_alumno: parametros.dni_alumno,
            contrasenaTemporal: tutorCreado.contrasenaTemporal,
            nombre_alumno: alumnoRows[0]?.nombre,
            pin_asistencia: alumnoRows[0]?.pin_asistencia
        };
    });

    if (resultado.code === "TRANSACCION_OK" && resultado.data) {
        return { error: false, message: "Tutor registrado", data: resultado.data, code: "TUTOR_CREAR" };
    }

    return { error: true, message: resultado.message, code: resultado.message, detail: resultado.detail };
};

/** Modifica los datos de un tutor existente */
const modTutor = async (parametros: TutorInputs)
: Promise<TipadoData<RetornoModTutor>> => {

    const { dni_tutor, nombre, apellido, email, celular, relacion_con_alumno } = parametros;
    const resultado = await iudEntidadTransaction(async (conn) => {
        const filas = await filasDe<any>(
            conn,
            `SELECT id_tutor FROM tutores WHERE dni_tutor = ? FOR UPDATE;`,
            [dni_tutor]
        );
        if (!filas[0]) throw new Error("TUTOR_NO_EXISTE");

        await conn.execute(
            `UPDATE tutores
             SET nombre = ?, apellido = ?, email = ?, numero_celular = ?
             WHERE id_tutor = ?;`,
            [nombre, apellido, email, celular ?? null, filas[0].id_tutor]
        );
        await conn.execute(
            `UPDATE tutor_alumno SET relacion_con_alumno = ?
             WHERE id_tutor = ? AND dni_alumno = ?;`,
            [relacion_con_alumno, filas[0].id_tutor, parametros.dni_alumno]
        );

        return { dni_tutor: dni_tutor ?? "", nombre, apellido, celular: celular ?? "", email, relacion_con_alumno, dni_alumno: parametros.dni_alumno };
    });

    if (resultado.code === "TRANSACCION_OK" && resultado.data) {
        return { error: false, message: "Tutor actualizado", data: resultado.data, code: "TUTOR_MODIFICAR" };
    }

    return { error: true, message: resultado.message, code: resultado.message, detail: resultado.detail };
};

/** Cambia el estado de un tutor (activar/inactivar) */
const eliminarTutor = async (parametros: EliminarTutorInputs)
: Promise<TipadoData<RetornoEliminacionTutor>> => {
    const { id_tutor, estado } = parametros;
    const sql = `UPDATE tutores SET estado = ? WHERE id_tutor = ?;`;
    const valores = [estado, id_tutor];

    return await iudEntidad({
        slqEntidad: sql,
        valores,
        entidad: "Tutor",
        metodo: "ELIMINAR",
        datosRetorno: { id_tutor }
    });
};

/** Lista tutores con paginación, filtrando por escuela a través de alumnos_en_escuela */
const listaTutores = async (
    params: ListaTutorInputs,
    pagina: string
): Promise<TipadoData<DataTutoresListado[]>> => {
    const { estado, dni, email, apellido, limit, offset, escuela } = params;

    const condiciones: string[] = [
        "tutores.estado = ?",
        "aee.id_escuela = ?"
    ];
    const valoresBase: unknown[] = [estado, escuela];

    if (dni && dni.trim() !== "") {
        condiciones.push("CAST(tutores.dni_tutor AS CHAR) LIKE ?");
        valoresBase.push((dni || "") + "%");
    }

    if (email && email.trim() !== "") {
        condiciones.push("tutores.email LIKE ?");
        valoresBase.push((email || "") + "%");
    }

    if (apellido && apellido.trim() !== "") {
        condiciones.push("tutores.apellido LIKE ?");
        valoresBase.push(apellido + "%");
    }

    const sqlLista = `SELECT
                            tutores.id_tutor,
                            tutores.dni_tutor,
                            tutores.nombre,
                            tutores.apellido,
                            tutores.email,
                            tutores.numero_celular,
                            ta.relacion_con_alumno,
                            ta.dni_alumno,
                            tutores.estado,
                            COUNT(*) OVER() as total_registros
                        FROM tutores
                        JOIN tutor_alumno ta ON tutores.id_tutor = ta.id_tutor
                        JOIN alumnos_en_escuela aee ON ta.dni_alumno = aee.dni_alumno
                        WHERE
                            ${condiciones.join("\n                            AND ")}
                        ORDER BY tutores.apellido
                        LIMIT ${limit}
                        OFFSET ${offset};`;

    const valores: unknown[] = valoresBase;

    return await listarEntidad<DataTutoresListado>({
        slqListado: sqlLista,
        valores,
        limit,
        pagina,
        entidad: "Tutor",
        estado
    });
};

/** Lista tutores sin paginación */
const listadoSinPaginacion = async (parametros: ListaTutorSinPaginacionInputs)
: Promise<TipadoData<DataTutoresListadoSinPag[]>> => {
    const { dni, email, escuela, estado } = parametros;

    const condiciones: string[] = [
        "tutores.estado = ?",
        "aee.id_escuela = ?"
    ];
    const valoresBase: unknown[] = [estado, escuela];

    if (dni && dni.trim() !== "") {
        condiciones.push("CAST(tutores.dni_tutor AS CHAR) LIKE ?");
        valoresBase.push((dni || "") + "%");
    }

    if (email && email.trim() !== "") {
        condiciones.push("tutores.email LIKE ?");
        valoresBase.push((email || "") + "%");
    }

    const sql: string = `SELECT
                                tutores.id_tutor,
                                tutores.dni_tutor,
                                tutores.nombre,
                                tutores.apellido,
                                tutores.email,
                                tutores.numero_celular,
                                ta.relacion_con_alumno,
                                ta.dni_alumno,
                                tutores.estado
                            FROM tutores
                            JOIN tutor_alumno ta ON tutores.id_tutor = ta.id_tutor
                            JOIN alumnos_en_escuela aee ON ta.dni_alumno = aee.dni_alumno
                            WHERE
                                ${condiciones.join("\n                                AND ")}
                            ORDER BY tutores.apellido
                            LIMIT 15`;

    const valores: unknown[] = valoresBase;

    return await listarEntidadSinPaginacion<DataTutoresListadoSinPag>({
        slqListado: sql,
        valores,
        entidad: "Tutor",
        estado
    });
};

/** Obtiene los tutores asociados a un alumno por DNI */
const tutoresPorAlumno = async (dni_alumno: string, id_escuela: number)
: Promise<TipadoData<DataTutoresPorAlumno[]>> => {

    const sql: string = `SELECT
                            tutores.id_tutor,
                            tutores.dni_tutor,
                            tutores.nombre,
                            tutores.apellido,
                            tutores.email,
                            tutores.numero_celular,
                            ta.relacion_con_alumno,
                            tutores.estado
                        FROM tutores
                        JOIN tutor_alumno ta ON tutores.id_tutor = ta.id_tutor
                        JOIN alumnos_en_escuela aee ON ta.dni_alumno = aee.dni_alumno
                        WHERE ta.dni_alumno = ?
                        AND aee.id_escuela = ?
                        AND tutores.estado = 'activos'
                        ORDER BY tutores.apellido;`;

    const valores: unknown[] = [Number(dni_alumno), id_escuela];

    return await listarEntidadSinPaginacion<DataTutoresPorAlumno>({
        slqListado: sql,
        valores,
        entidad: "Tutor",
        estado: "activos"
    });
};

export const method = {
    consultarTutorCuentaPorEmail: tryCatchDatos(consultarTutorCuentaPorEmail),
    verTutorExistente: tryCatchDatos(verTutorExistente),
    registrarTutor: tryCatchDatos(registrarTutor, "Tutor"),
    modTutor: tryCatchDatos(modTutor),
    eliminarTutor: tryCatchDatos(eliminarTutor),
    listaTutores: tryCatchDatos(listaTutores),
    listadoSinPaginacion: tryCatchDatos(listadoSinPaginacion),
    tutoresPorAlumno: tryCatchDatos(tutoresPorAlumno),
};
