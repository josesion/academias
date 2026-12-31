import { NavLink } from "react-router-dom";
import { LuCircleHelp, LuHouse, LuMessagesSquare } from "react-icons/lu";
import { useChatNoLeidos } from "../../../contexto/chatPrivadoNoLeidos.context";

interface Props {
  cerrarMenu: () => void;
}

/** Renderiza las opciones de navegación disponibles para el alumno. */
export const VistaAlumno = ({ cerrarMenu }: Props) => {
  const { conteos } = useChatNoLeidos();
  const cantidad = conteos.totalNoLeidos;
  const etiquetaMensajes = `${cantidad} mensaje${cantidad === 1 ? "" : "s"} sin leer`;

  return (
    <>
      <li className="menu-item alinear">
        <NavLink className="menu_control" to="/alumno_principal" onClick={cerrarMenu}>
          <LuHouse size={20} aria-hidden="true" />
          <span>Panel principal</span>
        </NavLink>
      </li>
      <li className="menu-item alinear menu_principal">
        <NavLink
          className="menu_control menu_control--chat"
          to="/alumno_chat"
          onClick={cerrarMenu}
          aria-label={`Sala de chats${cantidad > 0 ? `, ${etiquetaMensajes}` : ""}`}
        >
          <span className="menu_principal_contenido">
            <LuMessagesSquare size={20} aria-hidden="true" />
            <span>Sala de chats</span>
          </span>
          {cantidad > 0 && (
            <span className={`menu_chat_no_leidos${cantidad > 99 ? " menu_chat_no_leidos--amplio" : ""}`} aria-hidden="true">
              {cantidad > 99 ? "99+" : cantidad}
            </span>
          )}
        </NavLink>
      </li>
      <li className="menu-item alinear menu_principal">
        <NavLink className="menu_control" to="/ayuda" onClick={cerrarMenu}>
          <LuCircleHelp size={20} aria-hidden="true" />
          <span>Ayuda</span>
        </NavLink>
      </li>
    </>
  );
};