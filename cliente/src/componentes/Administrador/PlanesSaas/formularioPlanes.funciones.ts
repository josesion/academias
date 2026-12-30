export type TipoPlanSaaS = "basico" | "intermedio" | "premium";

export interface PlanOpcion {
  id: TipoPlanSaaS;
  nombre: string;
}

export const PLANES_OPCIONES: PlanOpcion[] = [
  { id: "basico", nombre: "Básico" },
  { id: "intermedio", nombre: "Intermedio" },
  { id: "premium", nombre: "Premium" },
];