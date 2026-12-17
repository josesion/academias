import { tryCatchDatos } from "../utils/tryCatchBD";
import { method as dataAlumno } from "../data/alumno.data";
import { method as dataEscuela } from "../data/escuela.data";
import { method as dataLogin } from "../data/login.data";
import { method as dataTutor } from "../data/tutores.data";
import { registroHistorial } from "../utils/postHistorial";
import { validarYRepararCredencialesAlta } from "../utils/validacionCredencialesAlta";
import {
    enviarCorreoEnBackground,
    generarPlantillaBienvenida,
    generarTextoBienvenida,
    generarPlantillaBienvenidaTutor,
    generarTextoBienvenidaTutor
} from "../utils/emailService";


import {CrearAlumnoSchema, AlumnosInputs,
        ModificarAlumnoSchema, ModificarAlumnoInputs,
        listaAlumnosSchema, ListaAlumnoInputs,
        EliminarAlumnoEscuelaSchema, EliminarAlumnoInputs,
        ListaAlumnoSinPaginacionInputs, listaAlumnoSinPaginacionSchema,
        ConsultarCuentaExistenteSchema, ConsultaCuentaExistenteInputs,
        VincularCuentaExistenteSchema, VincularCuentaExistenteInputs,
} from "../squemas/alumno";

import { ConsultarTutorExistenteSchema, VincularMenorExistenteSchema } from "../squemas/tutores";
import type { RetornoRegistroAlumno , RetornoModAlumno, DataAlumnosListado ,DataAlumnosListadoSinPag, ConsultaCuentaExistenteResultado, RetornoVincularAlumnoExistente} from "../tipados/alumno.data";
import { type HistorialInputs } from "../squemas/historial";
import { TipadoData } from "../tipados/tipado.data";

/**
 * Registra un alumno en el sistema de manera global y/o lo inscribe en una escuela específica.
 * 
 * Esta función maneja un flujo multi-escuela (N:M):
 * 1. **Alumno Nuevo:** Si el DNI no existe globalmente, valida que el correo no esté en uso por otra persona, 
 *    crea el registro global del alumno y su usuario, y corta la ejecución devolviendo éxito.
 * 2. **Alumno Existente (Multi-escuela):** Si el DNI ya existe, omite la creación global, valida que no esté 
 *    ya inscripto en la escuela actual, verifica que el correo pertenezca realmente a este alumno y 
 *    procede a vincularlo mediante la tabla intermedia `alumno_escuela`.
 * 
 * @async
 * @param {AlumnosInputs} data - Objeto con los datos del alumno y la escuela (DNI, nombre, apellido, email, celular, id_escuela, id_usuario).
 * @returns {Promise<TipadoData<RetornoRegistroAlumno>>} Retorna un objeto indicando si hubo error, un mensaje descriptivo y un código de estado (ej. REGISTRO_ALUMNO_OK, CORREO_EXISTENTE, ALUMNO_YA_REGISTRADO).
 * 
 * @throws {ZodError} Si los datos de entrada no pasan la validación del esquema `CrearAlumnoSchema`.
 */
/**
 * Genera un DNI interno aleatorio de nueve dígitos cuando no se proporciona DNI.
 */
function generarDniInterno(): string {
    return String(Math.floor(100000000 + Math.random() * 900000000));
}

