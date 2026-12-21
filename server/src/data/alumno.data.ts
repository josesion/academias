import bcrypt from 'bcryptjs';
import { tryCatchDatos } from "../utils/tryCatchBD";


import { fechaHoy } from "../hooks/fecha";
import { listarEntidad } from "../hooks/funcionListar";
import { iudEntidad } from "../hooks/iudEntidad";
import { buscarExistenteEntidad } from "../hooks/buscarExistenteEntidad";
import { listarEntidadSinPaginacion } from "../hooks/funcionListarSinPag";
import { iudEntidadTransaction } from "../hooks/iudEntidadTRansaccion";
import { altaTutorTransaccion, vincularAlumno } from "./tutores.data";
import { select } from "../utils/baseDatos";

import { TipadoData } from "../tipados/tipado.data";
import { AlumnosInputs , ListaAlumnoInputs, AlumnoEscuelaInputs, EliminarAlumnoInputs , ListaAlumnoSinPaginacionInputs,
          AlumnosTransaccionInputs, ModificarAlumnoInputs, CrearAlumnoTreansaccionSchema,
          VincularCuentaExistenteInputs
} from "../squemas/alumno";
import { RetornoRegistroAlumno, DataAlumnosListado , RetornoModAlumno, RetornoEliminaciom,
         RetornoVerAlumnoExistente, RetornoIncripcionAlumnoEscuela , DataAlumnosListadoSinPag,
         ConsultaAlumnoCuentaData
} from "../tipados/alumno.data";


// verifico si el alumno esta ya en base de datos
const verAlumnoExistente = async( dni : string) 
: Promise<TipadoData<RetornoVerAlumnoExistente | undefined > >  =>{

    const dniNumber = Number(dni);
    const slq : string =`select 
                            dni_alumno 
                         from 
                            alumnos 
                         where 
                            alumnos.dni_alumno = ?;`;
    const valor : unknown[] = [dniNumber];


    return await buscarExistenteEntidad<RetornoVerAlumnoExistente>({
        slqEntidad : slq,
        valores    : valor,
        entidad :"Alumno",

    });

};

const verAlumnoEsMenor = async (dni: string): Promise<TipadoData<{ es_menor: boolean }>> => {
    return await buscarExistenteEntidad<{ es_menor: boolean }>({
        slqEntidad: `SELECT es_menor FROM alumnos WHERE dni_alumno = ?;`,
        valores: [dni],
        entidad: "ALUMNO_TIPO"
    });
};

// verifico si el alumno existe por email (cuando no tiene DNI)
const verAlumnoExistentePorEmail = async( email : string) 
: Promise<TipadoData<RetornoVerAlumnoExistente | undefined > >  =>{

    const slq : string =`select 
                            dni_alumno 
                         from 
                            alumnos 
                         where 
                            alumnos.email = ?;`;
    const valor : unknown[] = [email];


    return await buscarExistenteEntidad<RetornoVerAlumnoExistente>({
        slqEntidad : slq,
        valores    : valor,
        entidad :"Alumno",

    });

};

/** Busca una cuenta adulta por correo y devuelve solo el resumen permitido para el alta. */
const consultarAlumnoCuentaPorEmail = async (
    email: string,
    id_escuela: number
): Promise<ConsultaAlumnoCuentaData[]> => {
    return await select<ConsultaAlumnoCuentaData>(
        `SELECT
            a.dni_alumno,
            SUBSTRING_INDEX(TRIM(a.nombre), ' ', 1) AS nombre,
            LEFT(TRIM(a.apellido), 1) AS apellido_inicial,
            RIGHT(CAST(a.pin_asistencia AS CHAR), 2) AS pin_ultimos_digitos,
            EXISTS (
                SELECT 1 FROM alumnos_en_escuela aee
                WHERE aee.dni_alumno = a.dni_alumno AND aee.id_escuela = ?
            ) AS ya_vinculado
         FROM alumnos a
         WHERE LOWER(TRIM(a.email)) = LOWER(TRIM(?))
           AND COALESCE(a.es_menor, 0) = 0
           AND EXISTS (
                SELECT 1 FROM usuarios u
                WHERE u.rol = 'alumno'
                  AND (LOWER(u.correo) = LOWER(TRIM(a.email))
                       OR LOWER(u.usuario) = LOWER(TRIM(a.email)))
           )
         LIMIT 2;`,
        [id_escuela, email]
    );
};

