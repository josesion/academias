// ──────────────────────────────────────────────────────────────
// Sección de Hooks
// ──────────────────────────────────────────────────────────────
import { tryCatchDatos } from "../utils/tryCatchBD";
//import { iudEntidad } from "../hooks/iudEntidad";
import { buscarExistenteEntidad } from "../hooks/buscarExistenteEntidad";
import { listarEntidadSinPaginacion } from "../hooks/funcionListarSinPag";
import { listarEntidad } from "../hooks/funcionListar";
import { iudEntidadTransaction } from "../hooks/iudEntidadTRansaccion";
import pool from "../bd";
// ──────────────────────────────────────────────────────────────
// Sección de Tipados
// ──────────────────────────────────────────────────────────────
import { TipadoData } from "../tipados/tipado.data"; 
import { ResultadoClaseEnCruso, ResultadoClaseProxima, } from "../tipados/asistencia.tipado";

import { VerificarInscripcionInput } from "../squemas/inscripciones";
import { AsistenciaInputs, ClasesActualInputs, ClasesProximaInputs, InfoAlumnoInputs, HorarioManualInputs, ListadoAsistenciasInputs, HorariosAsistenciaInputs } from "../squemas/asistencias";
import { InfoAlumnoResult } from "../tipados/asistencia.tipado";


const vencerInscripciones = async () => {
  const sql = `
    UPDATE inscripciones
    SET estado = 'vencidos'
    WHERE id_inscripcion > 0
    AND estado = 'activos'
    AND fecha_fin < CURDATE();
  `;

  await pool.execute(sql);
};

/**
 * Verifica si una inscripción existe y se encuentra en el estado esperado.
 *
 * Esta función consulta la tabla `inscripciones` para validar que:
 * - La inscripción exista
 * - Corresponda al alumno indicado (por DNI o por PIN)
 * - Pertenezca a la escuela indicada
 * - Se encuentre en el estado esperado (ej: 'activos')
 *
 * Se utiliza principalmente como **paso previo** antes de registrar una asistencia,
 * para evitar operar sobre inscripciones vencidas o inexistentes.
 *
 * @param {VerificarInscripcionInput} data
 * Objeto con los datos necesarios para verificar la inscripción.
 * @param {number} data.id_inscripcion - ID de la inscripción.
 * @param {number} [data.dni_alumno] - DNI del alumno (opcional si se pasa PIN).
 * @param {string} [data.pin_asistencia] - PIN de 4 dígitos del alumno (opcional si se pasa DNI).
 * @param {number} data.id_escuela - ID de la escuela.
 * @param {string} data.estado - Estado esperado de la inscripción (ej: 'activos').
 *
 * @returns {Promise<TipadoData<number>>}
 * Retorna un objeto tipado con el resultado de la verificación.
 *
 * @returns.code INSCRIPCION_EXISTE - La inscripción existe y cumple las condiciones.
 * @returns.code INSCRIPCION_NO_EXISTE - La inscripción no existe o no cumple las condiciones.
 *
 * @remarks
 * - Internamente utiliza `buscarExistenteEntidad`.
 * - El `SELECT 1` se usa solo como verificación de existencia.
 * - No retorna datos de la inscripción, solo confirma su existencia.
 * - Si se pasa `pin_asistencia`, se busca al alumno en la tabla `alumnos` para obtener el DNI.
 */

const estadoInscripcion =async ( data : VerificarInscripcionInput) 
: Promise<TipadoData<number>> =>{
    const { id_inscripcion, dni_alumno, pin_asistencia, id_escuela, estado } = data;

    // Si se pasa PIN, buscar el DNI del alumno primero
    let dniResuelto = dni_alumno;
    if (pin_asistencia && !dni_alumno) {
        const [rows] = (await pool.execute(
            "SELECT dni_alumno FROM alumnos WHERE pin_asistencia = ? LIMIT 1",
            [pin_asistencia]
        )) as [{ dni_alumno: number }[], unknown];
        if (!rows.length) {
            return {
                error: true,
                message: "No se encontró un alumno con ese PIN",
                code: "INSCRIPCION_NO_EXISTE"
            };
        }
        dniResuelto = rows[0].dni_alumno;
    }

    if (dniResuelto === undefined) {
        return {
            error: true,
            message: "Se requiere dni_alumno o pin_asistencia",
            code: "INSCRIPCION_NO_EXISTE"
        };
    }

    const sql : string = `SELECT 1
                            FROM inscripciones
                            WHERE id_inscripcion = ?
                            AND dni_alumno = ?
                            AND id_escuela = ?
                            AND estado = ?
                          LIMIT 1;`;

   const valores : unknown[] = [ id_inscripcion , dniResuelto, id_escuela, estado];                       
   return await buscarExistenteEntidad<number>({
       slqEntidad : sql,
       valores, 
       entidad : "inscripcion"
   }); 
};

/**
 * Verifica si un alumno ya registró asistencia en un horario específico
 * en el día actual.
 *
 * Esta función se utiliza para **evitar doble asistencia** del mismo alumno
 * en una misma clase y fecha.
 *
 * La validación se realiza sobre:
 * - La inscripción
 * - El horario de la clase
 * - La fecha actual (CURDATE)
 *
 * Si existe un registro, significa que el alumno **ya se encuentra en clase**
 * o ya marcó asistencia previamente.
 *
 * @param {number} id_inscripcion - ID de la inscripción del alumno.
 * @param {number} id_horario_clase - ID del horario de la clase.
 *
 * @returns {Promise<TipadoData<number>>}
 * Retorna un objeto tipado con el resultado de la verificación.
 *
 * @returns.code ASISTENCIA_EXISTE - Ya existe una asistencia registrada para hoy.
 * @returns.code ASISTENCIA_NO_EXISTE - No hay asistencia registrada para hoy.
 *
 * @remarks
 * - Internamente utiliza `buscarExistenteEntidad`.
 * - El `SELECT 1` se usa únicamente para validar existencia.
 * - La validación por `CURDATE()` asegura que solo se controle el día actual.
 * - Esta función debe ejecutarse **antes** de intentar insertar una asistencia.
 */
const dobleAsitencia = async(
    id_inscripcion : number,
    id_horario_clase: number,
    rubro_escuela?: string | null
)
: Promise<TipadoData<number>> =>{
    const columnaHorario = rubro_escuela === "gym" ? "id_horario_gym" : "id_horario_clase";
    const sql : string =`SELECT 1
                        FROM asistencias
                        WHERE id_inscripcion = ?
                        AND ${columnaHorario} = ?
                        AND fecha = CURDATE()
                        LIMIT 1;`; 
    const valores : unknown[]  = [ id_inscripcion , id_horario_clase];
    return await buscarExistenteEntidad<number>({
        slqEntidad : sql,
        valores ,
        entidad : "asistencia"
    });
};