/** Consulta una cuenta existente y adapta el resultado al resumen mínimo del alta. */
const consultarCuentaExistente = async (
    data: ConsultaCuentaExistenteInputs
): Promise<TipadoData<ConsultaCuentaExistenteResultado>> => {
    const consulta = ConsultarCuentaExistenteSchema.parse(data);
    if (consulta.tipoAlta === "menor") {
        ConsultarTutorExistenteSchema.parse({ email: consulta.email });
    }

    if (consulta.tipoAlta === "adulto") {
        const alumnos = await dataAlumno.consultarAlumnoCuentaPorEmail(
            consulta.email,
            consulta.id_escuela
        );

        if (alumnos.length > 1) {
            return {
                error: true,
                message: "Hay más de una cuenta asociada a ese correo. Verificá el correo ingresado.",
                code: "CUENTA_EMAIL_AMBIGUO"
            };
        }

        const alumno = alumnos[0];
        const perfilAcademia = alumno?.ya_vinculado
            ? await dataEscuela.obtenerLogoEscuela(consulta.id_escuela)
            : null;
        const datosAcademia = perfilAcademia?.code === "ESCUELA_PERFIL_EXISTE" && perfilAcademia.data
            ? {
                nombre: perfilAcademia.data.razon_social,
                direccion: perfilAcademia.data.direccion,
                telefono: perfilAcademia.data.celular
            }
            : undefined;

        return {
            error: false,
            message: "Consulta de cuenta completada.",
            code: "CONSULTA_CUENTA_EXISTENTE_OK",
            data: alumno
                ? {
                    tipo: "alumno_existente",
                    nombre: alumno.nombre,
                    apellidoInicial: alumno.apellido_inicial,
                    pinUltimosDigitos: alumno.pin_ultimos_digitos,
                    yaVinculado: Boolean(alumno.ya_vinculado),
                    ...(datosAcademia ? { academia: datosAcademia } : {})
                }
                : { tipo: "nuevo" }
        };
    }

    const resultadoTutor = await dataTutor.consultarTutorCuentaPorEmail(
        consulta.email,
        consulta.id_escuela
    );

    if (resultadoTutor.ambiguo === true) {
        return {
            error: true,
            message: "Hay más de una cuenta asociada a ese correo. Verificá el correo ingresado.",
            code: "CUENTA_EMAIL_AMBIGUO"
        };
    }

    if (resultadoTutor.ambiguo === false && resultadoTutor.tutor) {
        return {
            error: false,
            message: "Consulta de cuenta completada.",
            code: "CONSULTA_CUENTA_EXISTENTE_OK",
            data: {
                tipo: "tutor_existente",
                nombre: resultadoTutor.tutor.nombre,
                apellidoInicial: resultadoTutor.tutor.apellido_inicial,
                menores: resultadoTutor.tutor.menores.map((menor: any) => ({
                    id: String(menor.dni_alumno),
                    nombre: menor.nombre,
                    yaVinculado: Boolean(menor.ya_vinculado)
                }))
            }
        };
    }

    if (resultadoTutor.ambiguo === false && resultadoTutor.tutor === undefined) {
        return {
            error: false,
            message: "Consulta de cuenta completada.",
            code: "CONSULTA_CUENTA_EXISTENTE_OK",
            data: { tipo: "nuevo" }
        };
    }

    return {
        error: true,
        message: "Error en el servidor , intentar nuevamente.",
        code: "ERROR_SERVIDOR"
    };
};

/** Vincula una cuenta existente a la academia autenticada y registra la acción nueva. */
const vincularCuentaExistente = async (
    data: VincularCuentaExistenteInputs
): Promise<TipadoData<RetornoVincularAlumnoExistente>> => {
    const vinculo = VincularCuentaExistenteSchema.parse(data);
    let idAlumno = vinculo.id_alumno;

    if (vinculo.tipoAlta === "menor") {
        const datosMenor = VincularMenorExistenteSchema.parse({
            email: vinculo.email,
            id_alumno: idAlumno
        });
        idAlumno = datosMenor.id_alumno;
    }

    const resultado = await dataAlumno.vincularAlumnoExistente({
        ...vinculo,
        id_alumno: idAlumno
    });

    if (resultado.error) {
        const errores: Record<string, string> = {
            ACADEMIA_NO_ENCONTRADA: "No se encontró la academia de destino. Actualizá la sesión e intentá nuevamente.",
            CUENTA_NO_ENCONTRADA: "No se encontró una cuenta compatible con ese correo.",
            CUENTA_EMAIL_AMBIGUO: "Hay más de una cuenta asociada a ese correo. Verificá el correo ingresado.",
            MENOR_NO_ASOCIADO_TUTOR: "El menor seleccionado no pertenece a la cuenta del tutor.",
            PIN_ASISTENCIA_EN_USO: "No se puede vincular porque el PIN de asistencia ya está usado en esta academia. Contactá al soporte para resolverlo sin cambiar el PIN."
        };
        const codigo = resultado.message in errores ? resultado.message : "ERROR_TRANSACCION";
        return {
            error: true,
            message: errores[codigo] || "No se pudo completar el vínculo. Intentá nuevamente.",
            code: codigo
        };
    }

    const alumnoVinculado = resultado.data;
    if (!alumnoVinculado) {
        return {
            error: true,
            message: "No se pudo completar el vínculo. Intentá nuevamente.",
            code: "ERROR_TRANSACCION"
        };
    }

    if (alumnoVinculado.estado === "vinculado") {
        const datosHistorial: HistorialInputs = {
            id_escuela: vinculo.id_escuela,
            id_usuario: vinculo.id_usuario,
            modulo: "ALUMNOS",
            accion: "VINCULAR",
            id_registro: Number(alumnoVinculado.dni_alumno),
            descripcion: "Se vinculó un alumno existente a la academia.",
            datos: {
                dni_alumno: alumnoVinculado.dni_alumno,
                tipoAlta: vinculo.tipoAlta
            }
        };
        await registroHistorial(datosHistorial);

        return {
            error: false,
            message: "El alumno se vinculó correctamente a esta academia.",
            code: "ALUMNO_VINCULADO_OK",
            data: { id: alumnoVinculado.dni_alumno, nombre: alumnoVinculado.nombre }
        };
    }

    if (alumnoVinculado.estado === "ya_vinculado") {
        return {
            error: false,
            message: "El alumno ya estaba vinculado a esta academia.",
            code: "ALUMNO_YA_VINCULADO_OK",
            data: { id: alumnoVinculado.dni_alumno, nombre: alumnoVinculado.nombre }
        };
    }

    return {
        error: true,
        message: "Error en el servidor , intentar nuevamente.",
        code: "ERROR_SERVIDOR"
    };
};