/** Vincula una cuenta existente a la academia sin modificar el alumno ni sus credenciales. */
const vincularAlumnoExistenteTransaccion = async (data: VincularCuentaExistenteInputs) => {
    return await iudEntidadTransaction(async (conn) => {
        const [academias]: any = await conn.execute(
            `SELECT id_escuela FROM escuelas WHERE id_escuela = ? FOR UPDATE;`,
            [data.id_escuela]
        );
        if (academias.length === 0) throw new Error("ACADEMIA_NO_ENCONTRADA");

        let alumno: { dni_alumno: number | string; nombre: string; pin_asistencia: string | number | null } | undefined;

        if (data.tipoAlta === "adulto") {
            const [filas]: any = await conn.execute(
                `SELECT a.dni_alumno,
                        SUBSTRING_INDEX(TRIM(a.nombre), ' ', 1) AS nombre,
                        a.pin_asistencia
                 FROM alumnos a
                 WHERE LOWER(TRIM(a.email)) = LOWER(TRIM(?))
                   AND COALESCE(a.es_menor, 0) = 0
                   AND EXISTS (
                        SELECT 1 FROM usuarios u
                        WHERE u.rol = 'alumno'
                          AND (LOWER(u.correo) = LOWER(TRIM(a.email))
                               OR LOWER(u.usuario) = LOWER(TRIM(a.email)))
                   )
                 LIMIT 2 FOR UPDATE;`,
                [data.email]
            );
            if (filas.length > 1) throw new Error("CUENTA_EMAIL_AMBIGUO");
            alumno = filas[0];
        } else {
            const [tutores]: any = await conn.execute(
                `SELECT t.id_tutor
                 FROM tutores t
                 INNER JOIN usuarios u ON u.id_usuario = t.id_usuario AND u.rol = 'alumno'
                 WHERE LOWER(TRIM(t.email)) = LOWER(TRIM(?))
                   AND (LOWER(u.correo) = LOWER(TRIM(t.email))
                        OR LOWER(u.usuario) = LOWER(TRIM(t.email)))
                 LIMIT 2 FOR UPDATE;`,
                [data.email]
            );
            if (tutores.length > 1) throw new Error("CUENTA_EMAIL_AMBIGUO");
            if (!tutores[0]) throw new Error("CUENTA_NO_ENCONTRADA");

            const [menores]: any = await conn.execute(
                `SELECT a.dni_alumno,
                        SUBSTRING_INDEX(TRIM(a.nombre), ' ', 1) AS nombre,
                        a.pin_asistencia
                 FROM tutor_alumno ta
                 INNER JOIN alumnos a ON a.dni_alumno = ta.dni_alumno
                 WHERE ta.id_tutor = ?
                   AND ta.dni_alumno = ?
                   AND COALESCE(a.es_menor, 0) = 1
                 LIMIT 2 FOR UPDATE;`,
                [tutores[0].id_tutor, data.id_alumno]
            );
            if (menores.length !== 1) throw new Error("MENOR_NO_ASOCIADO_TUTOR");
            alumno = menores[0];
        }

        if (!alumno) throw new Error("CUENTA_NO_ENCONTRADA");

        const dniAlumno = String(alumno.dni_alumno);
        const [vinculoExistente]: any = await conn.execute(
            `SELECT dni_alumno
             FROM alumnos_en_escuela
             WHERE dni_alumno = ? AND id_escuela = ?
             FOR UPDATE;`,
            [dniAlumno, data.id_escuela]
        );

        if (vinculoExistente.length > 0) {
            return { estado: "ya_vinculado" as const, dni_alumno: dniAlumno, nombre: alumno.nombre };
        }

        if (alumno.pin_asistencia !== null && alumno.pin_asistencia !== undefined) {
            const [colisionPin]: any = await conn.execute(
                `SELECT a.dni_alumno
                 FROM alumnos a
                 INNER JOIN alumnos_en_escuela aee ON aee.dni_alumno = a.dni_alumno
                 WHERE aee.id_escuela = ?
                   AND a.pin_asistencia = ?
                   AND a.dni_alumno <> ?
                 LIMIT 1 FOR UPDATE;`,
                [data.id_escuela, alumno.pin_asistencia, dniAlumno]
            );
            if (colisionPin.length > 0) throw new Error("PIN_ASISTENCIA_EN_USO");
        }

        try {
            await conn.execute(
                `INSERT INTO alumnos_en_escuela (dni_alumno, id_escuela, fecha_alta_escuela)
                 VALUES (?, ?, ?);`,
                [dniAlumno, data.id_escuela, new Date()]
            );
        } catch (error: any) {
            if (error.code !== "ER_DUP_ENTRY" && error.errno !== 1062) throw error;

            const [vinculoConcurrido]: any = await conn.execute(
                `SELECT dni_alumno
                 FROM alumnos_en_escuela
                 WHERE dni_alumno = ? AND id_escuela = ?
                 FOR UPDATE;`,
                [dniAlumno, data.id_escuela]
            );
            if (vinculoConcurrido.length === 0) throw error;
            return { estado: "ya_vinculado" as const, dni_alumno: dniAlumno, nombre: alumno.nombre };
        }

        return { estado: "vinculado" as const, dni_alumno: dniAlumno, nombre: alumno.nombre };
    });
};