/**
 * Verifica si un alumno ya registró asistencia en un horario que se solapa
 * en tiempo con el horario que intenta elegir, aunque sea en otra sala.
 *
 * La función consulta las asistencias de hoy del alumno y verifica si alguna
 * de ellas tiene un horario cuyo rango de tiempo (hora_inicio - hora_fin)
 * se solape con el horario que quiere elegir.
 *
 * Dos horarios se solapan si:
 * - El hora_inicio del nuevo horario es menor que el hora_fin del horario existente
 * - Y el hora_fin del nuevo horario es mayor que el hora_inicio del horario existente
 *
 * @param {number} id_inscripcion - ID de la inscripción del alumno.
 * @param {number} id_horario_clase - ID del horario de la clase que quiere elegir.
 *
 * @returns {Promise<TipadoData<number>>}
 * Retorna un objeto tipado con el resultado de la verificación.
 *
 * @returns.code ASISTENCIA_EXISTE - Ya existe una asistencia en un horario solapado.
 * @returns.code ASISTENCIA_NO_EXISTE - No hay asistencia en horario solapado.
 *
 * @remarks
 * - Esta validación impide que un alumno asista a dos clases al mismo tiempo
 *   aunque sean en salas distintas.
 * - Se usa SELECT 1 únicamente para validar existencia.
 * - La validación por CURDATE() asegura que solo se controle el día actual.
 */
const solapamientoHorario = async(
    id_inscripcion : number,
    id_horario_clase: number,
    rubro_escuela?: string | null
)
: Promise<TipadoData<number>> =>{
    const tablaHorarios = rubro_escuela === "gym" ? "horarios_gym" : "horarios_clases";
    const columnaHorario = rubro_escuela === "gym" ? "id_horario_gym" : "id_horario_clase";
    const sql : string = `
        SELECT 1
        FROM asistencias a
        INNER JOIN ${tablaHorarios} h_existente
            ON a.${columnaHorario} = h_existente.id
        INNER JOIN ${tablaHorarios} h_nuevo
            ON h_nuevo.id = ?
            AND h_nuevo.id_escuela = h_existente.id_escuela
        WHERE a.id_inscripcion = ?
        AND a.fecha = CURDATE()
        AND CAST(h_nuevo.hora_inicio AS TIME) < CAST(h_existente.hora_fin AS TIME)
        AND CAST(h_nuevo.hora_fin AS TIME) > CAST(h_existente.hora_inicio AS TIME)
        LIMIT 1;
    `;
    const valores : unknown[] = [ id_horario_clase, id_inscripcion ];
    return await buscarExistenteEntidad<number>({
        slqEntidad : sql,
        valores,
        entidad : "asistencia"
    });
};

/**
 * Verifica si un horario de clase se encuentra dentro de la ventana
 * de tiempo permitida para registrar asistencia.
 *
 * La ventana válida se calcula en base a la hora de inicio del horario:
 * - Desde 15 minutos antes del inicio de la clase
 * - Hasta 30 minutos después del inicio de la clase
 *
 * Si la hora actual (`NOW()`) se encuentra dentro de ese rango,
 * la función considera que el horario es válido para marcar asistencia.
 *
 * @param {number} id_horario_clase - ID del horario de clase a validar.
 *
 * @returns {Promise<TipadoData<number>>}
 * Retorna un objeto tipado indicando si el horario es válido o no.
 *
 * @returns.code HORARIO_EXISTE - El horario existe y está dentro de la ventana permitida.
 * @returns.code HORARIO_NO_EXISTE - El horario no existe o está fuera de la ventana horaria.
 *
 * @remarks
 * - La validación se realiza completamente en base de datos.
 * - Se utiliza `SELECT 1` únicamente para comprobar existencia.
 * - `hora_inicio` se castea a TIME para poder construir un TIMESTAMP con la fecha actual.
 * - `DATE_SUB` y `DATE_ADD` definen el margen de tolerancia alrededor del horario.
 * - Si no se devuelve ninguna fila, se interpreta como fuera de la ventana permitida.
 *
 * @example
 * // Ejemplo conceptual de ventana:
 * // Clase a las 21:00
 * // Ventana válida: 20:45 → 21:30
 */
const ventanaAsistencia = async(
    id_horario_clase : number,
    rubro_escuela?: string | null
)
: Promise<TipadoData<number>> =>{
    const tablaHorarios = rubro_escuela === "gym" ? "horarios_gym" : "horarios_clases";
    const sql : string = `SELECT 1
                            FROM ${tablaHorarios}
                            WHERE id = ?
                            AND NOW() BETWEEN
                            DATE_SUB(
                                TIMESTAMP(CURDATE(), CAST(hora_inicio AS TIME)),
                                INTERVAL 15 MINUTE
                            )
                            AND
                            DATE_ADD(
                                TIMESTAMP(CURDATE(), CAST(hora_inicio AS TIME)),
                                INTERVAL 30 MINUTE
                            )
                            LIMIT 1;`;
    const valores : unknown[] = [id_horario_clase];
    return await buscarExistenteEntidad({
        slqEntidad : sql ,
        valores ,
        entidad : "horario"
    });  
};

