import { useEffect } from "react";

import type { PlanPublico } from "../../../hooks/publico/usePlanesPublicos";
import { SITE_URL } from "./seo.constantes";
import { quitarJsonLd, upsertJsonLd } from "./useSeoPagina";

/** `id` fijo para reemplazar el bloque al navegar y no duplicarlo. */
const ID_JSON_LD = "seo-jsonld-software";

interface JsonLdSoftwareProps {
  planes: PlanPublico[];
  carga: boolean;
  error: string | null;
}

/**
 * Declara `SoftwareApplication` con un `Offer` por plan visible.
 *
 * Los precios salen de la API (`usePlanesPublicos`); si la carga falla o no
 * hay planes, el bloque se elimina para no publicar datos viejos o inventados.
 */
export const JsonLdSoftware = ({ planes, carga, error }: JsonLdSoftwareProps) => {
  useEffect(() => {
    if (carga || error) {
      quitarJsonLd(ID_JSON_LD);
      return;
    }

    upsertJsonLd(ID_JSON_LD, {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: "ELPHIS",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: `${SITE_URL}/`,
      description:
        "Software de gestión para academias de baile y gimnasios.",
      publisher: { "@id": `${SITE_URL}/#organization` },
      // Sin planes cargados se publica la app sin ofertas: nunca se inventan
      // precios ni se dejan datos viejos.
      ...(planes.length > 0
        ? {
            offers: planes.map((plan) => ({
              "@type": "Offer",
              name: plan.tipo,
              description: plan.descripcion,
              price: String(plan.precio),
              priceCurrency: "ARS",
              availability: "https://schema.org/InStock",
              url: `${SITE_URL}/#planes`,
            })),
          }
        : {}),
    });

    return () => quitarJsonLd(ID_JSON_LD);
  }, [planes, carga, error]);

  return null;
};