const altaAlumno = async (data: AlumnosInputs)
    : Promise<TipadoData<RetornoRegistroAlumno>> => {
    
    const alumnoData: AlumnosInputs = CrearAlumnoSchema.parse(data);
       
    if (alumnoData.es_menor) {
        const registroMenor = await dataAlumno.altaAlumnoTransaccion(alumnoData as any);
      


        if (registroMenor.code === "TRANSACCION_FALLIDA") {
            const codigo = ["TUTOR_EMAIL_EN_USO", "TUTOR_DNI_EN_USO", "ALUMNO_YA_REGISTRADO"].includes(registroMenor.message)
                ? registroMenor.message
                : "ERROR_TRANSACCION";
            return {
                error: true,
                message: codigo === "TUTOR_EMAIL_EN_USO"
                    ? "El correo del tutor ya está asociado a una cuenta incompatible."
                    : codigo === "TUTOR_DNI_EN_USO"
                        ? "El DNI del tutor ya está asociado a otra persona."
                        : codigo === "ALUMNO_YA_REGISTRADO"
                            ? "El alumno ya se encuentra registrado."
                            : "Error al registrar al alumno menor, intente nuevamente más tarde.",
                code: codigo
            };
        }

        if (registroMenor.code === "TRANSACCION_OK") {
            const retorno = registroMenor.data as any || {};
            const escuela = await dataEscuela.localizarNombreEscuela(alumnoData.id_escuela);
            const nombreEscuela = escuela.data?.razon_social;

            if (retorno.contrasenaTemporal && alumnoData.tutor) {
                const contrasenaValidada = await validarYRepararCredencialesAlta({
                    idUsuario: Number(retorno.id_usuario),
                    usuario: alumnoData.tutor.email,
                    contrasena: retorno.contrasenaTemporal,
                    cantidadDigitos: 6,
                    contexto: "alumno_menor",
                    consultarCredenciales: async ({ usuario, contrasena }) => {
                        const resultadoLogin = await dataLogin.loginDataGenerico({ usuario, contrasena });
                        if (resultadoLogin.code !== "USUARIO_EXISTE" || !resultadoLogin.data) return undefined;
                        return {
                            idUsuario: resultadoLogin.data.id_usuario,
                            hashContrasena: resultadoLogin.data.contrasena
                        };
                    },
                    actualizarContrasena: async (idUsuario, nuevaContrasena) => {
                        const actualizacion = await dataAlumno.actualizarContrasenaTemporal(idUsuario, nuevaContrasena);
                        return !actualizacion.error && actualizacion.code === "USUARIOS_MODIFICAR";
                    }
                });
                if (!contrasenaValidada) {
                    return {
                        error: true,
                        message: "No se pudieron validar las credenciales de acceso; no se envió el correo.",
                        code: "ERROR_SERVIDOR"
                    };
                }

                const htmlContenido = generarPlantillaBienvenidaTutor(
                    alumnoData.tutor.nombre,
                    alumnoData.tutor.email,
                    contrasenaValidada,
                    alumnoData.nombre,
                    retorno.pin_asistencia,
                    nombreEscuela
                );
                const destinoPrueba = process.env.NODE_ENV === "production"
                    ? undefined
                    : process.env.RESEND_DESTINO?.trim();
                enviarCorreoEnBackground({
                    to: destinoPrueba || alumnoData.tutor.email,
                    subject: "Acceso a la plataforma para tu familia",
                    html: htmlContenido,
                    text: generarTextoBienvenidaTutor(
                        alumnoData.tutor.nombre,
                        alumnoData.tutor.email,
                        contrasenaValidada,
                        alumnoData.nombre,
                        retorno.pin_asistencia,
                        nombreEscuela
                    ),
                    replyTo: process.env.CORREO_ADMIN?.trim() || undefined
                }, `Alta tutor de menor ${retorno.dni}`);
            }

            await registroHistorial({
                id_escuela: alumnoData.id_escuela,
                id_usuario: alumnoData.id_usuario,
                modulo: "ALUMNOS",
                accion: "CREAR",
                id_registro: Number(retorno.dni),
                descripcion: `Registro de menor ${alumnoData.apellido} ${alumnoData.nombre}`,
                datos: { ...alumnoData, dni: retorno.dni }
            });

            return {
                error: false,
                message: "Registro del menor correcto.",
                code: "REGISTRO_ALUMNO_OK",
                data: {
                    dni: retorno.dni,
                    nombre: alumnoData.nombre,
                    apellido: alumnoData.apellido,
                    email: alumnoData.email ?? null,
                    celular: alumnoData.celular ?? "",
                    es_menor: true,
                    email_tutor: alumnoData.tutor?.email,
                    dni_tutor: retorno.dni_tutor,
                    pin_asistencia: retorno.pin_asistencia,
                    cuenta_tutor_nueva: Boolean(retorno.contrasenaTemporal)
                }
            };
        }

        return { error: true, message: "No se pudo completar el registro del menor.", code: "ERROR_TRANSACCION" };
    }
    
    // Si no se proporciona DNI, generar un candidato interno aleatorio
    const emailAlumno = alumnoData.email as string;
    // Verifico si el alumno ya existe en la bd de forma global (por DNI o por email)
    let existeAlumno: Awaited<ReturnType<typeof dataAlumno.verAlumnoExistente>> | Awaited<ReturnType<typeof dataAlumno.verAlumnoExistentePorEmail>>;
    if (alumnoData.dni) {
        existeAlumno = await dataAlumno.verAlumnoExistente(alumnoData.dni);
    } else {
        // Sin DNI: verificar por email
        existeAlumno = await dataAlumno.verAlumnoExistentePorEmail(alumnoData.email);
    }

    const dniExistente = !alumnoData.dni ? existeAlumno.data?.dni_alumno : undefined;
    const dniEfectivo = alumnoData.dni || (dniExistente ? String(dniExistente) : generarDniInterno());
    const alumnoDataConDni = { ...alumnoData, email: emailAlumno, celular: alumnoData.celular as string, dni: dniEfectivo };

    if (existeAlumno.code === 'ALUMNO_NO_EXISTE') {
        // Si no existe, creamos por primera vez de forma global
        const existeCorreo = await dataAlumno.verificarCorreoExistente(alumnoDataConDni.email);

        if (existeCorreo.code === "USUARIO_CORREO_EXISTE") {
            return {
                error: true,
                message: "El correo ya se encuentra registrado, intente con otro.",
                code: "CORREO_EXISTENTE"
            };
        };
        
        const registrarAlumno = await dataAlumno.altaAlumnoTransaccion(alumnoDataConDni, !alumnoData.dni);


        if (registrarAlumno.code === "TRANSACCION_FALLIDA") {
            return {
                error: true,
                message: "Error en la creacion de alumno intente nuevamente mas tarde.",
                code: "ERROR_TRANSACCION"
            };
        };

        if (registrarAlumno.code === "TRANSACCION_OK") {
            const retornoData = registrarAlumno.data as any || {};
            if (typeof retornoData.contrasenaTemporal !== "string") {
                return {
                    error: true,
                    message: "No se pudieron validar las credenciales de acceso; no se envió el correo.",
                    code: "ERROR_SERVIDOR"
                };
            }

            const contrasenaValidada = await validarYRepararCredencialesAlta({
                idUsuario: Number(retornoData.id_usuario),
                usuario: alumnoDataConDni.email,
                contrasena: retornoData.contrasenaTemporal,
                cantidadDigitos: 6,
                contexto: "alumno_adulto",
                consultarCredenciales: async ({ usuario, contrasena }) => {
                    const resultadoLogin = await dataLogin.loginDataGenerico({ usuario, contrasena });
                    if (resultadoLogin.code !== "USUARIO_EXISTE" || !resultadoLogin.data) return undefined;
                    return {
                        idUsuario: resultadoLogin.data.id_usuario,
                        hashContrasena: resultadoLogin.data.contrasena
                    };
                },
                actualizarContrasena: async (idUsuario, nuevaContrasena) => {
                    const actualizacion = await dataAlumno.actualizarContrasenaTemporal(idUsuario, nuevaContrasena);
                    return !actualizacion.error && actualizacion.code === "USUARIOS_MODIFICAR";
                }
            });
            if (!contrasenaValidada) {
                return {
                    error: true,
                    message: "No se pudieron validar las credenciales de acceso; no se envió el correo.",
                    code: "ERROR_SERVIDOR"
                };
            }

            // Nombre de la academia para personalizar el correo (si no se encuentra, se omite)
            const escuela = await dataEscuela.localizarNombreEscuela(alumnoDataConDni.id_escuela);
            const nombreEscuela = escuela.data?.razon_social;

            const htmlContenido = generarPlantillaBienvenida(
                alumnoDataConDni.nombre, 
                alumnoDataConDni.email,
                contrasenaValidada,
                nombreEscuela,
                registrarAlumno.data?.pin_asistencia
            );

            // Modo prueba: mientras `RESEND_DESTINO` esté seteada, el correo va a esa
            // casilla en vez de al alumno. En producción se IGNORA aunque la variable
            // siga definida, para no dejar a todos los alumnos sin su correo.
            const destinoPrueba = process.env.NODE_ENV === 'production'
                ? undefined
                : process.env.RESEND_DESTINO?.trim();
            const destino = destinoPrueba || alumnoDataConDni.email;
            const dniRegistrado = retornoData.dni || alumnoDataConDni.dni || '';

            // En segundo plano: el alta ya quedó hecha y no debe frenarse por el correo.
            // Un fallo queda en `logs/errores.log` y avisa a `CORREO_ADMIN`.
            enviarCorreoEnBackground({
                to: destino,
                subject: "¡Tus credenciales de acceso a la Academia!",
                html: htmlContenido,
                text: generarTextoBienvenida(
                    alumnoDataConDni.nombre,
                    alumnoDataConDni.email,
                    contrasenaValidada,
                    nombreEscuela,
                    registrarAlumno.data?.pin_asistencia
                ),
                replyTo: process.env.CORREO_ADMIN?.trim() || undefined
            }, `Alta alumno ${dniRegistrado}`);

            return {
                error: false, // Corregido para que devuelva éxito correctamente
                message: "Registro del alumno ok.",
                code: "REGISTRO_ALUMNO_OK",
                data: {
                    dni: dniRegistrado,
                    nombre: alumnoDataConDni.nombre,
                    apellido: alumnoDataConDni.apellido,
                    email: alumnoDataConDni.email,
                    celular: alumnoDataConDni.celular || '',
                    pin_asistencia: retornoData.pin_asistencia,
                    contrasenaTemporal: contrasenaValidada
                }
            };
        };
    };
        
    // Verifico si el alumno ya se encuentra en esta escuela
    const existeAlumnoEscuela = await dataAlumno.verAlumnoEscuelaExistente(String(alumnoDataConDni.dni), Number(alumnoDataConDni.id_escuela));

    if (existeAlumnoEscuela.code === "ALUMNOESCUELA_EXISTE") {
        return {
            error: true, 
            message: "El alumno ya se encuentra registrado en esta escuela",
            code: "ALUMNO_YA_REGISTRADO"
        };
    };

    // Verifico que el correo no le pertenezca a otro alumno distinto (excluyendo al DNI actual)
    const correoPropiedadAlumno = await dataAlumno.verificarCorreoExistente2(alumnoDataConDni.email, alumnoDataConDni.dni);

    if (correoPropiedadAlumno.code === "USUARIO_CORREO_EXISTE") {
        return {
            error: true,
            message: "El correo ya pertenece a otro alumno.",
            code: "CORREO_EXISTENTE"          
        };
    };

    // Realiza la inscripción en la nueva escuela
    const inscripcionAlumno = await dataAlumno.registroAlumnoEscuela({ dni: String(alumnoDataConDni.dni), id_escuela: Number(alumnoDataConDni.id_escuela) });
    
    if (inscripcionAlumno.code === "ALUMNO_ALTA") {
        const dataHistorial: HistorialInputs = {
            id_escuela: alumnoDataConDni.id_escuela,
            id_usuario: alumnoDataConDni.id_usuario,
            modulo: "ALUMNOS",
            accion: "CREAR",
            id_registro: Number(alumnoDataConDni.dni),
            descripcion: `Registro Alumno ${alumnoDataConDni.apellido} ${alumnoDataConDni.nombre}`,
            datos: alumnoDataConDni
        }; 
        
        await registroHistorial(dataHistorial);   

        return {
            error: false,
            message: "Se registro correctamente el alumno",
            code: "REGISTRO_ALUMNO_OK"
        };
    };

    return {
        error: true, 
        message: "Error en el servidor , intentar nuevamente.",
        code: "ERROR_SERVIDOR"
    };
};