/**
 * Registra una asistencia para un alumno en una clase específica y
 * actualiza el estado de la inscripción si corresponde.
 *
 * Esta operación se ejecuta dentro de una transacción para garantizar
 * la integridad de los datos.
 *
 * Flujo interno:
 * 1. Lee la **foto del horario** (spec 048): nivel, tipo, sala, profesor, día y horas.
 * 2. Inserta la asistencia del alumno para el día actual (CURDATE) junto con esa foto.
 * 3. Calcula la cantidad de clases restantes de la inscripción.
 * 4. Si las clases restantes llegan a 0 o menos, marca la inscripción como "vencidos".
 * 5. Confirma la transacción si todo sale bien, o hace rollback ante cualquier error.
 *
 * Foto del horario (spec 048):
 * - Se guarda en las columnas de snapshot de `asistencias`: `id_nivel`,
 *   `id_tipo_clase`, `dni_profesor`, `dia_semana`, `hora_inicio`, `hora_fin`,
 *   `nombre_profesor`, `nivel`, `tipo_clase`, `id_sala` y `sala`.
 * - Sale de `horarios_clases` (ids, dni del profesor, día y horas normalizadas con
 *   `TIME()`) más los textos de `profesores` (`nombre` + `apellido`), `niveles`
 *   (`nivel`), `tipo_clase` (`tipo`) y `salas` (`nombre`).
 * - Es **inmutable**: editar o renombrar el horario, el nivel, el tipo, la sala
 *   o el profesor después del alta **no** cambia el histórico de la asistencia.
 * - Se lee con la **misma conexión de la transacción** y filtrando por
 *   `id_escuela` (aislamiento multi-tenant: un horario de otra escuela equivale
 *   a inexistente).
 *
 * @throws Lanza si el horario no existe en esa escuela (o no tiene foto que
 *   devolver): `iudEntidadTransaction` hace rollback y se responde
 *   `TRANSACCION_FALLIDA` (los servicios ya manejan ese código).
 *
 * @param {VerificarInscripcionInput} verificacion
 * Datos necesarios para validar la inscripción activa del alumno.
 * Incluye:
 * - id_escuela
 * - dni_alumno
 * - id_inscripcion
 *
 * @param {AsistenciaInputs} asistencia
 * Datos propios de la asistencia a registrar.
 * Incluye:
 * - id_horario_clase
 *
 * @returns {Promise<TipadoData<{ idAsistencia: number, clasesRestantes: number }>>}
 * Retorna un objeto tipado con el resultado de la operación.
 *
 * @returns.code TRANSACCION_OK
 * La asistencia fue registrada correctamente.
 * Se devuelve:
 * - idAsistencia: ID generado de la asistencia
 * - clasesRestantes: cantidad de clases disponibles luego del registro
 *
 * @returns.code TRANSACCION_FALLIDA
 * Ocurrió un error durante la transacción y no se aplicaron cambios.
 *
 * @remarks
 * - La función asume que todas las validaciones previas ya fueron realizadas:
 *   - Inscripción existente y activa
 *   - No doble asistencia en el mismo día
 *   - Horario dentro de la ventana permitida
 * - La lógica de vencimiento de inscripción depende exclusivamente
 *   del cálculo de clases restantes.
 * - El uso de transacciones evita estados inconsistentes ante errores intermedios.
 * - Si el horario desapareciera entre las validaciones y el alta, la foto no se
 *   puede armar: se corta con `TRANSACCION_FALLIDA` en vez de guardar una
 *   asistencia sin foto.
 *
 * @example
 * // Resultado exitoso
 * {
 *   error: false,
 *   message: "Asistencia registrada correctamente",
 *   data: {
 *     idAsistencia: 123,
 *     clasesRestantes: 5
 *   },
 *   code: "TRANSACCION_OK"
 * }
 */
const asistenciaAlta = async(
    verificacion : VerificarInscripcionInput,
    asistencia : AsistenciaInputs,
    rubro_escuela?: string | null
)
: Promise<TipadoData<{idAsistencia : number, clasesRestantes : number}>>=>{

    const {id_escuela, dni_alumno, pin_asistencia, id_inscripcion} = verificacion;
    const { id_horario_clase} = asistencia;
    const esGym = rubro_escuela === "gym";

    // Si no se envió dni_alumno pero sí pin_asistencia, resolver el DNI desde la BD
    let dniParaGuardar = dni_alumno;
    if (!dniParaGuardar && pin_asistencia) {
        const [rows] = (await pool.execute(
            "SELECT dni_alumno FROM alumnos WHERE pin_asistencia = ? LIMIT 1",
            [pin_asistencia]
        )) as [{ dni_alumno: number }[], unknown];
        if (rows.length && rows[0].dni_alumno != null) {
            dniParaGuardar = rows[0].dni_alumno;
        }
    }

    if (dniParaGuardar === undefined || dniParaGuardar === null) {
        return {
            error: true,
            message: "No se pudo determinar el DNI del alumno",
            code: "TRANSACCION_FALLIDA"
        };
    }

    // Foto del horario (spec 048): lo que el horario dice HOY, para congelarlo
    // en la asistencia. Los textos quedan copiados, no referenciados.
    const sqlFotoHorario : string = esGym
        ? `SELECT
                NULL AS id_nivel,
                hg.id_tipo_clase,
                hg.dni_profesor,
                hg.dia_semana,
                TIME(hg.hora_inicio) AS hora_inicio,
                TIME(hg.hora_fin) AS hora_fin,
                NULLIF(TRIM(CONCAT(IFNULL(p.nombre, ''), ' ', IFNULL(p.apellido, ''))), '') AS nombre_profesor,
                NULL AS nivel,
                tc.tipo AS tipo_clase,
                hg.id_sala,
                s.nombre AS sala
            FROM horarios_gym hg
            LEFT JOIN profesores p ON p.dni = hg.dni_profesor
            LEFT JOIN tipo_clase tc ON tc.id = hg.id_tipo_clase
            LEFT JOIN salas s ON s.id = hg.id_sala AND s.id_escuela = hg.id_escuela
            WHERE hg.id = ?
              AND hg.id_escuela = ?
            LIMIT 1;`
        : `SELECT
                hc.id_nivel,
                hc.id_tipo_clase,
                hc.dni_profesor,
                hc.dia_semana,
                TIME(hc.hora_inicio) AS hora_inicio,
                TIME(hc.hora_fin) AS hora_fin,
                NULLIF(TRIM(CONCAT(IFNULL(p.nombre, ''), ' ', IFNULL(p.apellido, ''))), '') AS nombre_profesor,
                n.nivel,
                tc.tipo AS tipo_clase,
                hc.id_sala,
                s.nombre AS sala
            FROM horarios_clases hc
            LEFT JOIN profesores p ON p.dni = hc.dni_profesor
            LEFT JOIN niveles n ON n.id = hc.id_nivel
            LEFT JOIN tipo_clase tc ON tc.id = hc.id_tipo_clase
            LEFT JOIN salas s ON s.id = hc.id_sala AND s.id_escuela = hc.id_escuela
            WHERE hc.id = ?
              AND hc.id_escuela = ?
            LIMIT 1;`;

    const sqlInsertarAsistencia : string = `INSERT INTO asistencias (
                                                id_escuela,
                                                dni_alumno,
                                                id_inscripcion,
                                                id_horario_clase,
                                                id_horario_gym,
                                                id_nivel,
                                                id_tipo_clase,
                                                dni_profesor,
                                                dia_semana,
                                                hora_inicio,
                                                hora_fin,
                                                nombre_profesor,
                                                nivel,
                                                tipo_clase,
                                                id_sala,
                                                sala,
                                                fecha,
                                                estado
                                            )
                                            VALUES (
                                                ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE(), 'presente'
                                            );`;

    const sqlClasesRestantes : string = `SELECT
                                            i.id_inscripcion,
                                            (i.clases_asignadas_inscritas * i.meses_asignados_inscritos)
                                                - COUNT(a.id_asistencia) AS clases_restantes
                                            FROM inscripciones i
                                            LEFT JOIN asistencias a
                                            ON a.id_inscripcion = i.id_inscripcion
                                            AND a.estado = 'presente'
                                            WHERE i.id_inscripcion = ?
                                            GROUP BY i.id_inscripcion;`; 

    const sqlActualizarIncripcion : string = `UPDATE inscripciones 
                                                SET estado = 'vencidos'
                                                WHERE id_inscripcion = ?`;                                      

    const valoresFotoHorario : unknown[] = [id_horario_clase, id_escuela];
    const valoresClasesRestantes : unknown[] = [id_inscripcion];
    const valoresActualizarInscripcion : unknown[] = [id_inscripcion];

    const resultado = await iudEntidadTransaction(async(conn)=>{
        // se arma la foto del horario con la misma conexion de la transaccion
        const [resFoto] = await conn.execute(sqlFotoHorario, valoresFotoHorario);
        const foto = (resFoto as any[])[0];
        // sin horario en esta escuela no hay foto: rollback y TRANSACCION_FALLIDA
        if(!foto){
            throw new Error(`No se encontro el horario ${id_horario_clase} en la escuela ${id_escuela} para guardar la foto de la asistencia`);
        };
        // se da la asistencia con la foto incluida
        const valoresInsertarAsistencia : unknown[] = [
            id_escuela,
            dniParaGuardar,
            id_inscripcion,
            esGym ? null : id_horario_clase,
            esGym ? id_horario_clase : null,
            foto.id_nivel,
            foto.id_tipo_clase,
            foto.dni_profesor,
            foto.dia_semana,
            foto.hora_inicio,
            foto.hora_fin,
            foto.nombre_profesor,
            foto.nivel,
            foto.tipo_clase,
            foto.id_sala,
            foto.sala
        ];
        const [resAsistencia] = await conn.execute(sqlInsertarAsistencia,valoresInsertarAsistencia);   
        // se calcula la clases q qeunda
        const [resClas] = await conn.execute(sqlClasesRestantes,valoresClasesRestantes);
        const clasesRestantes = (resClas as any)[0]?.clases_restantes ?? 0;
        // si las clases es 0  acltualizo la insc para darla como vencida
        if(clasesRestantes <= 0){
           await conn.execute(sqlActualizarIncripcion, valoresActualizarInscripcion);
        };
        return{
            idAsistencia :(resAsistencia as any).insertId,
            clasesRestantes
        }
    } );

    if (resultado.code ===  "TRANSACCION_OK" ){
        return {
            error : false,
            message : "Asistencia registrada correctamente",
            data : resultado.data,
            code : "TRANSACCION_OK"
        };
    };


    if (resultado.code ===  "TRANSACCION_FALLIDA" ){
        return {
            error : true,
            message : "No se pudo completar la transacción que registra la asistencia.",
            code : "TRANSACCION_FALLIDA"
        };
    };

    return {
            error : true,
            message : "Error en el servidor, Asistencia por Qr",
            code : "ERROR_SERVIDOR"
    };

};

