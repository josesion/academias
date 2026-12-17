import { tryCatchDatos } from "../utils/tryCatchBD";
import { method as dataRegistro } from "../data/registro.gratuito.data";
import { method as dataLogin } from "../data/login.data";
import { registroGratuitoSchema, RegistroGratuitoInputs } from "../squemas/registro.gratuito";
import { TipadoData } from "../tipados/tipado.data";
import bcrypt from "bcryptjs";
import {
    enviarCorreo,
    enviarCorreoEnBackground,
    generarPlantillaAvisoRegistroGratuito,
    generarPlantillaBienvenida,
    generarTextoAvisoRegistroGratuito,
    generarTextoBienvenida
} from "../utils/emailService";
import { RegistroGratuitoResult } from "../data/registro.gratuito.data";
import { GuardarImagenSchema, ImagenFlayerInputs } from "../squemas/flayer";
import { subirImagenR2, eliminarImagenR2 } from "../utils/subirImagen";
import { validarYRepararCredencialesAlta } from "../utils/validacionCredencialesAlta";

const FORMATOS_IMAGEN = ["image/jpeg", "image/png", "image/webp"];
const TAMANO_MAX_IMAGEN = 2 * 1024 * 1024;
type RegistroGratuitoRespuesta = Pick<RegistroGratuitoResult, "id_escuela" | "id_usuario">;

const generarContrasenaAleatoria = (): string => {
    let pass = "";
    for (let i = 0; i < 8; i++) {
        pass += Math.floor(Math.random() * 10).toString();
    }
    return pass;
};

/**
 * Verifica si un nombre de usuario ya está tomado.
 *
 * Devuelve siempre un 200 (el mapa traduce ambos códigos a `OK`); el cliente
 * decide según `data.disponible`. Antes los códigos no estaban mapeados y
 * `handleControladores` respondía 500 en todos los casos.
 */
const disponibilidadUsuario = async (params: { usuario: string }): Promise<TipadoData<{ disponible: boolean; usuario: string }>> => {
    const { usuario } = params;
    const res = await dataRegistro.buscarUsuarioExistente(usuario);
    if (res.code === "USUARIO_EXISTE") {
        return {
            error: false,
            message: "Usuario no disponible",
            data: { disponible: false, usuario },
            code: "USUARIO_NO_DISPONIBLE"
        };
    }
    return {
        error: false,
        message: "Usuario disponible",
        data: { disponible: true, usuario },
        code: "USUARIO_DISPONIBLE"
    };

    return {
        error: true,
        message: "Error en el servidor , intentar nuevamente.",
        code: "ERROR_SERVIDOR"
    };
};

/**
 * Registra una escuela y su dueño; el logo y la portada opcionales se suben a
 * R2 en la misma solicitud y sus referencias se persisten junto con la escuela.
 *
 * @async
 * @function registroGratuito
 * @param data - Datos de registro y archivos multipart opcionales de logo y portada.
 * @returns {Promise<TipadoData<RegistroGratuitoRespuesta>>} Resultado público del alta.
 * @example
 * await registroGratuito({ ...datos, imagen, portada });
 */