/**
 * Modifica los datos globales de un alumno y sus credenciales de usuario asociadas 
 * de forma transaccional. 
 * 
 * Valida la disponibilidad del correo electrónico (excluyendo al propio alumno), 
 * ejecuta la actualización atómica en la base de datos, registra el evento en 
 * el historial y retorna el estado de la operación.
 * 
 * @async
 * @param {AlumnosInputs} data - Objeto con los datos actualizados del alumno (DNI, nombre, apellido, email, celular, etc.).
 * @returns {Promise<TipadoData<RetornoModAlumno>>} Retorna un objeto indicando si hubo error, un mensaje descriptivo y un código de control.
 * 
 * @throws {ZodError} Si la validación con `CrearAlumnoSchema` falla.
 */

const modAlumno = async (data: ModificarAlumnoInputs)
: Promise<TipadoData<RetornoModAlumno>> => {

    const alumnoData: ModificarAlumnoInputs = ModificarAlumnoSchema.parse(data);
   
    if (!alumnoData.dni) {
        return { error: true, message: "El DNI del alumno es obligatorio para modificarlo.", code: "ALUMNO_DNI_REQUERIDO" };
    }

    const tipoAlumno = await dataAlumno.verAlumnoEsMenor(alumnoData.dni);
    if (tipoAlumno.code !== "ALUMNO_TIPO_EXISTE" || !tipoAlumno.data) {
        return { error: true, message: "No se encontró el alumno indicado.", code: "ALUMNO_NO_EXISTE" };
    }

    const esMenorActual = Boolean(tipoAlumno.data.es_menor);
    if (alumnoData.es_menor === true && !esMenorActual) {
        return { error: true, message: "No se puede cambiar el tipo de un alumno existente.", code: "ALUMNO_TIPO_INMUTABLE" };
    }

    if (!esMenorActual && (!alumnoData.email || !alumnoData.celular)) {
        return { error: true, message: "El correo y celular del alumno son obligatorios.", code: "ALUMNO_DATOS_REQUERIDOS" };
    }
   


    const alumnoDataConDni = {
        ...alumnoData,
        dni: alumnoData.dni,
        es_menor: esMenorActual
    };

    if (esMenorActual) {
        const resultadoMenor = await dataAlumno.modAlumnoTransaccion(alumnoDataConDni);
        if (resultadoMenor.code === "TRANSACCION_FALLIDA") {
            return {
                error: true,
                message: "Error al actualizar los datos del menor, intente nuevamente.",
                code: resultadoMenor.message === "ALUMNO_SIN_TUTOR" ? "ALUMNO_SIN_TUTOR" : "ERROR_TRANSACCION"
            };
        }

        await registroHistorial({
            id_escuela: alumnoData.id_escuela,
            id_usuario: alumnoData.id_usuario,
            modulo: "ALUMNOS",
            accion: "MODIFICAR",
            id_registro: Number(alumnoData.dni),
            descripcion: `Modificación de menor ${alumnoData.apellido} ${alumnoData.nombre}`,
            datos: alumnoDataConDni
        });

        return { error: false, message: "Se modificó correctamente", code: "ALUMNO_MODIFICAR_OK" };
    }

    const alumnoDataConEmail = { ...alumnoDataConDni, email: alumnoData.email as string };
   
    // 1. Validación de correo por afuera (excluyendo el DNI propio)
    const correoPropiedadAlumno = await dataAlumno.verificarCorreoExistente2(alumnoDataConEmail.email, alumnoDataConEmail.dni);

    if (correoPropiedadAlumno.code === "USUARIO_CORREO_EXISTE") {
        return {
            error: true,
            message: "El correo ya pertenece a otro alumno, intente con otro.",
            code: "CORREO_EXISTENTE"
        };
    };

    // 2. Ejecutar la transacción de actualización limpia en la BD
    const resultadoModificacion = await dataAlumno.modAlumnoTransaccion(alumnoDataConEmail); 

  
    if (resultadoModificacion.code === "TRANSACCION_FALLIDA") {
        return {
            error: true,
            message: "Error al actualizar los datos, intente nuevamente.",
            code: "ERROR_TRANSACCION"
        };
    };

    // 3. Si todo salió bien, guardamos historial y respondemos éxito
    const dataHistorial: HistorialInputs = {
        id_escuela: alumnoDataConEmail.id_escuela,
        id_usuario: alumnoDataConEmail.id_usuario,
        modulo: "ALUMNOS",
        accion: "MODIFICAR",
        id_registro: Number(alumnoDataConEmail.dni),
        descripcion: `Modificacion de ${alumnoDataConEmail.apellido} ${alumnoDataConEmail.nombre}`,
        datos: alumnoDataConEmail
    }; 
        
    await registroHistorial(dataHistorial);         

    return {
        error: false,
        message: "Se modifico correctamente",
        code: "ALUMNO_MODIFICAR_OK"
    };

    return {
        error: true,
        message: "Error en el servidor , intentar nuevamente.",
        code: "ERROR_SERVIDOR"
    };
};