/**
 * Obtiene la clase que se encuentra actualmente en curso para una escuela.
 *
 * La función consulta los horarios de clases y determina si existe una clase
 * activa en este momento, considerando:
 * - Escuela
 * - Estado del horario
 * - Día de la semana
 * - Rango horario actual
 *
 * Soporta correctamente:
 * - Rangos normales (ej: 09:00 → 11:00)
 * - Rangos que cruzan la medianoche (ej: 23:00 → 01:00)
 *
 * La comparación horaria se realiza contra la hora actual del servidor (`NOW()`).
 *
 * @param data - Datos necesarios para la verificación de clase en curso.
 * @param data.id_escuela - Identificador de la escuela.
 * @param data.estado - Estado del horario (ej: activo/inactivo).
 * @param data.dia - Día de la semana en texto (ej: "lunes", "martes").
 *
 * @returns Promesa con un objeto `TipadoData` que contiene:
 * - `data`: Información de la clase en curso si existe.
 * - `code`: Código de resultado de la consulta.
 * - `message`: Mensaje descriptivo del resultado.
 *
 * @example
 * ```ts
 * const resultado = await clase_en_curso({
 *   id_escuela: 3,
 *   estado: "activo",
 *   dia: "lunes"
 * });
 *
 * if (resultado.code === "CLASE_EN_CURSO_EXISTE") {
 *   console.log(resultado.data);
 * }
 * ```
 */
const clase_en_curso = async( data : ClasesActualInputs) 
: Promise<TipadoData<ResultadoClaseEnCruso[]>> =>{
    const { id_escuela , estado, dia } = data ;
    const tablaHorarios = data.rubro_escuela === "gym" ? "horarios_gym" : "horarios_clases";
    const joinTipoClase = data.rubro_escuela === "gym"
        ? "LEFT JOIN tipo_clase tc ON tc.id = hc.id_tipo_clase"
        : "INNER JOIN tipo_clase tc ON tc.id = hc.id_tipo_clase";
    const nombreClase = data.rubro_escuela === "gym"
        ? "COALESCE(tc.tipo, 'Sin tipo')"
        : "tc.tipo";
    const sql : string = `SELECT 
                                hc.id AS id_horario_en_clase,
                                hc.hora_inicio,
                                hc.hora_fin,
                                ${nombreClase} AS nombre_clase,
                                COALESCE(s.nombre, 'Sin sala') AS sala
                            FROM ${tablaHorarios} hc
                            ${joinTipoClase}
                            LEFT JOIN salas s ON s.id = hc.id_sala
                            WHERE
                                hc.id_escuela = ?
                                AND hc.estado = ?
                                AND hc.vigente = 1
                                AND hc.dia_semana = ?
                                AND (
                                    -- CASO A: rango normal (ej: 09:00 a 11:00)
                                    (
                                        hc.hora_inicio < hc.hora_fin
                                        AND CAST(NOW() AS TIME)
                                            BETWEEN CAST(hc.hora_inicio AS TIME)
                                            AND CAST(hc.hora_fin AS TIME)
                                    )
                                    OR
                                    -- CASO B: cruza medianoche (ej: 23:00 a 01:00)
                                    (
                                        hc.hora_inicio > hc.hora_fin
                                        AND (
                                            CAST(NOW() AS TIME) >= CAST(hc.hora_inicio AS TIME)
                                            OR CAST(NOW() AS TIME) <= CAST(hc.hora_fin AS TIME)
                                        )
                                    )
                                )
                            ORDER BY hc.hora_inicio ASC;
`;
    const valores : unknown[] = [id_escuela , estado , dia];
    return await listarEntidadSinPaginacion<ResultadoClaseEnCruso>({
        slqListado : sql,
        valores,
        entidad : "clase_en_curso",
        estado : "en el dia"
    });
};

