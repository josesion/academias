import { TipadoData } from "../tipados/tipado.data";

interface FetchMercadoPagoParametros {
    accessToken?: string;
    endpoint: string;
    method: "GET" | "POST";
    body?: Record<string, unknown>;
    headers?: Record<string, string>;
}

/**
 * Envía una solicitud autenticada a la API de Mercado Pago.
 *
 * @async
 * @function fetchMercadoPago
 * @template T Tipo esperado para la respuesta JSON.
 * @param {FetchMercadoPagoParametros} parametros - Credencial, endpoint y datos de la solicitud.
 * @returns {Promise<TipadoData<T>>} Respuesta de Mercado Pago con el contrato común.
 */
export const fetchMercadoPago = async <T>(
    parametros: FetchMercadoPagoParametros,
): Promise<TipadoData<T>> => {
    let respuesta: globalThis.Response;

    try {
        respuesta = await fetch(`https://api.mercadopago.com${parametros.endpoint}`, {
            method: parametros.method,
            headers: {
                ...(parametros.accessToken
                    ? { Authorization: `Bearer ${parametros.accessToken}` }
                    : {}),
                Accept: "application/json",
                "Content-Type": "application/json",
                ...parametros.headers,
            },
            ...(parametros.body === undefined ? {} : { body: JSON.stringify(parametros.body) }),
            signal: AbortSignal.timeout(15000),
        });
    } catch {
        return {
            error: true,
            message: "No se pudo conectar con Mercado Pago",
            code: "MERCADO_PAGO_NO_DISPONIBLE",
        };
    }

    let respuestaMercadoPago: T;

    try {
        respuestaMercadoPago = await respuesta.json() as T;
    } catch {
        return {
            error: true,
            message: "Mercado Pago devolvió una respuesta inválida",
            code: "MERCADO_PAGO_RESPUESTA_INVALIDA",
        };
    }

    if (!respuesta.ok) {
        // El cuerpo de error de Mercado Pago no incluye tokens ni credenciales:
        // solo se conserva para diagnóstico (error, mensaje y causas).
        const cuerpoError = respuestaMercadoPago as unknown as {
            error?: unknown;
            message?: unknown;
            status?: unknown;
            cause?: unknown;
        };
        const detalle = {
            endpoint: parametros.endpoint,
            status: respuesta.status,
            error: typeof cuerpoError?.error === "string" ? cuerpoError.error : undefined,
            message: typeof cuerpoError?.message === "string" ? cuerpoError.message : undefined,
            cause: Array.isArray(cuerpoError?.cause)
                ? cuerpoError.cause.map((item) => {
                    if (item && typeof item === "object" && "code" in item) {
                        return String((item as { code?: unknown }).code);
                    }
                    return undefined;
                }).filter(Boolean)
                : undefined,
        };

        if (respuesta.status === 404) {
            return {
                error: true,
                message: "Mercado Pago no encontró el recurso solicitado",
                code: "MERCADO_PAGO_RECURSO_NO_ENCONTRADO",
                detail: detalle,
            };
        }

        return {
            error: true,
            message: "Mercado Pago rechazó la solicitud; verifica las credenciales y los datos enviados",
            code: "MERCADO_PAGO_SOLICITUD_FALLIDA",
            detail: detalle,
        };
    }

    return {
        error: false,
        message: "Respuesta recibida correctamente de Mercado Pago",
        data: respuestaMercadoPago,
        code: "MERCADO_PAGO_OK",
    };
};
