import { useMemo } from "react";
import { useLocation } from "react-router-dom";

import { obtenerSeoRuta } from "./seo.rutas";
import { useSeoPagina } from "./useSeoPagina";

/**
 * Aplica los metadatos de la ruta activa una sola vez por navegación.
 * Se monta dentro de `BrowserRouter` y antes de `Routes`.
 */
export const GestorSeo = () => {
  const { pathname } = useLocation();
  const seo = useMemo(() => obtenerSeoRuta(pathname), [pathname]);

  useSeoPagina(seo);

  return null;
};