/**
 * Obtiene las próximas clases a dictarse para una escuela en el día actual.
 *
 * La función busca los siguientes horarios de clase cuya hora de inicio
 * sea posterior a la hora actual del servidor (`NOW()`), teniendo en cuenta:
 * - Escuela
 * - Estado del horario
 * - Vigencia
 * - Día de la semana
 *
 * El resultado devuelve solo las clases que comparten la hora de inicio
 * futura más cercana (puede haber múltiples en salas distintas).
 *
 *  Consideraciones:
 * - Solo evalúa clases del mismo día (`dia_semana`).
 * - No contempla clases que comiencen al día siguiente.
 *
 * @param data - Datos necesarios para la búsqueda de la próxima clase.
 * @param data.id_escuela - Identificador de la escuela.
 * @param data.estado - Estado del horario (ej: activo/inactivo).
 * @param data.dia - Día de la semana en texto (ej: "lunes", "martes").
 *
 * @returns Promesa con un objeto `TipadoData` que contiene:
 * - `data`: Array de próximas clases si existen.
 * - `code`: Código de resultado de la consulta.
 * - `message`: Mensaje descriptivo del resultado.
 *
 * @example
 * ```ts
 * const resultado = await clase_proxima_clase({
 *   id_escuela: 3,
 *   estado: "activo",
 *   dia: "lunes"
 * });
 *
 * if (resultado.code === "PROXIMA_CLASE_LISTED") {
 *   console.log(resultado.data);
 * }
 * ```
 */
const clase_proxima_clase = async( data : ClasesProximaInputs) 
: Promise<TipadoData<ResultadoClaseProxima[]>>  =>{
    const { id_escuela , estado, dia } = data ;  
    const tablaHorarios = data.rubro_escuela === "gym" ? "horarios_gym" : "horarios_clases";
    const joinTipoClase = data.rubro_escuela === "gym"
        ? "LEFT JOIN tipo_clase tc ON tc.id = hc.id_tipo_clase"
        : "INNER JOIN tipo_clase tc ON tc.id = hc.id_tipo_clase";
    const nombreClase = data.rubro_escuela === "gym"
        ? "COALESCE(tc.tipo, 'Sin tipo')"
        : "tc.tipo";
    const sql : string = `SELECT 
                            hc.id AS id_horario_prox_clase,
                            hc.hora_inicio,
                            hc.hora_fin,
                            ${nombreClase} AS nombre_clase,
                            COALESCE(s.nombre, 'Sin sala') AS sala
                        FROM ${tablaHorarios} hc
                        ${joinTipoClase}
                        LEFT JOIN salas s ON s.id = hc.id_sala
                        WHERE 
                            hc.id_escuela = ?
                            AND hc.estado = ?
                            AND hc.vigente = 1
                            AND hc.dia_semana = ?
                            AND CAST(hc.hora_inicio AS TIME) > CAST(NOW() AS TIME)
                            AND CAST(hc.hora_inicio AS TIME) = (
                                SELECT MIN(CAST(h2.hora_inicio AS TIME))
                                FROM ${tablaHorarios} h2
                                WHERE h2.id_escuela = ?
                                  AND h2.estado = ?
                                  AND h2.vigente = 1
                                  AND h2.dia_semana = ?
                                  AND CAST(h2.hora_inicio AS TIME) > CAST(NOW() AS TIME)
                            )
                        ORDER BY 
                            CAST(hc.hora_inicio AS TIME) ASC,
                            s.nombre ASC;`;

    const valores : unknown[] = [id_escuela, estado, dia, id_escuela, estado, dia];
    return await listarEntidadSinPaginacion<ResultadoClaseProxima>({
        slqListado : sql ,
        valores,
        entidad : "proxima_clase",
        estado : "en el dia"
    });
};




/**
 * Obtiene la información vigente de un alumno para una escuela.
 */
const infoAlumnoData = async ( data : InfoAlumnoInputs )
: Promise<TipadoData<InfoAlumnoResult>> => {
    const { id_escuela , dni_alumno } = data;
    const sql : string = `SELECT
                            i.id_inscripcion,
                            CONCAT(a.nombre, ' ', a.apellido) AS nombre_completo,
                            a.dni_alumno,
                            a.email AS email_alumno,
                            DATE_FORMAT(i.fecha_fin, '%Y-%m-%d') AS vencimiento,
                            i.estado,
                            COALESCE(pe.nombre_personalizado, p.descripcion_plan) AS plan,
                            ((i.clases_asignadas_inscritas * i.meses_asignados_inscritos) - COUNT(asist.id_asistencia)) AS clases_restantes
                        FROM inscripciones i
                        JOIN alumnos a ON i.dni_alumno = a.dni_alumno
                        JOIN planes_pago p ON i.id_plan = p.id_plan
                        LEFT JOIN planes_en_escuela pe ON (i.id_plan = pe.id_plan AND i.id_escuela = pe.id_escuela)
                        LEFT JOIN asistencias asist ON asist.id_inscripcion = i.id_inscripcion AND asist.estado = 'presente'
                        WHERE i.dni_alumno = ? AND i.id_escuela = ? AND i.estado = 'activos'
                        GROUP BY i.id_inscripcion
                        LIMIT 1;`;
    const valores : unknown[] = [ dni_alumno , id_escuela ];
    return await buscarExistenteEntidad<InfoAlumnoResult>({
        slqEntidad : sql,
        valores,
        entidad : "inscripcion"
    });
};

/**
 * Verifica si un horario de clase está **en curso** o comparte la hora de inicio
 * de **la próxima clase** (spec 043 · asistencia manual).
 *
 * A diferencia de `ventanaAsistencia` (que exige estar 15 min antes /
 * 30 min después del inicio), esta regla es la del kiosko en cuanto a
 * *qué clases* se pueden marcar: la de ahora o la próxima.
 *
 * @param data - Datos de la verificación.
 * @param data.id_escuela - Escuela del horario.
 * @param data.estado - Estado del horario ("activos").
 * @param data.dia - Día de la semana en texto.
 * @param data.id_horario_clase - Id del horario a validar.
 *
 * @returns {Promise<TipadoData<number>>} `HORARIO_EXISTE` si el horario está
 *   en curso o comparte la próxima hora; `HORARIO_NO_EXISTE` si no.
 */
