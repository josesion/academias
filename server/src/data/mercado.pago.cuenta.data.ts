import { buscarExistenteEntidad } from "../hooks/buscarExistenteEntidad";
import { iudEntidadTransaction } from "../hooks/iudEntidadTRansaccion";
import { TipadoData } from "../tipados/tipado.data";

export interface CuentaMercadoPagoFila {
    id_escuela: number;
    mp_user_id: number | string;
    access_token_cifrado: string;
    refresh_token_cifrado: string;
    access_token_expira_en: Date | string;
    scope: string | null;
}

export interface EstadoMercadoPagoFila {
    state_hash: string;
    id_escuela: number;
    id_usuario: number;
    code_verifier_cifrado: string;
}

export interface GuardarCuentaMercadoPagoDatos {
    id_escuela: number;
    mp_user_id: string;
    access_token_cifrado: string;
    refresh_token_cifrado: string;
    access_token_expira_en: Date;
    scope: string | null;
}

/** Persiste el state de un solo uso y el verifier PKCE cifrado. */
const crearEstadoOAuth = async (datos: {
    state_hash: string;
    id_escuela: number;
    id_usuario: number;
    code_verifier_cifrado: string;
    expira_en: Date;
}): Promise<TipadoData<{ state_hash: string }>> => {
    const resultado = await iudEntidadTransaction(async (conn) => {
        await conn.execute(
            `DELETE FROM mercado_pago_oauth_estado
              WHERE expira_en <= NOW()
                 OR consumido_en <= DATE_SUB(NOW(), INTERVAL 1 DAY);`,
        );

        await conn.execute(
            `INSERT INTO mercado_pago_oauth_estado (
                state_hash,
                id_escuela,
                id_usuario,
                code_verifier_cifrado,
                expira_en
            ) VALUES (?, ?, ?, ?, ?);`,
            [
                datos.state_hash,
                datos.id_escuela,
                datos.id_usuario,
                datos.code_verifier_cifrado,
                datos.expira_en,
            ],
        );

        return { code: "OAUTH_ESTADO_CREADO" as const, state_hash: datos.state_hash };
    });

    if (resultado.error || !resultado.data || resultado.data.code !== "OAUTH_ESTADO_CREADO") {
        return {
            error: true,
            message: "No se pudo iniciar la vinculación de Mercado Pago",
            code: "OAUTH_ESTADO_CREAR_ERROR",
        };
    }

    return {
        error: false,
        message: "Solicitud OAuth iniciada",
        data: { state_hash: resultado.data.state_hash },
        code: "OAUTH_ESTADO_CREADO",
    };
};

/** Consume una sola vez el state vigente de la academia y el usuario iniciador. */
const consumirEstadoOAuth = async (datos: {
    state_hash: string;
}): Promise<TipadoData<EstadoMercadoPagoFila>> => {
    const resultado = await iudEntidadTransaction(async (conn) => {
        const [filas]: [EstadoMercadoPagoFila[], unknown] = await conn.execute(
            `SELECT state_hash, id_escuela, id_usuario, code_verifier_cifrado
               FROM mercado_pago_oauth_estado
              WHERE state_hash = ?
                AND expira_en > NOW()
                AND consumido_en IS NULL
              FOR UPDATE;`,
            [datos.state_hash],
        );

        if (filas.length === 0) {
            return { code: "OAUTH_ESTADO_INVALIDO" as const };
        }

        const [actualizacion]: [{ affectedRows: number }, unknown] = await conn.execute(
            `UPDATE mercado_pago_oauth_estado
                SET consumido_en = NOW(),
                    code_verifier_cifrado = ''
              WHERE state_hash = ?
                AND consumido_en IS NULL;`,
            [datos.state_hash],
        );

        if (actualizacion.affectedRows !== 1) {
            return { code: "OAUTH_ESTADO_INVALIDO" as const };
        }

        return { code: "OAUTH_ESTADO_CONSUMIDO" as const, estado: filas[0] };
    });

    if (resultado.error) {
        return {
            error: true,
            message: "No se pudo verificar el retorno de Mercado Pago",
            code: "OAUTH_ESTADO_ERROR",
        };
    }

    if (!resultado.data || resultado.data.code !== "OAUTH_ESTADO_CONSUMIDO") {
        return {
            error: true,
            message: "La solicitud OAuth venció o ya fue utilizada",
            code: "OAUTH_ESTADO_INVALIDO",
        };
    }

    return {
        error: false,
        message: "Retorno OAuth verificado",
        data: resultado.data.estado,
        code: "OAUTH_ESTADO_CONSUMIDO",
    };
};

/** Guarda o rota las credenciales cifradas de una academia. */
const guardarCuentaMercadoPago = async (
    datos: GuardarCuentaMercadoPagoDatos,
): Promise<TipadoData<{ id_escuela: number }>> => {
    const resultado = await iudEntidadTransaction(async (conn) => {
        await conn.execute(
            `INSERT INTO mercado_pago_cuenta_escuela (
                id_escuela,
                mp_user_id,
                access_token_cifrado,
                refresh_token_cifrado,
                access_token_expira_en,
                scope
            ) VALUES (?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                mp_user_id = VALUES(mp_user_id),
                access_token_cifrado = VALUES(access_token_cifrado),
                refresh_token_cifrado = VALUES(refresh_token_cifrado),
                access_token_expira_en = VALUES(access_token_expira_en),
                scope = VALUES(scope),
                updated_at = CURRENT_TIMESTAMP;`,
            [
                datos.id_escuela,
                datos.mp_user_id,
                datos.access_token_cifrado,
                datos.refresh_token_cifrado,
                datos.access_token_expira_en,
                datos.scope,
            ],
        );

        return { code: "CUENTA_MP_GUARDADA" as const, id_escuela: datos.id_escuela };
    });

    if (resultado.error || !resultado.data || resultado.data.code !== "CUENTA_MP_GUARDADA") {
        return {
            error: true,
            message: "No se pudo guardar la cuenta de Mercado Pago",
            code: "CUENTA_MP_GUARDAR_ERROR",
        };
    }

    return {
        error: false,
        message: "Cuenta de Mercado Pago vinculada",
        data: { id_escuela: resultado.data.id_escuela },
        code: "CUENTA_MP_GUARDADA",
    };
};

