export interface OpcionRol {
  valor: string;
  etiqueta: string;
}

export const OPCIONES_ROL: OpcionRol[] = [
  { valor: "usuario", etiqueta: "Usuario" },
  { valor: "alumno", etiqueta: "Alumno" },
];