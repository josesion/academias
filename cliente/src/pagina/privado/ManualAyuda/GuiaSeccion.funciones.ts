import type {
  ContextoAccesoAyuda,
  PasoGuiaSeccion,
  RolAyuda,
} from "../../../tipadosTs/ayuda.typado";
import { puedeAccederPasoAyuda } from "../../../ayuda/catalogoAyuda.funciones";

const ROLES_PAGINA_MANUAL = ["usuario"] as const;

/** Filtra los pasos escritos por los permisos actuales y renumera los visibles. */
export const filtrarPasosGuia = (
  pasos: readonly PasoGuiaSeccion[],
  contexto: ContextoAccesoAyuda | null,
  rolesPagina: readonly RolAyuda[] = ROLES_PAGINA_MANUAL,
): PasoGuiaSeccion[] => {
  if (!contexto || !rolesPagina.includes(contexto.rol as RolAyuda)) return [];
  return pasos
    .filter((paso) => puedeAccederPasoAyuda(paso, contexto))
    .map((paso, indice) => ({ ...paso, numero: indice + 1 }));
};

/** Construye la ruta pública de la imagen asociada a un paso de la guía. */
export const obtenerRutaImagenGuia = (
  carpetaImagenes: string,
  imagen: string,
): string => `/imagenesayuda/${carpetaImagenes}/${imagen}.png`;