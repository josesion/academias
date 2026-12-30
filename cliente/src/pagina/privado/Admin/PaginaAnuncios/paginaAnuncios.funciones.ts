export const OPCIONES_MEDIA = [
  { valor: "imagen", etiqueta: "Imágenes" },
  { valor: "video", etiqueta: "Videos" },
];

export const OPCIONES_CONTACTO = [
  { valor: "whatsapp", etiqueta: "WhatsApp" },
  { valor: "facebook", etiqueta: "Facebook" },
  { valor: "instagram", etiqueta: "Instagram" },
];

/** Indica si hay al menos un filtro activo en el listado de anuncios. */
export const hayFiltrosAnuncios = (filtros: {
  razon_social?: string;
  tipo_media?: string;
  tipo_contacto?: string;
  fecha_desde?: string;
  fecha_hasta?: string;
}): boolean => Boolean(
  filtros.razon_social ||
  filtros.tipo_media ||
  filtros.tipo_contacto ||
  filtros.fecha_desde ||
  filtros.fecha_hasta
);