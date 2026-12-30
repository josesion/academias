export const OPCIONES_ESTADO_PLANES = [
  { id: "activo", nombre: "Activo" },
  { id: "inactivo", nombre: "Inactivo" },
];

/** Redacta la acción que confirma el modal de cambio de estado. */
export const textoConfirmacionEstadoPlan = (estado: string | null): string =>
  estado === "activo" ? "dar de baja este plan SaaS" : "dar de alta este plan SaaS";