const verAlumnoEscuelaExistente = async( dni : string , id_escuela : number) 
: Promise<TipadoData<RetornoVerAlumnoExistente | undefined > >  =>{

    const dniNumber = Number(dni);
    const slq : string =`select 
                                dni_alumno 
                         from 
                                alumnos_en_escuela
                         where 
	                            dni_alumno = ?
                         and 
                                id_escuela = ? ;`;

    const valor : unknown[] = [dniNumber , id_escuela];


    return await buscarExistenteEntidad<RetornoVerAlumnoExistente>({
        slqEntidad : slq,
        valores    : valor,
        entidad :"AlumnoEscuela",
    });

};




const registarAlumno  = async( parametros : AlumnosInputs)
 : Promise<TipadoData<RetornoRegistroAlumno>> =>{
    
    const { dni, nombre, apellido, email, celular } = parametros ;    

    const sql : string =`INSERT INTO alumnos 
                        (dni_alumno, nombre, apellido, email, numero_celular)
                        VALUES (?, ?, ?, ?, ?);`;

    const valores: unknown[] = [dni, nombre, apellido, email, celular];
   
    return await iudEntidad({
        slqEntidad : sql,
        valores    : valores,
        entidad :"Alumno",
        metodo :"CREAR",
        datosRetorno : { dni, nombre, apellido, email: email ?? null, celular: celular ?? null }
    });

};




const registroAlumnoEscuela = async( parametros : AlumnoEscuelaInputs ) 
: Promise<TipadoData<RetornoIncripcionAlumnoEscuela>> =>{

    const { dni ,  id_escuela} = parametros;
    const fechaFormateada = fechaHoy();
    const dniNumber = Number(dni);

    const  sql : string = `INSERT INTO alumnos_en_escuela 
                                (dni_alumno, id_escuela, fecha_alta_escuela) 
                           VALUES ( ? , ? , ? )`;

    const valores  : unknown[] = [dniNumber , id_escuela , fechaFormateada ];

    return await iudEntidad({
        slqEntidad : sql,
        valores    : valores,
        entidad :"Alumno",
        metodo :"ALTA",
        datosRetorno : { dni , id_escuela }
    })

}

const modAlumno = async( parametros : AlumnosInputs)  : Promise<TipadoData<RetornoModAlumno>> =>{

    const { dni, nombre, apellido, email, celular } = parametros ;  
    const sql: string =`UPDATE alumnos
                        SET 
                            nombre = ?,
                            apellido = ?,
                            email = ?,
                            numero_celular = ?
                        WHERE 
                            dni_alumno = ?;`;

    const valores : unknown[]  = [ nombre, apellido, email, celular, dni ];

    const datosADevolver: RetornoRegistroAlumno = {
        dni,
        nombre,
        apellido,
        email: email ?? null,
        celular: celular ?? null,
        es_menor: parametros.es_menor
    };

    return await iudEntidad({
        slqEntidad : sql,
        valores    : valores,
        entidad :"Alumno",
        metodo :"MODIFICAR",
        datosRetorno : datosADevolver
    })

};

const eliminarAlumno = async( parametros : EliminarAlumnoInputs) 
 : Promise<TipadoData<RetornoEliminaciom>>=>{
    const {dni , id_escuela, estado} = parametros;  
    const sql =`update alumnos_en_escuela
                set 
	                estado = ?
                where 
	            dni_alumno = ? and id_escuela = ?;`;
    const valores = [estado, dni , id_escuela];
    return await iudEntidad({
        slqEntidad : sql,
        valores    : valores,
        entidad :"Alumno",
        metodo :"ELIMINAR",
        datosRetorno : { dni }
    });
};


