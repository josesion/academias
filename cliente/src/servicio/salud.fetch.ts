import { apiFetch, type ApiResponse } from "../utils/apiFetch";
import { PAGINA } from "./variables.globales";

export interface GrupoAlertas<T> {
  cantidad: number;
  registros: T[];
}

export interface AlertaConsultaLenta {
  sql: string;
  duracionMs: number;
  fecha: string;
  nivel: "advertencia" | "critico";
}

export interface AlertaRespuestaHttp {
  metodo: string;
  ruta: string;
  statusCode: number;
  duracionMs: number;
  fecha: string;
  id_escuela?: number | string;
}

export interface AlertaErrorHttp500 {
  metodo?: string;
  ruta?: string;
  statusCode: 500;
  mensaje: string;
  fecha: string;
}

export interface DiagnosticoSalud {
  mysql: {
    estado: "ok" | "error";
    latenciaMs: number;
    pool: {
      disponible: boolean;
      conexionesTotales: number | null;
      conexionesLibres: number | null;
      conexionesEnCola: number | null;
    };
  };
  node: {
    uptime: number;
    memoriaMb: {
      rss: number;
      heapUsed: number;
      heapTotal: number;
    };
  };
  alertas: {
    consultasLentas: GrupoAlertas<AlertaConsultaLenta>;
    respuestasHttp: GrupoAlertas<AlertaRespuestaHttp>;
    errores500: GrupoAlertas<AlertaErrorHttp500>;
  };
}

/** Consulta el diagnóstico del servidor y las alertas retenidas en memoria. */
export const obtenerDiagnosticoSalud = (): Promise<ApiResponse<DiagnosticoSalud>> =>
  apiFetch<DiagnosticoSalud>(`${PAGINA}api/admin/salud`, { method: "GET" });

/** Solicita vaciar los buffers de alertas de telemetría del servidor. */
export const limpiarAlertasSalud = (): Promise<ApiResponse<void>> =>
  apiFetch<void>(`${PAGINA}api/admin/salud/alertas`, { method: "DELETE" });