/**
 * Servicio encargado de modificar el estado de un alumno en la escuela 
 * y registrar la acción correspondiente en el historial de auditoría de forma dinámica.
 * 
 * Este proceso realiza los siguientes pasos:
 * 1. Valida los datos de entrada mediante `EliminarAlumnoEscuelaSchema`.
 * 2. Ejecuta el cambio de estado en la capa de datos (`dataAlumno.eliminarAlumno`).
 * 3. Determina de forma dinámica el estado final ("activo" / "inactivo") y la acción de auditoría ("RESTAURAR" / "ELIMINAR") 
 *    dependiendo del valor recibido en el parámetro.
 * 4. Si la operación es exitosa, construye y registra el evento de auditoría en el historial 
 *    utilizando `registroHistorial`.
 * 5. Retorna el resultado estandarizado para la capa de controladores.
 *
 * @async
 * @function estadoAlumno
 * @param {EliminarAlumnoInputs} data - Objeto con los datos de entrada (DNI del alumno, ID de escuela, estado e ID de usuario).
 * 
 * @returns {Promise<TipadoData<{dni: string}>>} Promesa que resuelve con una respuesta exitosa si el cambio se aplicó, 
 * o un objeto de error si ocurrió un fallo en el servidor.
 * 
 * @throws {ZodError} Si los datos de entrada no cumplen con las validaciones del esquema.
 * 
 * @example
 * const resultado = await estadoAlumno({
 *    dni: "12345678",
 *    id_escuela: 1,
 *    id_usuario: 5,
 *    estado: "activos"
 * });
 * 
 * if (!resultado.error) {
 *    console.log(resultado.message);
 * }
 */