const listaAlumnos = async( 
    params : ListaAlumnoInputs,
    pagina : string
) : Promise<TipadoData<DataAlumnosListado[]>>  =>{
    const { estado, dni , email, nombre, apellido, busqueda, limit , offset, escuela} = params ;
    
    // Construir condiciones WHERE dinámicamente para evitar LIKE en BIGINT
    const condiciones: string[] = [
        "alumnos_en_escuela.estado = ?",
        "alumnos_en_escuela.id_escuela = ?"
    ];
    const valoresBase: unknown[] = [estado, escuela];

    if (busqueda && busqueda.trim() !== "") {
        const termino = `%${busqueda.trim()}%`;
        condiciones.push(`(
            CAST(alumnos.dni_alumno AS CHAR) LIKE ?
            OR alumnos.nombre LIKE ?
            OR alumnos.apellido LIKE ?
            OR CONCAT(alumnos.nombre, ' ', alumnos.apellido) LIKE ?
            OR CONCAT(alumnos.apellido, ' ', alumnos.nombre) LIKE ?
            OR alumnos.email LIKE ?
        )`);
        valoresBase.push(termino, termino, termino, termino, termino, termino);
    }

    if (dni && dni.trim() !== "") {
        condiciones.push("CAST(alumnos.dni_alumno AS CHAR) LIKE ?");
        valoresBase.push((dni || "") + "%");
    }

    if (email && email.trim() !== "") {
        condiciones.push("alumnos.email LIKE ?");
        valoresBase.push((email || "") + "%");
    }

    if (nombre && nombre.trim() !== "") {
        condiciones.push("alumnos.nombre LIKE ?");
        valoresBase.push(nombre + "%");
    }

    if (apellido && apellido.trim() !== "") {
        condiciones.push("alumnos.apellido LIKE ?");
        valoresBase.push(apellido + "%");
    }

    const sqlLista = `select
                            alumnos.dni_alumno as Dni,
                            alumnos.apellido as Apellido,
                            alumnos.nombre as Nombre,
                            alumnos.email as Email,
                            alumnos.numero_celular as Celular,
                            alumnos.es_menor as es_menor,
                            t.dni_tutor as tutor_dni,
                            t.nombre as tutor_nombre,
                            t.apellido as tutor_apellido,
                            t.email as tutor_email,
                            t.numero_celular as tutor_celular,
                            ta.relacion_con_alumno as relacion_con_alumno,
                            count(*) over() as total_registros
                                from alumnos
                                join alumnos_en_escuela on alumnos.dni_alumno = alumnos_en_escuela.dni_alumno
                                left join tutor_alumno ta on alumnos.dni_alumno = ta.dni_alumno
                                left join tutores t on ta.id_tutor = t.id_tutor
                            where
                                ${condiciones.join("\n                                and ")}
                                order by alumnos.dni_alumno
                                    limit ${limit}
                                    offset ${offset};`;
    
    const valores: unknown[] = valoresBase;

     return await listarEntidad<DataAlumnosListado>(
        {
            slqListado: sqlLista , 
            valores, 
            limit, 
            pagina ,
            entidad : "Alumno",
            estado  : estado 
        })

};

