import type { TipoContacto } from "../../../servicio/anuncios.fetch";

export interface OpcionContacto {
  valor: TipoContacto;
  etiqueta: string;
}

export const OPCIONES_CONTACTO: OpcionContacto[] = [
  { valor: "whatsapp", etiqueta: "WhatsApp" },
  { valor: "facebook", etiqueta: "Facebook" },
  { valor: "instagram", etiqueta: "Instagram" },
];