import { SECCIONES_USUARIO } from "../componentes/MenuNav/menu.config";
import { puedeVer } from "../componentes/MenuNav/menu.permisos";
import { ORDEN_PLANES, type TipoPlan } from "../componentes/MenuNav/menu.types";
import type {
  CondicionAccesoAyuda,
  ContextoAccesoAyuda,
  GuiaAyuda,
  PasoRecorridoAyuda,
  RolAyuda,
} from "../tipadosTs/ayuda.typado";
import { GUIAS_AYUDA, RECORRIDO_PUESTA_MARCHA } from "./catalogoAyuda";

/** Normaliza rutas para comparar sin distinguir una barra final. */
export const normalizarRutaAyuda = (ruta: string): string =>
  ruta.replace(/\/+$/, "") || "/";

/** Indica si el contexto representa una sesión de escuela habilitada. */
const tieneSuscripcionHabilitada = (contexto: ContextoAccesoAyuda): boolean => {
  if (contexto.rol !== "usuario") return true;
  const estado = contexto.estado_suscripcion?.trim().toLowerCase();
  return Boolean(estado && estado !== "sin fecha" && estado !== "vencido");
};

/** Comprueba si el valor de plan pertenece al catálogo actual del menú. */
const esTipoPlan = (tipo: string | null | undefined): tipo is TipoPlan =>
  Boolean(tipo && Object.prototype.hasOwnProperty.call(ORDEN_PLANES, tipo));

/** Aplica las reglas reales de rol, plan, rubro y menú a un contenido de ayuda. */
export const puedeAccederPasoAyuda = (
  paso: CondicionAccesoAyuda & { ruta?: string },
  contexto: ContextoAccesoAyuda,
  rutaPermiso?: string,
): boolean => {
  if (paso.roles && !paso.roles.includes(contexto.rol as RolAyuda)) return false;
  if (!tieneSuscripcionHabilitada(contexto)) return false;
  if (paso.rubros && !paso.rubros.includes(contexto.rubro as "baile" | "gym")) {
    return false;
  }
  if (paso.planExacto && contexto.tipo !== paso.planExacto) return false;
  if (paso.planes && !esTipoPlan(contexto.tipo)) return false;
  if (paso.planes && !paso.planes.includes(contexto.tipo as TipoPlan)) return false;

  if (contexto.rol !== "usuario") return true;
  if (!esTipoPlan(contexto.tipo)) return false;

  const rutaControlada = paso.rutaPermiso ?? rutaPermiso ?? paso.ruta;
  if (!rutaControlada) return true;

  const rutaMenu = normalizarRutaAyuda(rutaControlada);
  const itemMenu = SECCIONES_USUARIO.flatMap((seccion) => seccion.items).find(
    (item) => normalizarRutaAyuda(item.ruta) === rutaMenu,
  );

  if (!itemMenu) return true;
  if (!puedeVer(itemMenu, contexto.tipo)) return false;
  if (contexto.rubro && itemMenu.ocultarEnRubro?.includes(contexto.rubro as "baile" | "gym")) {
    return false;
  }
  return true;
};

/** Devuelve guías y pasos que el rol actual puede abrir. */
export const obtenerGuiasDisponibles = (
  contexto: ContextoAccesoAyuda | null,
): GuiaAyuda[] => {
  if (!contexto || !(contexto.rol === "usuario" || contexto.rol === "alumno")) {
    return [];
  }

  return GUIAS_AYUDA.flatMap((guia) => {
    if (!guia.roles.includes(contexto.rol as RolAyuda)) return [];
    const pasos = guia.pasos.filter((paso) =>
      puedeAccederPasoAyuda(paso, contexto, guia.rutaPermiso ?? paso.ruta),
    );
    return pasos.length > 0 ? [{ ...guia, pasos }] : [];
  });
};

/** Devuelve solo las etapas del recorrido habilitadas para el usuario actual. */
export const obtenerRecorridoDisponible = (
  contexto: ContextoAccesoAyuda | null,
): PasoRecorridoAyuda[] => {
  if (!contexto || contexto.rol !== "usuario") return [];
  return RECORRIDO_PUESTA_MARCHA.filter((paso) =>
    puedeAccederPasoAyuda(paso, contexto),
  );
};