const listadoSinPaginacion = async( parametros : ListaAlumnoSinPaginacionInputs) 
:Promise<TipadoData<DataAlumnosListadoSinPag[]>> => {
    const {dni , email, nombre, busqueda, escuela ,estado} = parametros ;
    
    // Construir condiciones WHERE dinámicamente para evitar LIKE en BIGINT
    const condiciones: string[] = [
        "alumnos_en_escuela.estado = ?",
        "alumnos_en_escuela.id_escuela = ?"
    ];
    const valoresBase: unknown[] = [estado, escuela];

    if (busqueda && busqueda.trim() !== "") {
        const termino = `%${busqueda.trim()}%`;
        condiciones.push(`(
            CAST(alumnos.dni_alumno AS CHAR) LIKE ?
            OR alumnos.nombre LIKE ?
            OR alumnos.apellido LIKE ?
            OR CONCAT(alumnos.nombre, ' ', alumnos.apellido) LIKE ?
            OR CONCAT(alumnos.apellido, ' ', alumnos.nombre) LIKE ?
            OR alumnos.email LIKE ?
        )`);
        valoresBase.push(termino, termino, termino, termino, termino, termino);
    }

    if (dni && dni.trim() !== "") {
        condiciones.push("CAST(alumnos.dni_alumno AS CHAR) LIKE ?");
        valoresBase.push((dni || "") + "%");
    }

    if (email && email.trim() !== "") {
        condiciones.push("alumnos.email LIKE ?");
        valoresBase.push((email || "") + "%");
    }

    if (nombre && nombre.trim() !== "") {
        condiciones.push("alumnos.nombre LIKE ?");
        valoresBase.push(nombre + "%");
    }

    const sql : string = `select
                                alumnos.dni_alumno as Dni,
                                alumnos.apellido as Apellido,
                                alumnos.nombre as Nombre,
                                alumnos.email as Email,
                                alumnos.numero_celular as Celular,
                                alumnos.es_menor as es_menor,
                                t.dni_tutor as tutor_dni,
                                t.nombre as tutor_nombre,
                                t.apellido as tutor_apellido,
                                t.email as tutor_email,
                                t.numero_celular as tutor_celular,
                                ta.relacion_con_alumno as relacion_con_alumno
                            from alumnos
                                join alumnos_en_escuela on alumnos.dni_alumno = alumnos_en_escuela.dni_alumno
                                left join tutor_alumno ta on alumnos.dni_alumno = ta.dni_alumno
                                left join tutores t on ta.id_tutor = t.id_tutor
                            where
                                ${condiciones.join("\n                                and ")}
                            order by 
                                    alumnos.apellido
                            limit 15`;

    const valores : unknown[] = valoresBase;

    return await listarEntidadSinPaginacion<DataAlumnosListadoSinPag>({
            slqListado: sql , 
            valores, 
            entidad : "Alumno",
            estado  : estado 
    });

};


/** Comprueba si el correo ya está asociado a un alumno o a una cuenta de usuario. */
export const verificarCorreoExistente = async ( email : string)
:Promise<TipadoData<{ id_usuario : string, correo :string }>> => {

  const sql : string = `
    SELECT 1 AS id_usuario, email AS correo
    FROM alumnos
    WHERE email IS NOT NULL AND LOWER(TRIM(email)) = LOWER(TRIM(?))
    UNION ALL
    SELECT id_usuario, correo
    FROM usuarios
    WHERE LOWER(TRIM(correo)) = LOWER(TRIM(?))
       OR LOWER(TRIM(usuario)) = LOWER(TRIM(?))
    LIMIT 1;
  `;
  const valores : unknown[] = [email, email, email];

  return await buscarExistenteEntidad({
        slqEntidad : sql,
        valores : valores,
        entidad : "USUARIO_CORREO"
  });

};



export const verificarCorreoExistente2 = async (email: string, dniActual?: number | string)
: Promise<TipadoData<{ dni_alumno: number, email: string }>> => {

  const sql: string = `
    SELECT dni_alumno, email 
    FROM alumnos 
    WHERE email = ? AND (? IS NULL OR dni_alumno != ?);
  `;  
  
  const valores: unknown[] = [email, dniActual ?? null, dniActual ?? null];

  return await buscarExistenteEntidad({
        slqEntidad: sql,
        valores: valores,
        entidad: "USUARIO_CORREO"
  });
};


const MAX_INTENTOS_DNI_INTERNO = 10;

/** Genera un candidato aleatorio de nueve dígitos para un alta sin DNI. */
const generarDniInternoAleatorio = (): string =>
    String(Math.floor(100000000 + Math.random() * 900000000));

/** Inserta un alumno y reintenta con otro DNI interno si la clave primaria ya está ocupada. */
const insertarAlumnoConDniInterno = async (
    conn: any,
    dniInicial: string | undefined,
    esDniInterno: boolean,
    insertar: (dni: string) => Promise<void>
): Promise<string> => {
    const maxIntentos = esDniInterno ? MAX_INTENTOS_DNI_INTERNO : 1;

    for (let intento = 0; intento < maxIntentos; intento++) {
        const dniCandidato = esDniInterno && (!dniInicial || intento > 0)
            ? generarDniInternoAleatorio()
            : dniInicial;
        if (!dniCandidato) throw new Error("DNI_INTERNO_NO_DISPONIBLE");

        if (esDniInterno) {
            const [alumnosExistentes]: any = await conn.execute(
                `SELECT dni_alumno FROM alumnos WHERE dni_alumno = ? FOR UPDATE;`,
                [dniCandidato]
            );
            if (alumnosExistentes.length > 0) continue;
        }

        try {
            await insertar(dniCandidato);
            return dniCandidato;
        } catch (error: any) {
            const mensajeError = String(error.sqlMessage ?? error.message ?? "");
            const colisionClavePrimaria = error.code === "ER_DUP_ENTRY" && /PRIMARY/i.test(mensajeError);
            if (!esDniInterno || !colisionClavePrimaria) throw error;
            if (intento === maxIntentos - 1) throw new Error("DNI_INTERNO_NO_DISPONIBLE");
        }
    }

    throw new Error("DNI_INTERNO_NO_DISPONIBLE");
};