const estadoAlumno =async ( data : EliminarAlumnoInputs )
:Promise<TipadoData<{dni : string}>> => {

   const alumnoData : EliminarAlumnoInputs = EliminarAlumnoEscuelaSchema.parse(data);
   const respuesta  = await dataAlumno.eliminarAlumno(alumnoData);  
   const estadoFinal  = alumnoData.estado === "activos" ? "activo" : "inactivo";
   const accionFinal  = alumnoData.estado === "activos" ? "RESTAURAR" : "ELIMINAR"
    

  if ( respuesta.code === 'ALUMNO_ELIMINAR'){

        const dataHistorial  : HistorialInputs = {
            id_escuela :  alumnoData.id_escuela ,
            id_usuario :  alumnoData.id_usuario,
            modulo : "ALUMNOS",
            accion : accionFinal,
            id_registro: Number(alumnoData.dni),
            descripcion: `Estado de ${alumnoData.dni} cambio a  ${estadoFinal}`,
            datos: alumnoData // datos del alumno
        }; 
            
        await registroHistorial( dataHistorial);   

     return {
        error : false, 
        message : "Se modifico el estado del alumno correctamente",
        code : "CAMBIO_ESTADO_ALUMNO_OK"
     };
  };  

   return{
        error : true, 
        message : "Error en el servidor , intentar nuevamente.",
        code : "ERROR_SERVIDOR"
   };    
};