const registroGratuito = async (
    data: RegistroGratuitoInputs & { imagen?: ImagenFlayerInputs; portada?: ImagenFlayerInputs }
): Promise<TipadoData<RegistroGratuitoRespuesta>> => {
    const { imagen, portada, ...camposRegistro } = data;
    const inputs = registroGratuitoSchema.parse(camposRegistro);
    const imagenLogo = imagen ? GuardarImagenSchema.parse(imagen) : null;
    const imagenPortada = portada ? GuardarImagenSchema.parse(portada) : null;

    if (imagenLogo && !FORMATOS_IMAGEN.includes(imagenLogo.tipo)) {
        return { error: true, message: "El formato del logo no está permitido.", code: "FORMATO_IMAGEN_INVALIDO" };
    }
    if (imagenLogo && imagenLogo.size > TAMANO_MAX_IMAGEN) {
        return { error: true, message: "El logo no puede superar los 2 MB.", code: "TAMANO_IMAGEN_INVALIDO" };
    }
    if (imagenPortada && !FORMATOS_IMAGEN.includes(imagenPortada.tipo)) {
        return { error: true, message: "El formato de la portada no está permitido.", code: "FORMATO_IMAGEN_INVALIDO" };
    }
    if (imagenPortada && imagenPortada.size > TAMANO_MAX_IMAGEN) {
        return { error: true, message: "La portada no puede superar los 2 MB.", code: "TAMANO_IMAGEN_INVALIDO" };
    }

    const [resUsuario, resDni, resCorreo, resPlan] = await Promise.all([
        dataRegistro.buscarUsuarioExistente(inputs.usuario),
        dataRegistro.buscarDniExistente(inputs.dni_propietario),
        dataRegistro.buscarCorreoExistente(inputs.correo),
        dataRegistro.buscarPlanGratuito()
    ]);

    if (resUsuario.code === "USUARIO_EXISTE") {
        return { error: true, message: "El usuario ya existe", code: "USUARIO_EXISTE" };
    }
    if (resDni.code === "DNI_EXISTE") {
        return { error: true, message: "El DNI ya está registrado", code: "DNI_YA_REGISTRADO" };
    }
    if (resCorreo.code === "CORREO_EXISTE") {
        return { error: true, message: "El correo ya está registrado", code: "CORREO_YA_REGISTRADO" };
    }
    if (resPlan.code === "PLAN_NO_ENCONTRADO") {
        return { error: true, message: "Plan gratuito no encontrado", code: "PLAN_NO_ENCONTRADO" };
    }

    let portadaKey: string | null = null;
    let urlPortada: string | null = null;
    let logoKey: string | null = null;
    let urlImagen: string | null = null;
    const contrasenaAleatoria = generarContrasenaAleatoria();
    const hash = await bcrypt.hash(contrasenaAleatoria, 10);

    if (imagenPortada) {
        try {
            portadaKey = await subirImagenR2(
                imagenPortada.buffer,
                imagenPortada.nombre,
                imagenPortada.tipo,
                "portada_escuela/"
            );
            urlPortada = `${process.env.R2_PUBLIC_URL}/${portadaKey}`;
        } catch {
            return { error: true, message: "No se pudo subir la imagen a Cloudflare R2.", code: "ERROR_SUBIR_IMAGEN" };
        }
    }

    if (imagenLogo) {
        try {
            logoKey = await subirImagenR2(
                imagenLogo.buffer,
                imagenLogo.nombre,
                imagenLogo.tipo,
                "logo_escuela/"
            );
            urlImagen = `${process.env.R2_PUBLIC_URL}/${logoKey}`;
        } catch {
            if (urlPortada) {
                await eliminarImagenR2(urlPortada).catch((err: Error) =>
                    console.error("Error borrando la portada de R2 tras fallar el logo:", err)
                );
            }
            return { error: true, message: "No se pudo subir la imagen a Cloudflare R2.", code: "ERROR_SUBIR_IMAGEN" };
        }
    }

    const resRegistro: TipadoData<RegistroGratuitoResult> = await dataRegistro.registrarEscuelaGratuita({
        ...inputs,
        contrasena: hash,
        urlImagen,
        public_id: logoKey,
        public_id_portada: portadaKey,
    });
    if (resRegistro.code === "REGISTRO_GRATUITO_OK" && resRegistro.data) {
        const resSuscripcion = await dataRegistro.crearSuscripcionGratuita(resRegistro.data.id_escuela, resPlan.data.id_plan);
        const contrasenaValidada = await validarYRepararCredencialesAlta({
            idUsuario: Number(resRegistro.data.id_usuario),
            usuario: inputs.usuario,
            contrasena: contrasenaAleatoria,
            cantidadDigitos: 8,
            contexto: "registro_gratuito_escuela",
            consultarCredenciales: async ({ usuario, contrasena }) => {
                const resultadoLogin = await dataLogin.loginDataGenerico({ usuario, contrasena });
                if (resultadoLogin.code !== "USUARIO_EXISTE" || !resultadoLogin.data) return undefined;
                return {
                    idUsuario: resultadoLogin.data.id_usuario,
                    hashContrasena: resultadoLogin.data.contrasena
                };
            },
            actualizarContrasena: async (idUsuario, nuevaContrasena) => {
                const actualizacion = await dataRegistro.actualizarContrasenaTemporal(idUsuario, nuevaContrasena);
                return !actualizacion.error && actualizacion.code === "USUARIOS_MODIFICAR";
            }
        });

        if (!contrasenaValidada) {
            return {
                error: true,
                message: "No se pudieron validar las credenciales de acceso.",
                code: "ERROR_SERVIDOR"
            };
        }

        const correoAdmin = process.env.CORREO_ADMIN?.trim();
        if (resSuscripcion.code === "SUSCRIPCION_CREADA" && correoAdmin) {
            const datosAviso = {
                razon_social: inputs.razon_social,
                nombre_propietario: inputs.nombre_propietario,
                apellido_propietario: inputs.apellido_propietario,
                dni_propietario: inputs.dni_propietario,
                direccion: inputs.direccion,
                celular: inputs.celular,
                correo: inputs.correo,
                rubro: inputs.rubro,
                usuario: inputs.usuario
            };

            enviarCorreoEnBackground({
                to: correoAdmin,
                subject: "Nueva inscripción gratuita - Prueba de 30 días",
                html: generarPlantillaAvisoRegistroGratuito(datosAviso),
                text: generarTextoAvisoRegistroGratuito(datosAviso)
            }, "Nueva inscripción gratuita");
        }

        try {
            const html = generarPlantillaBienvenida(inputs.nombre_propietario + " " + inputs.apellido_propietario, inputs.usuario, contrasenaValidada, inputs.razon_social);
            const text = generarTextoBienvenida(inputs.nombre_propietario + " " + inputs.apellido_propietario, inputs.usuario, contrasenaValidada, inputs.razon_social);
            await enviarCorreo({ to: inputs.correo, subject: "Acceso a tu academia - Plan Gratuito", html, text });
        } catch (e) {
            console.error("Error enviando correo de registro gratuito", e);
        }

        return {
            error: false,
            message: "Registro creado correctamente",
            data: {
                id_escuela: resRegistro.data.id_escuela,
                id_usuario: resRegistro.data.id_usuario,
            },
            code: "REGISTRO_GRATUITO_OK"
        };
    }

    if (urlImagen) {
        await eliminarImagenR2(urlImagen).catch((err: Error) =>
            console.error("Error borrando el logo de R2 tras fallar el registro:", err)
        );
    }
    if (urlPortada) {
        await eliminarImagenR2(urlPortada).catch((err: Error) =>
            console.error("Error borrando la portada de R2 tras fallar el registro:", err)
        );
    }

    return {
        error: true,
        message: "Error en el servidor, intentar nuevamente.",
        code: "ERROR_SERVIDOR"
    };
};

export const method = {
    disponibilidadUsuario: tryCatchDatos(disponibilidadUsuario),
    registroGratuito: tryCatchDatos(registroGratuito),
};
