import { PAGINA } from "../variables.globales";
import { apiFetch, type ApiResponse } from "../../utils/apiFetch";

export interface RegistroGratuitoDatos {
  razon_social: string;
  direccion: string;
  celular: string;
  correo: string;
  rubro: "baile" | "gym";
  dni_propietario: number;
  nombre_propietario: string;
  apellido_propietario: string;
  usuario: string;
  descripcion?: string;
  imagen?: File;
  portada?: File;
}

export interface RegistroGratuitoResultado {
  id_escuela: number;
  id_usuario: number;
}

/** Envía los datos de registro, logo y portada opcionales en una única solicitud multipart. */
export const registrarEscuelaGratuita = async (
  datos: RegistroGratuitoDatos
): Promise<ApiResponse<RegistroGratuitoResultado>> => {
  const { imagen, portada, ...campos } = datos;
  const formData = new FormData();
  Object.entries(campos).forEach(([campo, valor]) => {
    if (valor !== undefined) formData.append(campo, String(valor));
  });
  if (imagen) formData.append("imagen", imagen);
  if (portada) formData.append("portada", portada);

  return await apiFetch<RegistroGratuitoResultado>(`${PAGINA}api/registro-escuela-gratuita`, {
    method: "POST",
    body: formData,
  });
};

export const verificarDisponibilidadUsuario = async (
  usuario: string,
  signal?: AbortSignal
): Promise<ApiResponse<{ disponible: boolean; usuario: string }>> => {
  return await apiFetch<{ disponible: boolean; usuario: string }>(
    `${PAGINA}api/registro-escuela-gratuita/disponible-usuario/${encodeURIComponent(usuario)}`,
    {
      method: "GET",
      signal,
    }
  );
};
