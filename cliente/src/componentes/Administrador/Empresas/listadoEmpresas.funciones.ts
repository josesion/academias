import type { FilaEmpresa } from "../../../servicio/empresas.fetch";

/** Devuelve la clase visual correspondiente al estado de la empresa. */
export const claseEstadoEmpresa = (estado: string): string => {
  const normalizado = estado.toLowerCase();
  if (["activo", "activa", "activos", "activas"].includes(normalizado)) {
    return "empresa_estado--activo";
  }
  if (["inactivo", "inactiva", "inactivos", "inactivas"].includes(normalizado)) {
    return "empresa_estado--inactivo";
  }
  return "empresa_estado--otro";
};

/** Indica si una empresa necesita la acción de reactivación. */
export const empresaEstaInactiva = (estado: string): boolean =>
  ["inactivo", "inactiva", "inactivos", "inactivas"].includes(estado.toLowerCase());

/** Presenta las redes de contacto disponibles para una empresa. */
export const redesEmpresaTexto = (empresa: FilaEmpresa): string => {
  const partes = [
    empresa.whatsapp ? `WhatsApp: ${empresa.whatsapp}` : null,
    empresa.instagram ? `Instagram: ${empresa.instagram}` : null,
    empresa.facebook ? `Facebook: ${empresa.facebook}` : null,
  ].filter(Boolean);

  return partes.length > 0 ? partes.join(" · ") : "Sin redes cargadas";
};