/** Lee los tokens cifrados de la cuenta vinculada, solo para uso del backend. */
const obtenerCuentaMercadoPago = async (
    id_escuela: number,
): Promise<TipadoData<CuentaMercadoPagoFila>> => {
    const slqEntidad = `SELECT
                            id_escuela,
                            mp_user_id,
                            access_token_cifrado,
                            refresh_token_cifrado,
                            access_token_expira_en,
                            scope
                        FROM mercado_pago_cuenta_escuela
                        WHERE id_escuela = ?;`;

    const resultado = await buscarExistenteEntidad<CuentaMercadoPagoFila>({
        slqEntidad,
        valores: [id_escuela],
        entidad: "CUENTA_MP_ESCOLAR",
    });

    if (resultado.code === "CUENTA_MP_ESCOLAR_EXISTE" && resultado.data) {
        return {
            error: false,
            message: "Cuenta de Mercado Pago encontrada",
            data: resultado.data,
            code: "CUENTA_MP_ESCOLAR_EXISTE",
        };
    }

    return {
        error: true,
        message: "La academia no tiene una cuenta de Mercado Pago vinculada",
        code: "CUENTA_MP_NO_CONECTADA",
    };
};

/** Resuelve la academia propietaria de una notificación mediante el seller ID del proveedor. */
const obtenerCuentaMercadoPagoPorVendedor = async (
    mp_user_id: string,
): Promise<TipadoData<{ id_escuela: number }>> => {
    const slqEntidad = `SELECT id_escuela
                        FROM mercado_pago_cuenta_escuela
                        WHERE mp_user_id = ?
                        LIMIT 1;`;
    const resultado = await buscarExistenteEntidad<{ id_escuela: number }>({
        slqEntidad,
        valores: [mp_user_id],
        entidad: "CUENTA_MP_VENDEDOR",
    });

    if (resultado.code === "CUENTA_MP_VENDEDOR_EXISTE" && resultado.data) {
        return {
            error: false,
            message: "Academia del vendedor identificada",
            data: resultado.data,
            code: "CUENTA_MP_VENDEDOR_EXISTE",
        };
    }

    if (resultado.code === "CUENTA_MP_VENDEDOR_NO_EXISTE") {
        return {
            error: false,
            message: "El vendedor notificado no está conectado a una academia",
            code: "CUENTA_MP_VENDEDOR_NO_EXISTE",
        };
    }

    return {
        error: true,
        message: "No se pudo identificar la academia del vendedor notificado",
        code: "ERROR_SERVIDOR",
    };
};

/** Elimina las credenciales locales de Mercado Pago de la academia. */
const desconectarCuentaMercadoPago = async (
    id_escuela: number,
): Promise<TipadoData<{ id_escuela: number }>> => {
    const resultado = await iudEntidadTransaction(async (conn) => {
        const [cuentas]: [Array<{ id_escuela: number }>, unknown] = await conn.execute(
            `SELECT id_escuela
               FROM mercado_pago_cuenta_escuela
              WHERE id_escuela = ?
              FOR UPDATE;`,
            [id_escuela],
        );

        if (cuentas.length === 0) {
            return { code: "CUENTA_MP_DESCONECTADA" as const, id_escuela };
        }

        const [pendientes]: [Array<{ referencia_interna: string }>, unknown] = await conn.execute(
            `SELECT referencia_interna
               FROM pagos_online
              WHERE id_escuela = ?
                AND estado = 'pendiente'
                AND id_caja IS NOT NULL
              LIMIT 1
              FOR UPDATE;`,
            [id_escuela],
        );

        if (pendientes.length > 0) {
            return {
                code: "CUENTA_MP_PAGOS_PENDIENTES" as const,
                referencia_interna: pendientes[0].referencia_interna,
            };
        }

        await conn.execute(
            `DELETE FROM mercado_pago_cuenta_escuela WHERE id_escuela = ?;`,
            [id_escuela],
        );

        return { code: "CUENTA_MP_DESCONECTADA" as const, id_escuela };
    });

    if (resultado.error || !resultado.data || resultado.data.code !== "CUENTA_MP_DESCONECTADA") {
        if (!resultado.error && resultado.data?.code === "CUENTA_MP_PAGOS_PENDIENTES") {
            return {
                error: true,
                message: `No se puede desconectar Mercado Pago mientras haya pagos pendientes. Referencia: ${resultado.data.referencia_interna}`,
                code: "CUENTA_MP_PAGOS_PENDIENTES",
            };
        }

        return {
            error: true,
            message: "No se pudo desconectar la cuenta de Mercado Pago",
            code: "CUENTA_MP_DESCONECTAR_ERROR",
        };
    }

    return {
        error: false,
        message: "Cuenta de Mercado Pago desconectada",
        data: { id_escuela: resultado.data.id_escuela },
        code: "CUENTA_MP_DESCONECTADA",
    };
};

export const method = {
    crearEstadoOAuth,
    consumirEstadoOAuth,
    guardarCuentaMercadoPago,
    obtenerCuentaMercadoPago,
    obtenerCuentaMercadoPagoPorVendedor,
    desconectarCuentaMercadoPago,
};
