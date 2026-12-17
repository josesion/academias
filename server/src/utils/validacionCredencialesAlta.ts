import bcrypt from "bcryptjs";
import logger from "./logger";

type EstadoCredenciales = "VALIDAS" | "CONTRASENA_INVALIDA" | "NO_VALIDABLE";

type CredencialesAlmacenadas = {
    idUsuario: number | string;
    hashContrasena: string;
};

interface ValidarCredencialesAltaParams {
    idUsuario: number;
    usuario: string;
    contrasena: string;
    cantidadDigitos: number;
    contexto: string;
    consultarCredenciales: (datos: { usuario: string; contrasena: string }) => Promise<CredencialesAlmacenadas | undefined>;
    actualizarContrasena: (idUsuario: number, contrasena: string) => Promise<boolean>;
}

const MAX_INTENTOS_VALIDACION_CREDENCIALES = 5;

/** Genera una contraseña temporal con la cantidad de dígitos indicada. */
const generarContrasenaAleatoria = (cantidadDigitos: number): string =>
    Array.from({ length: cantidadDigitos }, () => Math.floor(Math.random() * 10)).join("");

/**
 * Comprueba que el usuario consultado corresponda a la cuenta y que su hash valide la contraseña.
 *
 * @async
 * @function comprobarCredenciales
 * @param {number} idUsuario - Identificador esperado de la cuenta recién creada.
 * @param {string} usuario - Nombre de usuario que se validará.
 * @param {string} contrasena - Contraseña temporal que se validará.
 * @param {ValidarCredencialesAltaParams["consultarCredenciales"]} consultarCredenciales - Consulta adaptada por el servicio llamador.
 * @returns {Promise<EstadoCredenciales>} Resultado de la comparación de la cuenta y la contraseña.
 */
const comprobarCredenciales = async (
    idUsuario: number,
    usuario: string,
    contrasena: string,
    consultarCredenciales: ValidarCredencialesAltaParams["consultarCredenciales"]
): Promise<EstadoCredenciales> => {
    if (!Number.isSafeInteger(idUsuario) || idUsuario <= 0 || !contrasena) {
        return "NO_VALIDABLE";
    }

    const credencialesAlmacenadas = await consultarCredenciales({ usuario, contrasena });
    if (!credencialesAlmacenadas || Number(credencialesAlmacenadas.idUsuario) !== idUsuario) {
        return "NO_VALIDABLE";
    }

    return await bcrypt.compare(contrasena, credencialesAlmacenadas.hashContrasena)
        ? "VALIDAS"
        : "CONTRASENA_INVALIDA";
};

/**
 * Registra en `logs_eventos` cualquier fallo durante la validación de credenciales de un alta.
 *
 * @function registrarFalloCredenciales
 * @param {number} idUsuario - Identificador de la cuenta asociada al evento.
 * @param {string} contexto - Alta en la que ocurrió la validación.
 * @param {number} intentos - Cantidad de validaciones fallidas.
 * @param {string} motivo - Estado o causa técnica del fallo.
 * @param {boolean} recuperado - Indica si un intento posterior confirmó las credenciales.
 * @returns {void}
 */
const registrarFalloCredenciales = (
    idUsuario: number,
    contexto: string,
    intentos: number,
    motivo: string,
    recuperado: boolean
): void => {
    logger.error("[ALTA_CREDENCIALES] Falló la prevalidación de credenciales temporales.", {
        origen: "servidor",
        id_usuario: idUsuario,
        codigo: "ALTA_CREDENCIALES_NO_VALIDAS",
        motivo,
        mensaje: `Contexto: ${contexto}; intentos de validación: ${intentos}/${MAX_INTENTOS_VALIDACION_CREDENCIALES}; recuperado: ${recuperado}.`
    });
};

/**
 * Valida credenciales de una cuenta recién creada y, si el hash no coincide, las regenera y reintenta.
 *
 * @async
 * @function validarYRepararCredencialesAlta
 * @param {ValidarCredencialesAltaParams} parametros - Cuenta, credenciales y operaciones específicas de consulta y actualización.
 * @param {number} parametros.cantidadDigitos - Cantidad de dígitos de las contraseñas regeneradas.
 * @returns {Promise<string | undefined>} Contraseña confirmada o `undefined` si no pudo validarse.
 */
export const validarYRepararCredencialesAlta = async ({
    idUsuario,
    usuario,
    contrasena,
    cantidadDigitos,
    contexto,
    consultarCredenciales,
    actualizarContrasena
}: ValidarCredencialesAltaParams): Promise<string | undefined> => {
    let contrasenaActual = contrasena;
    let intentosFallidos = 0;
    let motivoFinal = "NO_VALIDABLE";

    if (!Number.isSafeInteger(cantidadDigitos) || cantidadDigitos <= 0) {
        registrarFalloCredenciales(idUsuario, contexto, intentosFallidos, "CANTIDAD_DIGITOS_INVALIDA", false);
        return undefined;
    }

    try {
        for (let intento = 1; intento <= MAX_INTENTOS_VALIDACION_CREDENCIALES; intento++) {
            const estado = await comprobarCredenciales(
                idUsuario,
                usuario,
                contrasenaActual,
                consultarCredenciales
            );
            if (estado === "VALIDAS") {
                if (intentosFallidos > 0) {
                    registrarFalloCredenciales(idUsuario, contexto, intentosFallidos, motivoFinal, true);
                }
                return contrasenaActual;
            }

            intentosFallidos++;
            motivoFinal = estado;
            if (estado !== "CONTRASENA_INVALIDA" || intento === MAX_INTENTOS_VALIDACION_CREDENCIALES) break;

            const nuevaContrasena = generarContrasenaAleatoria(cantidadDigitos);
            const actualizacionExitosa = await actualizarContrasena(idUsuario, nuevaContrasena);
            if (!actualizacionExitosa) {
                motivoFinal = "ERROR_ACTUALIZACION_CONTRASENA";
                break;
            }

            contrasenaActual = nuevaContrasena;
        }
    } catch {
        motivoFinal = "ERROR_INESPERADO_PREVALIDACION";
    }

    registrarFalloCredenciales(idUsuario, contexto, intentosFallidos, motivoFinal, false);
    return undefined;
};