/**
 * Obtiene el listado de alumnos vinculados a una escuela de forma paginada.
 * * @async
 * @function listaAlumnos
 * @param {ListaAlumnoInputs} data - Parámetros de ordenamiento, filtros, ID de escuela y página actual.
 * @returns {Promise<TipadoData<DataAlumnosListado[]>>} Listado paginado de alumnos junto con la metadata de paginación.
 * @throws {ZodError} Si los parámetros de búsqueda o paginación no cumplen con `listaAlumnosSchema`.
 */
const listaAlumnos = async( data: ListaAlumnoInputs ) 
: Promise<TipadoData<DataAlumnosListado[]>> => { 

    const listadoData : ListaAlumnoInputs = listaAlumnosSchema.parse(data);
   
    const respuesta  = await dataAlumno.listaAlumnos(listadoData, data.pagina);
   
    if ( respuesta.code === 'ALUMNO_LISTED' ){
        return {
            error : false,
            message : "Listado Alumnos",
            code : "ALUMNO_LISTED_OK",
            data: respuesta.data, 
            paginacion: respuesta.paginacion
        };
    }

    if ( respuesta.code === 'NO_ACTIVE_ALUMNO' ) {
        return {
            error : false,
            message : "No hay alumnos para mostrar",
            code : "ALUMNO_LISTADO_VACIO",
            data: [],
            paginacion: {
                pagina: Number(data.pagina) || 1,
                limite: Number(data.limit) || 10,
                contadorPagina: 0
            }
        };
    }

    return{
            error : true, 
            message : "Error en el servidor , intentar nuevamente.",
            code : "ERROR_SERVIDOR"
    };    
};

