import "./logo.css";
import logoImage from "./logo-web.webp";

type LogoProps = {
  size?: number; // Representará el ancho en este formato horizontal
};

export const Logo = ({ size = 250 }: LogoProps) => {
  return (
    <div
      className="logo_contenedor"
      style={{
        width: `${size}px`,
      }}
    >
      <div className="logo_resplandor"></div>

      <img
        src={logoImage}
        alt="ELPHIS"
        className="logo_imagen"
        // Relación real del logo horizontal: 1536×1024 (3:2).
        width={size}
        height={Math.round(size / 1.5)}
        loading="eager" // Al ser navbar, carga inmediata
      />
    </div>
  );
};