/** Registra el alumno y su cuenta, rechazando correos ya asociados antes de insertar. */
export const altaAlumnoTransaccion = async (data: AlumnosTransaccionInputs, dniInterno = false) => {
    if (data.es_menor) {
        const datos = CrearAlumnoTreansaccionSchema.parse(data);
        return await iudEntidadTransaction(async (conn) => {
            let dniAlumno = datos.dni;
            if (dniAlumno) {
                const [alumnoExistente]: any = await conn.execute(
                    `SELECT dni_alumno FROM alumnos WHERE dni_alumno = ? FOR UPDATE;`,
                    [dniAlumno]
                );
                if (alumnoExistente.length > 0) throw new Error("ALUMNO_YA_REGISTRADO");
            }

            const tutor = await altaTutorTransaccion(conn, datos.tutor!, datos.id_escuela);

            let pinAsistencia = "";
            for (let intento = 0; intento < 100; intento++) {
                const candidato = String(Math.floor(1000 + Math.random() * 9000));
                const [pinRows]: any = await conn.execute(
                    `SELECT a.pin_asistencia FROM alumnos a
                     INNER JOIN alumnos_en_escuela aee ON a.dni_alumno = aee.dni_alumno
                     WHERE a.pin_asistencia = ? AND aee.id_escuela = ? FOR UPDATE;`,
                    [candidato, datos.id_escuela]
                );
                if (pinRows.length === 0) {
                    pinAsistencia = candidato;
                    break;
                }
            }
            if (!pinAsistencia) throw new Error("PIN_ASISTENCIA_NO_DISPONIBLE");

            dniAlumno = await insertarAlumnoConDniInterno(
                conn,
                dniAlumno,
                !datos.dni,
                async (dniCandidato) => {
                    await conn.execute(
                        `INSERT INTO alumnos
                            (dni_alumno, nombre, apellido, email, numero_celular, pin_asistencia, es_menor)
                         VALUES (?, ?, ?, ?, ?, ?, 1);`,
                        [dniCandidato, datos.nombre, datos.apellido, datos.email ?? null, datos.celular ?? null, pinAsistencia]
                    );
                }
            );
            await conn.execute(
                `INSERT INTO alumnos_en_escuela (dni_alumno, id_escuela, fecha_alta_escuela)
                 VALUES (?, ?, ?);`,
                [dniAlumno, datos.id_escuela, new Date()]
            );
            await vincularAlumno(
                conn,
                tutor.id_tutor,
                dniAlumno,
                datos.tutor!.relacion_con_alumno
            );

            return {
                id_usuario: tutor.id_usuario,
                dni: dniAlumno,
                email: datos.email ?? null,
                es_menor: true,
                email_tutor: datos.tutor!.email,
                nombre_tutor: datos.tutor!.nombre,
                apellido_tutor: datos.tutor!.apellido,
                dni_tutor: tutor.dni_tutor,
                contrasenaTemporal: tutor.contrasenaTemporal,
                pin_asistencia: pinAsistencia
            };
        });
    }

    return await iudEntidadTransaction(async (conn) => {
        const [correoExistente]: any = await conn.execute(
            `SELECT 1 FROM alumnos
             WHERE email IS NOT NULL AND LOWER(TRIM(email)) = LOWER(TRIM(?))
             UNION ALL
             SELECT 1 FROM usuarios
             WHERE LOWER(TRIM(correo)) = LOWER(TRIM(?))
                OR LOWER(TRIM(usuario)) = LOWER(TRIM(?))
             LIMIT 1;`,
            [data.email, data.email, data.email]
        );
        if (correoExistente.length > 0) throw new Error("CORREO_EXISTENTE");

        
        // 1. "Magia": Generar contraseña aleatoria de 6 dígitos
        const contrasenaPlano = Math.floor(100000 + Math.random() * 900000).toString();
        
        // 2. Hashear la contraseña generada
        const hashedPassword = await bcrypt.hash(contrasenaPlano, 10);

        // 3. Insertar en la tabla 'usuarios'
        const sqlUsuario = `
            INSERT INTO usuarios (usuario, contrasena, nombre, apellido, celular, rol, correo, estado, id_escuela)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
        `;
        
        const [resUsuario]: any = await conn.execute(sqlUsuario, [
            data.usuario || data.email, 
            hashedPassword, // Contraseña ya hasheada
            data.nombre,
            data.apellido,
            data.celular,
            data.rol || 'alumno',
            data.email,
            data.estado || 'activos',
            data.id_escuela
        ]);

        const idUsuarioGenerado = resUsuario.insertId;

        // 4. Generar PIN de asistencia de 4 dígitos único para esta escuela
        let pinAsistencia: string;
        do {
            pinAsistencia = Math.floor(1000 + Math.random() * 9000).toString();
            // Verificar que el PIN no esté en uso en esta escuela
            const [pinRows]: any = await conn.execute(
                `SELECT a.pin_asistencia FROM alumnos a
                 INNER JOIN alumnos_en_escuela aee ON a.dni_alumno = aee.dni_alumno
                 WHERE a.pin_asistencia = ? AND aee.id_escuela = ?`,
                [pinAsistencia, data.id_escuela]
            );
            if (pinRows.length === 0) break;
        } while (true);

        // 5. Insertar en la tabla 'alumnos' (Entidad global) con PIN
        const sqlAlumno = `
            INSERT INTO alumnos (dni_alumno, nombre, apellido, email, numero_celular, pin_asistencia)
            VALUES (?, ?, ?, ?, ?, ?);
        `;

        const dniAlumno = await insertarAlumnoConDniInterno(
            conn,
            data.dni,
            dniInterno,
            async (dniCandidato) => {
                await conn.execute(sqlAlumno, [
                    dniCandidato,
                    data.nombre,
                    data.apellido,
                    data.email,
                    data.celular,
                    pinAsistencia
                ]);
            }
        );

        // 5. Insertar en la tabla de relación 'alumnos_en_escuela'
        const sqlRelacionEscuela = `
            INSERT INTO alumnos_en_escuela (dni_alumno, id_escuela, fecha_alta_escuela) 
            VALUES (?, ?, ?);
        `;

        // Generamos la fecha actual para el alta en esta escuela específica
        const fechaActual = new Date();

        await conn.execute(sqlRelacionEscuela, [
            dniAlumno,
            data.id_escuela,
            fechaActual
        ]);

        // Retornamos los datos necesarios para el controlador (incluyendo la contraseña y PIN para el correo)
        return {
            id_usuario: idUsuarioGenerado,
            dni: dniAlumno,
            email: data.email,
            contrasenaTemporal: contrasenaPlano,
            pin_asistencia: pinAsistencia
        };
    });
};