const horarioEnCursoOProxima = async( data : HorarioManualInputs )
: Promise<TipadoData<number>> =>{
    const { id_escuela, estado, dia, id_horario_clase } = data;
    const tablaHorarios = data.rubro_escuela === "gym" ? "horarios_gym" : "horarios_clases";
    const sql : string = `SELECT hc.id
                            FROM ${tablaHorarios} hc
                            WHERE hc.id = ?
                            AND hc.id_escuela = ?
                            AND hc.estado = ?
                            AND hc.vigente = 1
                            AND hc.dia_semana = ?
                            AND (
                                (
                                    hc.hora_inicio < hc.hora_fin
                                    AND CAST(NOW() AS TIME)
                                        BETWEEN CAST(hc.hora_inicio AS TIME)
                                        AND CAST(hc.hora_fin AS TIME)
                                )
                                OR
                                (
                                    hc.hora_inicio > hc.hora_fin
                                    AND (
                                        CAST(NOW() AS TIME) >= CAST(hc.hora_inicio AS TIME)
                                        OR CAST(NOW() AS TIME) <= CAST(hc.hora_fin AS TIME)
                                    )
                                )
                                OR
                                (
                                    CAST(hc.hora_inicio AS TIME) > CAST(NOW() AS TIME)
                                    AND CAST(hc.hora_inicio AS TIME) = (
                                        SELECT MIN(CAST(h2.hora_inicio AS TIME))
                                        FROM ${tablaHorarios} h2
                                        WHERE h2.id_escuela = ?
                                        AND h2.estado = ?
                                        AND h2.vigente = 1
                                        AND h2.dia_semana = ?
                                        AND CAST(h2.hora_inicio AS TIME) > CAST(NOW() AS TIME)
                                    )
                                )
                            )
                            LIMIT 1;`;
    const valores : unknown[] = [
        id_horario_clase, id_escuela, estado, dia,
        id_escuela, estado, dia
    ];
    return await buscarExistenteEntidad<number>({
        slqEntidad : sql,
        valores,
        // La entidad define el código de respuesta: con "horario" el hook
        // devuelve HORARIO_EXISTE / HORARIO_NO_EXISTE (igual que
        // `ventanaAsistencia`). Con otro nombre el código no coincidiría y
        // el filtro nunca bloquearía.
        entidad : "horario"
    });
};

/**
 * Busca alumnos por nombre, apellido o email para autocompletado.
 * Sólo inscripciones activas de la escuela del token. Máximo 10.
 * El DNI ya no se usa como criterio de búsqueda en la asistencia rápida.
 */
const buscarAlumnoData = async ( data : { id_escuela : number, termino : string } )
: Promise<TipadoData<InfoAlumnoResult[]>> => {
    const { id_escuela, termino } = data;
    const like = `%${termino}%`;
    const sql : string = `SELECT
                            i.id_inscripcion,
                            CONCAT(a.nombre, ' ', a.apellido) AS nombre_completo,
                            a.dni_alumno,
                            a.email AS email_alumno,
                            DATE_FORMAT(i.fecha_fin, '%Y-%m-%d') AS vencimiento,
                            i.estado,
                            COALESCE(pe.nombre_personalizado, p.descripcion_plan) AS plan,
                            ((i.clases_asignadas_inscritas * i.meses_asignados_inscritos) - COUNT(asist.id_asistencia)) AS clases_restantes
                        FROM inscripciones i
                        JOIN alumnos a ON i.dni_alumno = a.dni_alumno
                        JOIN planes_pago p ON i.id_plan = p.id_plan
                        LEFT JOIN planes_en_escuela pe ON (i.id_plan = pe.id_plan AND i.id_escuela = pe.id_escuela)
                        LEFT JOIN asistencias asist ON asist.id_inscripcion = i.id_inscripcion AND asist.estado = 'presente'
                        WHERE i.id_escuela = ? AND i.estado = 'activos'
                        AND (
                            a.nombre LIKE ? OR a.apellido LIKE ? OR a.email LIKE ? OR CONCAT(a.nombre, ' ', a.apellido) LIKE ?
                        )
                        GROUP BY i.id_inscripcion
                        ORDER BY a.apellido ASC, a.nombre ASC
                        LIMIT 10;`;
    const valores : unknown[] = [ id_escuela, like, like, like, like ];
    return await listarEntidadSinPaginacion<InfoAlumnoResult>({
        slqListado: sql,
        valores,
        entidad: "inscripcion",
        estado: "activos",
    });
};

/**
 * Fila plana de horarios con asistencias de un día.
 *
 * Ahora sale de `horarios_clases` (tabla de programación) con LEFT JOIN
 * a `asistencias` y `alumnos`. Los campos `dni_alumno` y `nombre_alumno`
 * pueden ser `null` cuando un horario no tiene asistencias registradas.
 */
export interface HorarioAsistenciaRow {
    id_horario_clase: number;
    hora_inicio: string;
    hora_fin: string;
    dia_semana: string;
    nivel: string;
    tipo_clase: string;
    profesor: string;
    sala: string;
    dni_alumno: number | null;
    nombre_alumno: string | null;
}

/**
 * Fila del listado de asistencias (spec 048).
 *
 * Todos los datos de la clase salen de la **foto** guardada en `asistencias`
 * (no se une `horarios_clases`), salvo el nombre del alumno, que se toma del
 * padrón actual a propósito.
 *
 * Los campos que pueden ser `null` son los de la foto: si una fila vieja no
 * llegó a completarse, se muestra tal cual (`hora_inicio` / `dia_semana`
 * `null`; los textos los resuelve el SQL con `COALESCE`).
 */
export interface ListadoAsistenciaRow {
    id_asistencia: number;
    fecha: string;
    hora_inicio: string | null;
    dia_semana: string | null;
    id_horario_clase: number;
    dni_alumno: number;
    alumno: string;
    dni_profesor: string | null;
    profesor: string;
    id_nivel: number | null;
    nivel: string;
    id_tipo_clase: number | null;
    tipo_clase: string;
    id_sala: number | null;
    sala: string;
    estado: string;
    total_registros: number;
}

/**
 * Consulta todos los horarios programados para un día específico, con los alumnos
 * que asistieron (si los hay).
 *
 * Usa un CTE (`HorariosDelDia`) que combina con UNION:
 * 1. Los horarios activos de `horarios_clases` para el día de la semana.
 * 2. Los horarios que tienen asistencias registradas en la fecha (para no
 *    perder asistencias de horarios que fueron desactivados/eliminados).
 *
 * Así se devuelven TODOS los horarios del día, incluso los que no tienen
 * asistencias registradas, y también las asistencias de horarios ya inactivos.
 *
 * @param data Filtros: escuela y fecha.
 * @returns {Promise<TipadoData<HorarioAsistenciaRow[]>>} Filas planas
 *   (una por alumno presente; los horarios sin alumnos devuelven una fila
 *   con dni_alumno NULL). Ordenadas por hora_inicio. El servicio las
 *   agrupará por `id_horario_clase`.
 */
