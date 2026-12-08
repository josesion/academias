import { useRef } from "react";
import { ImExit } from "react-icons/im";
import { MenuUsuario } from "../../Logout/Logout";
import { useNavigate } from "react-router-dom";

interface Props {
  usuario: string;
  abierto: boolean;
  alternar: (clave: string) => void;
  cerrar: () => void;
  onLogout: () => void;
}

/**
 * Bloque "Mi Cuenta" del usuario y del alumno.
 *
 * El ítem es un `<button aria-expanded>` real (antes era un `<li onClick>` sin
 * foco, spec 014) y el panel se enlaza con `aria-controls`.
 *
 * @param usuario - Nombre del usuario conectado.
 * @param abierto - Si el panel está desplegado.
 * @param alternar - Abre o cierra el panel.
 * @param cerrar - Cierra el panel.
 * @param onLogout - Cierra la sesión.
 */
export const BloqueMiCuenta = ({
  usuario,
  abierto,
  alternar,
  cerrar,
  onLogout,
}: Props) => {
  const navigate = useNavigate();
  const idPanel = "menu_usuario_cliente";
  const botonMiCuentaRef = useRef<HTMLButtonElement>(null);

  const irAPerfil = () => {
    navigate("/user_perfil");
  };

  return (
    <>
      <li className="alinear">
        <button
          type="button"
          className="menu_control"
          ref={botonMiCuentaRef}
          onClick={() => alternar("salir")}
          aria-expanded={abierto}
          aria-controls={idPanel}
        >
          <ImExit size={20} color="#796d6d" />
          Mi Cuenta
        </button>
      </li>

      {abierto && (
        <MenuUsuario
          id={idPanel}
          ancla={botonMiCuentaRef.current}
          usuario={usuario}
          onCerrar={cerrar}
          onLogout={onLogout}
          onPerfil={irAPerfil}
        />
      )}
    </>
  );
};