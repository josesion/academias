import { createContext } from "react";
import type { AyudaInteractivaContextValue } from "../tipadosTs/ayuda.typado";

export const AyudaInteractivaContext =
  createContext<AyudaInteractivaContextValue | null>(null);