const horariosConAsistencias = async( data : HorariosAsistenciaInputs )
: Promise<TipadoData<HorarioAsistenciaRow[]>> => {
    const { id_escuela, fecha } = data;

    const slqListado : string = `
                                -- CTE: obtiene los horarios activos del día desde horarios_clases
                                -- y también los horarios que tienen asistencias registradas
                                -- (para no perder asistencias de horarios desactivados/eliminados)
                                WITH HorariosDelDia AS (
                                    SELECT DISTINCT
                                        hc.id AS id_horario_clase,
                                        hc.hora_inicio,
                                        hc.hora_fin,
                                        hc.dia_semana,
                                        hc.id_nivel,
                                        hc.id_tipo_clase,
                                        hc.dni_profesor,
                                        hc.id_sala
                                    FROM horarios_clases hc
                                    WHERE hc.id_escuela = ?
                                      AND hc.estado = 'activos'
                                      AND hc.vigente = 1
                                      AND LOWER(
                                        CASE DAYOFWEEK(?)
                                          WHEN 1 THEN 'domingo'
                                          WHEN 2 THEN 'lunes'
                                          WHEN 3 THEN 'martes'
                                          WHEN 4 THEN 'miercoles'
                                          WHEN 5 THEN 'jueves'
                                          WHEN 6 THEN 'viernes'
                                          WHEN 7 THEN 'sabado'
                                        END
                                      ) = LOWER(hc.dia_semana)
                                    UNION
                                    SELECT DISTINCT
                                        asis.id_horario_clase,
                                        asis.hora_inicio,
                                        asis.hora_fin,
                                        asis.dia_semana,
                                        asis.id_nivel,
                                        asis.id_tipo_clase,
                                        asis.dni_profesor,
                                        NULL AS id_sala
                                    FROM asistencias asis
                                    WHERE asis.id_escuela = ?
                                      AND asis.fecha = ?
                                )
                                SELECT DISTINCT
                                    hd.id_horario_clase,
                                    TIME_FORMAT(hd.hora_inicio, '%H:%i') AS hora_inicio,
                                    TIME_FORMAT(hd.hora_fin, '%H:%i')   AS hora_fin,
                                    hd.dia_semana,
                                    COALESCE(n.nivel, 'Sin nivel')       AS nivel,
                                    COALESCE(tc.tipo, 'Sin tipo')        AS tipo_clase,
                                    COALESCE(CONCAT(p.nombre, ' ', p.apellido), 'Sin profesor') AS profesor,
                                    COALESCE(s.nombre, 'Sin sala')        AS sala,
                                    asis.dni_alumno,
                                    CONCAT(al.nombre, ' ', al.apellido) AS nombre_alumno
                                FROM HorariosDelDia hd
                                LEFT JOIN profesores p ON p.dni = hd.dni_profesor
                                LEFT JOIN niveles n ON n.id = hd.id_nivel
                                LEFT JOIN tipo_clase tc ON tc.id = hd.id_tipo_clase
                                LEFT JOIN salas s ON s.id = hd.id_sala
                                LEFT JOIN asistencias asis
                                    ON asis.id_horario_clase = hd.id_horario_clase
                                    AND asis.fecha = ?
                                    AND asis.estado = 'presente'
                                LEFT JOIN alumnos al ON al.dni_alumno = asis.dni_alumno
                                ORDER BY hora_inicio ASC,
                                         nombre_alumno ASC;`;

    return await listarEntidadSinPaginacion<HorarioAsistenciaRow>({
        slqListado,
        valores: [id_escuela, fecha, id_escuela, fecha, fecha],
        entidad: "horarios_asistencia",
        estado: "en la fecha pedida",
    });
};

/**
 * Consulta los horarios Gym del día y sus alumnos presentes. El ID Gym se
 * expone con el nombre `id_horario_clase` para conservar el contrato del panel.
 *
 * @param data Filtros de escuela, fecha y rubro autenticado.
 * @returns {Promise<TipadoData<HorarioAsistenciaRow[]>>} Horarios y asistencias
 *   en el formato que agrupa el servicio existente.
 */
const horariosConAsistenciasGym = async( data : HorariosAsistenciaInputs )
: Promise<TipadoData<HorarioAsistenciaRow[]>> => {
    const { id_escuela, fecha } = data;

    const slqListado = `
        WITH HorariosDelDia AS (
            SELECT DISTINCT
                hg.id AS id_horario_clase,
                hg.hora_inicio,
                hg.hora_fin,
                hg.dia_semana,
                NULL AS id_nivel,
                hg.id_tipo_clase,
                hg.dni_profesor,
                hg.id_sala
            FROM horarios_gym hg
            WHERE hg.id_escuela = ?
              AND hg.estado = 'activos'
              AND hg.vigente = 1
              AND LOWER(
                CASE DAYOFWEEK(?)
                  WHEN 1 THEN 'domingo'
                  WHEN 2 THEN 'lunes'
                  WHEN 3 THEN 'martes'
                  WHEN 4 THEN 'miercoles'
                  WHEN 5 THEN 'jueves'
                  WHEN 6 THEN 'viernes'
                  WHEN 7 THEN 'sabado'
                END
              ) = LOWER(hg.dia_semana)
            UNION
            SELECT DISTINCT
                ast.id_horario_gym AS id_horario_clase,
                ast.hora_inicio,
                ast.hora_fin,
                ast.dia_semana,
                ast.id_nivel,
                ast.id_tipo_clase,
                ast.dni_profesor,
                ast.id_sala
            FROM asistencias ast
            WHERE ast.id_escuela = ?
              AND ast.id_horario_gym IS NOT NULL
              AND ast.fecha = ?
        )
        SELECT DISTINCT
            hd.id_horario_clase,
            TIME_FORMAT(hd.hora_inicio, '%H:%i') AS hora_inicio,
            TIME_FORMAT(hd.hora_fin, '%H:%i') AS hora_fin,
            hd.dia_semana,
            COALESCE(n.nivel, 'Sin nivel') AS nivel,
            COALESCE(tc.tipo, 'Sin tipo') AS tipo_clase,
            COALESCE(CONCAT(p.nombre, ' ', p.apellido), 'Sin profesor') AS profesor,
            COALESCE(s.nombre, 'Sin sala') AS sala,
            ast.dni_alumno,
            CONCAT(al.nombre, ' ', al.apellido) AS nombre_alumno
        FROM HorariosDelDia hd
        LEFT JOIN profesores p ON p.dni = hd.dni_profesor
        LEFT JOIN niveles n ON n.id = hd.id_nivel
        LEFT JOIN tipo_clase tc ON tc.id = hd.id_tipo_clase
        LEFT JOIN salas s ON s.id = hd.id_sala
        LEFT JOIN asistencias ast
            ON ast.id_horario_gym = hd.id_horario_clase
           AND ast.id_escuela = ?
           AND ast.fecha = ?
           AND ast.estado = 'presente'
        LEFT JOIN alumnos al ON al.dni_alumno = ast.dni_alumno
        ORDER BY hora_inicio ASC, nombre_alumno ASC;`;

    return await listarEntidadSinPaginacion<HorarioAsistenciaRow>({
        slqListado,
        valores: [id_escuela, fecha, id_escuela, fecha, id_escuela, fecha],
        entidad: "horarios_asistencia",
        estado: "en la fecha pedida",
    });
};

