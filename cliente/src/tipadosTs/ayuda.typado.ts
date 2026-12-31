import type { ReactNode } from "react";
import type { TipoPlan } from "../componentes/MenuNav/menu.types";

export type RolAyuda = "usuario" | "alumno";
export type RubroAyuda = "baile" | "gym";
export type PreparacionAyuda =
  | "abm-alta"
  | "abm-filtros"
  | "flyer-alta"
  | "chat-gestion"
  | "chat-gestion-alta"
  | "chat-categoria-alta"
  | "historial-caja-libro-diario"
  | "inscripcion-rapida"
  | "abrir-pin"
  | "abrir-qr";

export interface ContextoAccesoAyuda {
  rol: string;
  tipo?: string | null;
  rubro?: string | null;
  estado_suscripcion?: string | null;
}

export interface CondicionAccesoAyuda {
  roles?: readonly RolAyuda[];
  rutaPermiso?: string;
  planes?: readonly TipoPlan[];
  planExacto?: TipoPlan;
  rubros?: readonly RubroAyuda[];
}

export interface PasoAyuda extends CondicionAccesoAyuda {
  id: string;
  ruta: string;
  dataTour: string;
  titulo: string;
  descripcion: string;
  preparacion?: PreparacionAyuda;
  esperaDestinoMs?: number;
}

export interface PasoGuiaSeccion extends CondicionAccesoAyuda {
  numero: number;
  titulo: string;
  descripcion: ReactNode;
  imagen?: string;
  nota?: ReactNode;
}

export interface GuiaAyuda {
  id: string;
  entidad: string;
  flujo: string;
  titulo: string;
  descripcion: string;
  roles: readonly RolAyuda[];
  rutaPermiso?: string;
  documentacionRuta?: string;
  pasos: readonly PasoAyuda[];
}

export interface PasoRecorridoAyuda extends PasoAyuda {
  etapa: string;
}

export interface EstadoTourAyuda {
  titulo: string;
  pasos: readonly PasoAyuda[];
  indice: number;
}

export interface AyudaInteractivaContextValue {
  estadoTour: EstadoTourAyuda | null;
  pasoActual: PasoAyuda | null;
  etiquetaPaso: string;
  iniciarGuia: (id: string) => void;
  iniciarRecorrido: () => void;
  anterior: () => void;
  siguiente: () => void;
  saltarGuia: () => void;
  finalizarGuia: () => void;
  omitirPasoAusente: () => void;
}

export type PreparacionTour<Argumento = undefined> = (
  argumento: Argumento,
) => void | Promise<void>;