export const modAlumnoTransaccion = async (data: ModificarAlumnoInputs) => {
    if (data.es_menor) {
        return await iudEntidadTransaction(async (conn) => {
            const [alumnoRows]: any = await conn.execute(
                `SELECT dni_alumno FROM alumnos WHERE dni_alumno = ? FOR UPDATE;`,
                [data.dni]
            );
            if (!alumnoRows[0]) throw new Error("ALUMNO_NO_EXISTE");

            const [tutorRows]: any = await conn.execute(
                `SELECT t.id_tutor FROM tutores t
                 INNER JOIN tutor_alumno ta ON t.id_tutor = ta.id_tutor
                 WHERE ta.dni_alumno = ? LIMIT 1 FOR UPDATE;`,
                [data.dni]
            );
            if (!tutorRows[0]) throw new Error("ALUMNO_SIN_TUTOR");

            await conn.execute(
                `UPDATE alumnos SET nombre = ?, apellido = ?, email = ?, numero_celular = ?, es_menor = 1
                 WHERE dni_alumno = ?;`,
                [data.nombre, data.apellido, data.email ?? null, data.celular ?? null, data.dni]
            );
            if (data.tutor) {
                await conn.execute(
                    `UPDATE tutores SET nombre = ?, apellido = ?, email = ?, numero_celular = ?
                     WHERE id_tutor = ?;`,
                    [data.tutor.nombre, data.tutor.apellido, data.tutor.email, data.tutor.celular ?? null, tutorRows[0].id_tutor]
                );
                await conn.execute(
                    `UPDATE tutor_alumno SET relacion_con_alumno = ?
                     WHERE id_tutor = ? AND dni_alumno = ?;`,
                    [data.tutor.relacion_con_alumno, tutorRows[0].id_tutor, data.dni]
                );
            }

            return { code: "TRANSACCION_OK", dni: data.dni, es_menor: true };
        });
    }

    return await iudEntidadTransaction(async (conn) => {

        // 1. Buscamos el correo viejo que tiene actualmente en la BD usando el DNI
        const [alumnoRows]: any = await conn.execute(
            `SELECT email FROM alumnos WHERE dni_alumno = ?;`,
            [data.dni]
        );
        const correoViejo = alumnoRows[0]?.email;

        // 2. Con ese correo viejo, buscamos su id_usuario real en la tabla usuarios
        const [userRows]: any = await conn.execute(
            `SELECT id_usuario FROM usuarios WHERE correo = ? OR usuario = ?;`,
            [correoViejo, correoViejo]
        );
        const idUsuario = userRows[0]?.id_usuario;

        if (!idUsuario) {
            throw new Error(`No se encontró el id_usuario asociado para el alumno DNI ${data.dni}`);
        }

        // 3. Actualizar los datos personales en la tabla 'alumnos'
        const sqlAlumno = `
            UPDATE alumnos 
            SET nombre = ?, apellido = ?, email = ?, numero_celular = ?
            WHERE dni_alumno = ?;
        `;
        
        await conn.execute(sqlAlumno, [
            data.nombre,
            data.apellido,
            data.email,
            data.celular ?? null,
            data.dni
        ]);

        // 4. Actualizar la tabla 'usuarios' usando la clave primaria (id_usuario)
        const sqlUsuario = `
            UPDATE usuarios 
            SET nombre = ?, apellido = ?, celular = ?, correo = ?, usuario = ?
            WHERE id_usuario = ?;
        `;
        
        await conn.execute(sqlUsuario, [
            data.nombre,
            data.apellido,
            data.celular ?? null,
            data.email, // Nuevo correo
            data.email, // Nuevo usuario (para que coincida con el correo nuevo)
            idUsuario   // La clave primaria segura
        ]);

        return {
            code: "TRANSACCION_OK"
        };
    });
};