/**
 * Lista las asistencias de una escuela en un rango de fechas (spec 048).
 *
 * - El rango `desde` / `hasta` es obligatorio y lo aplica siempre el `WHERE`.
 * - Los filtros opcionales se agregan con **placeholders dinámicos**: el array
 *   `valores` queda alineado 1:1 con `condiciones` y nunca se concatenan
 *   valores en el SQL.
 * - `limit` y `offset` son la única interpolación en el texto de la consulta:
 *   llegan como número ya validado por Zod (`offset` lo calcula el servicio).
 * - La sala se obtiene del horario asociado, que es donde se almacena su
 *   asignación actual; no requiere columnas nuevas en `asistencias`.
 * - El nombre del alumno **no** es foto: se toma del padrón actual.
 *
 * @param data Filtros validados, rubro de la escuela autenticada y `offset`
 *   calculado por el servicio.
 * @returns {Promise<TipadoData<ListadoAsistenciaRow[]>>} Listado paginado. Si
 *   no hay filas, `listarEntidad` devuelve `NO_ACTIVE_ASISTENCIAS` sin
 *   `paginacion` (el servicio lo normaliza).
 */
const listadoAsistencias = async(
    data : ListadoAsistenciasInputs & { rubro_escuela: string | null; offset: number }
)
: Promise<TipadoData<ListadoAsistenciaRow[]>> => {
    const { offset } = data;
    const limit = data.limit;
    const esGym = data.rubro_escuela === "gym";
    const joinHorario = esGym
        ? `LEFT JOIN horarios_gym hg
               ON hg.id = a.id_horario_gym
              AND hg.id_escuela = a.id_escuela
           LEFT JOIN salas s
               ON s.id = hg.id_sala
              AND s.id_escuela = hg.id_escuela`
        : `LEFT JOIN horarios_clases hc
               ON hc.id = a.id_horario_clase
              AND hc.id_escuela = a.id_escuela
           LEFT JOIN salas s
               ON s.id = hc.id_sala
              AND s.id_escuela = hc.id_escuela`;
    const idSalaHorario = esGym ? "hg.id_sala" : "hc.id_sala";
    const idSalaAsistencia = esGym ? "COALESCE(hg.id_sala, a.id_sala)" : "COALESCE(hc.id_sala, a.id_sala)";

    const condiciones : string[] = [
        "a.id_escuela = ?",
        "a.fecha BETWEEN ? AND ?",
    ];
    const valores : unknown[] = [ data.id_escuela, data.desde, data.hasta ];

    if (data.dia_semana)    { condiciones.push("a.dia_semana = ?");                valores.push(data.dia_semana); }
    // La columna ya es TIME: se castea el PARAMETRO, no la columna, para no
    // esconderla de un indice presente o futuro y para normalizar '17:00'.
    if (data.hora)          { condiciones.push("a.hora_inicio = CAST(? AS TIME)");  valores.push(data.hora); }
    if (data.dni_profesor)  { condiciones.push("a.dni_profesor = ?");              valores.push(data.dni_profesor); }
    if (data.id_nivel && data.rubro_escuela !== "gym") {
        condiciones.push("a.id_nivel = ?");
        valores.push(data.id_nivel);
    }
    if (data.id_tipo_clase) { condiciones.push("a.id_tipo_clase = ?");             valores.push(data.id_tipo_clase); }
    if (data.id_sala)       { condiciones.push(`${idSalaHorario} = ?`);              valores.push(data.id_sala); }

    const where : string = `WHERE ${condiciones.join("\n  AND ")}`;

    const slqListado : string = `SELECT
                                    a.id_asistencia,
                                    DATE_FORMAT(a.fecha, '%Y-%m-%d')            AS fecha,
                                    TIME_FORMAT(a.hora_inicio, '%H:%i')         AS hora_inicio,
                                    a.dia_semana,
                                    COALESCE(a.id_horario_clase, a.id_horario_gym) AS id_horario_clase,
                                    a.dni_alumno,
                                    CONCAT(al.nombre, ' ', al.apellido)         AS alumno,
                                    a.dni_profesor,
                                    COALESCE(a.nombre_profesor, 'Sin profesor') AS profesor,
                                    a.id_nivel,
                                    COALESCE(a.nivel, 'Sin nivel')              AS nivel,
                                    a.id_tipo_clase,
                                    COALESCE(a.tipo_clase, 'Sin tipo')          AS tipo_clase,
                                    ${idSalaAsistencia} AS id_sala,
                                    COALESCE(s.nombre, a.sala, 'Sin sala')      AS sala,
                                    a.estado,
                                    COUNT(*) OVER()                             AS total_registros
                                FROM asistencias a
                                INNER JOIN alumnos al ON al.dni_alumno = a.dni_alumno
                                ${joinHorario}
                                ${where}
                                ORDER BY a.fecha DESC,
                                         a.hora_inicio DESC,
                                         al.apellido ASC,
                                         al.nombre ASC,
                                         a.id_asistencia ASC
                                LIMIT ${limit} OFFSET ${offset};`;

    return await listarEntidad<ListadoAsistenciaRow>({
        slqListado,
        valores,
        entidad : "asistencias",
        estado  : "en el rango pedido",
        limit,
        // El hook recibe `pagina` como string (viene de la query en los otros
        // listados); aca ya es un numero validado por Zod.
        pagina  : String(data.pagina),
    });
};

export const method = {
    infoAlumno : tryCatchDatos( infoAlumnoData ),
    verificarInscripcion : tryCatchDatos( estadoInscripcion ),
    dobleAsitencia  : tryCatchDatos( dobleAsitencia ),
    solapamientoHorario : tryCatchDatos( solapamientoHorario ),
    ventanaAsistencia : tryCatchDatos( ventanaAsistencia ),
    horarioEnCursoOProxima : tryCatchDatos( horarioEnCursoOProxima ),
    asistencia : tryCatchDatos( asistenciaAlta ),
    vencerInscripciones : tryCatchDatos( vencerInscripciones),
    claseEnCurso : tryCatchDatos( clase_en_curso ),
    proximaClase : tryCatchDatos( clase_proxima_clase ),
    buscarAlumno : tryCatchDatos( buscarAlumnoData ),
    listadoAsistencias : tryCatchDatos( listadoAsistencias ),
    horariosConAsistencias : tryCatchDatos( horariosConAsistencias ),
    horariosConAsistenciasGym : tryCatchDatos( horariosConAsistenciasGym ),
};