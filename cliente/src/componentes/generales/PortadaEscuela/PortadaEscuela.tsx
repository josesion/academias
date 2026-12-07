import { useReducer } from "react";

import { SpinnerTarjeta } from "../../Metricas/SipinnerMetricas/SpinnerTajetas";
import { portadaEscuelaReducer } from "../../../reducers/portadaEscuela.reducer";
import "./portadaEscuela.css";

interface PortadaEscuelaProps {
  /** URL pública de la portada; si falta, puede usarse la predeterminada del rubro. */
  url?: string | null;
  /** Rubro de la escuela para seleccionar la portada predeterminada. */
  rubro?: string | null;
  /** Clase visual que define el tamaño y el estilo propios de cada vista. */
  className?: string;
  /** Estrategia de carga de la imagen. */
  loading?: "eager" | "lazy";
  /** Estrategia de decodificación de la imagen. */
  decoding?: "async" | "sync" | "auto";
  /** Texto que acompaña al spinner mientras carga la imagen. */
  textoCarga?: string;
  /** Muestra el fallback cuando falta la URL o la imagen no carga. */
  mostrarFallback?: boolean;
}

/**
 * Presenta una portada de escuela y gestiona su carga, error y fallback.
 * El contenedor recibe una clase externa para conservar el diseño específico de cada vista.
 *
 * @param props - URL, estilo del contenedor y comportamiento del fallback.
 * @returns La franja de portada o el fallback disponible, o `null` si debe ocultarse.
 */
export const PortadaEscuela = ({
  url,
  rubro,
  className,
  loading = "lazy",
  decoding,
  textoCarga = "Cargando portada...",
  mostrarFallback = true,
}: PortadaEscuelaProps) => {
  const urlPortada = url?.trim() || null;
  const urlRespaldo =
    rubro === "gym"
      ? "/diseno/portada_gym.jpg"
      : rubro === "baile"
        ? "/diseno/portada_baile.jpg"
        : null;
  const clasesContenedor = ["portada_escuela", className].filter(Boolean).join(" ");

  if (!urlPortada) {
    return mostrarFallback ? (
      <div className={clasesContenedor} aria-hidden="true">
        {urlRespaldo && (
          <img
            className="portada_escuela_imagen"
            src={urlRespaldo}
            alt=""
            loading={loading}
            decoding={decoding}
          />
        )}
      </div>
    ) : null;
  }

  return (
    <PortadaEscuelaConImagen
      key={urlPortada}
      url={urlPortada}
      urlRespaldo={urlRespaldo}
      className={clasesContenedor}
      loading={loading}
      decoding={decoding}
      textoCarga={textoCarga}
      mostrarFallback={mostrarFallback}
    />
  );
};

interface PortadaEscuelaConImagenProps {
  url: string;
  urlRespaldo: string | null;
  className: string;
  loading: "eager" | "lazy";
  decoding?: "async" | "sync" | "auto";
  textoCarga: string;
  mostrarFallback: boolean;
}

/** Renderiza la imagen y su estado de carga dentro de la franja visual. */
const PortadaEscuelaConImagen = ({
  url,
  urlRespaldo,
  className,
  loading,
  decoding,
  textoCarga,
  mostrarFallback,
}: PortadaEscuelaConImagenProps) => {
  const [estadoImagen, dispatch] = useReducer(portadaEscuelaReducer, "cargando");

  if (estadoImagen === "error") {
    if (!mostrarFallback) return null;

    return (
      <div className={className} aria-hidden="true">
        {urlRespaldo && (
          <img
            className="portada_escuela_imagen"
            src={urlRespaldo}
            alt=""
            loading={loading}
            decoding={decoding}
          />
        )}
      </div>
    );
  }

  return (
    <div className={className} aria-hidden={estadoImagen !== "cargando"}>
      {estadoImagen === "cargando" && (
        <div className="portada_escuela_cargando" role="status" aria-label="Cargando portada">
          <SpinnerTarjeta texto={textoCarga} />
        </div>
      )}
      {estadoImagen !== "error" && (
        <img
          className={`portada_escuela_imagen${estadoImagen === "cargando" ? " portada_escuela_imagen_cargando" : ""}`}
          src={url}
          alt=""
          loading={loading}
          decoding={decoding}
          onLoad={() => dispatch({ type: "CARGA_OK" })}
          onError={() => dispatch({ type: "CARGA_ERROR" })}
        />
      )}
    </div>
  );
};