/**
 * Actualiza el hash de una contraseña temporal para una cuenta con rol alumno.
 *
 * @async
 * @function actualizarContrasenaTemporal
 * @param {number} id_usuario - ID de la cuenta que se debe actualizar.
 * @param {string} contrasena - Nueva contraseña temporal en texto plano, hasheada antes del UPDATE.
 * @returns {Promise<TipadoData<{ id_usuario: number }>>} Resultado de la actualización, sin exponer la contraseña.
 */
const actualizarContrasenaTemporal = async (
    id_usuario: number,
    contrasena: string
): Promise<TipadoData<{ id_usuario: number }>> => {
    const hashedPassword = await bcrypt.hash(contrasena, 10);
    return await iudEntidad({
        slqEntidad: `UPDATE usuarios SET contrasena = ? WHERE id_usuario = ? AND rol = 'alumno';`,
        valores: [hashedPassword, id_usuario],
        entidad: "USUARIOS",
        metodo: "MODIFICAR",
        datosRetorno: { id_usuario }
    });
};

export const  method = {
    verAlumnoExistente : tryCatchDatos( verAlumnoExistente ),
    verAlumnoEsMenor : tryCatchDatos(verAlumnoEsMenor),
    verAlumnoExistentePorEmail : tryCatchDatos( verAlumnoExistentePorEmail ),
    consultarAlumnoCuentaPorEmail: tryCatchDatos(consultarAlumnoCuentaPorEmail),
    vincularAlumnoExistente: tryCatchDatos(vincularAlumnoExistenteTransaccion),
    verAlumnoEscuelaExistente : tryCatchDatos( verAlumnoEscuelaExistente ),
    registarAlumno :    tryCatchDatos( registarAlumno , "Alumno" ),
    registroAlumnoEscuela : tryCatchDatos ( registroAlumnoEscuela, "Inscripcion" , "femenino"),
    modAlumno      :    tryCatchDatos( modAlumno ),
    eliminarAlumno :    tryCatchDatos ( eliminarAlumno),
    listaAlumnos   :    tryCatchDatos( listaAlumnos ),
    listadoSinPaginacion : tryCatchDatos( listadoSinPaginacion),
    verificarCorreoExistente : tryCatchDatos( verificarCorreoExistente),
    verificarCorreoExistente2 : tryCatchDatos( verificarCorreoExistente2),
    altaAlumnoTransaccion : tryCatchDatos( altaAlumnoTransaccion),
    modAlumnoTransaccion : tryCatchDatos( modAlumnoTransaccion),
    actualizarContrasenaTemporal: tryCatchDatos(actualizarContrasenaTemporal),
};