/**
 * Obtiene el listado completo de alumnos vinculados a una escuela sin paginación (ideal para selectores o reportes).
 * * @async
 * @function listadoSinPaginacion
 * @param {ListaAlumnoSinPaginacionInputs} data - Filtros de búsqueda y el ID de la escuela.
 * @returns {Promise<TipadoData<DataAlumnosListadoSinPag[]>>} Listado completo de alumnos que coinciden con los criterios.
 * @throws {ZodError} Si los parámetros de entrada no cumplen con `listaAlumnoSinPaginacionSchema`.
 */
const listadoSinPaginacion = async( data : ListaAlumnoSinPaginacionInputs ) 
: Promise<TipadoData<DataAlumnosListadoSinPag[]>> => {

    const dataListado : ListaAlumnoSinPaginacionInputs = listaAlumnoSinPaginacionSchema.parse(data);
    
    const respuesta  = await dataAlumno.listadoSinPaginacion(dataListado);
    
    if ( respuesta.code === 'ALUMNO_LISTED' ){
        return {
            error : false,
            message : "Listado Alumnos",
            code : "ALUMNO_LISTED_OK",
            data: respuesta.data
        };
    }

    if ( respuesta.code === 'NO_ACTIVE_ALUMNO' ) {
        return {
            error : false,
            message : "No hay alumnos para mostrar",
            code : "ALUMNO_LISTADO_VACIO",
            data: []
        };
    }

    return{
            error : true, 
            message : "Error en el servidor , intentar nuevamente.",
            code : "ERROR_SERVIDOR"
    };    

};

export const method = {
    consultarCuentaExistente : tryCatchDatos(consultarCuentaExistente),
    vincularCuentaExistente : tryCatchDatos(vincularCuentaExistente),
    altaAlumno : tryCatchDatos(altaAlumno),
    modAlumno  : tryCatchDatos(modAlumno),
    estadoAlumno : tryCatchDatos(estadoAlumno),
    listaAlumnos : tryCatchDatos(listaAlumnos),
    listadoSinPaginacion : tryCatchDatos(listadoSinPaginacion),
};