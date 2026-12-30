import { useMemo, useRef } from "react";
import { ImExit } from "react-icons/im";

import { SECCIONES_ADMINISTRADOR } from "../menu.config";
import { filtrarSecciones } from "../menu.permisos";
import type { TipoPlan } from "../menu.types";
import { SeccionDesplegable } from "./SeccionDesplegable";
import { MenuUsuario } from "../../Logout/Logout";

interface Props {
  usuario: string;
  tipo?: TipoPlan | null;
  seccionAbierta: string | null;
  alternarSeccion: (clave: string) => void;
  /** Cierra el menú móvil al navegar sin ocultar el grupo actual. */
  cerrarMenu: () => void;
  cerrar: () => void;
  onLogout: () => void;
}

/**
 * Menú del administrador.
 *
 * Los destinos están agrupados por área, y el bloque de cuenta queda separado
 * de la navegación operativa.
 *
 * @param usuario - Nombre del usuario que se muestra en el bloque Mi Cuenta.
 * @param tipo - Plan del administrador (filtra qué secciones ve).
 * @param seccionAbierta - Clave de la sección desplegada, o `null`.
 * @param alternarSeccion - Abre o cierra una sección del menú.
 * @param cerrarMenu - Cierra el submenú y el menú móvil al navegar.
 * @param cerrar - Cierra el bloque de Mi Cuenta.
 * @param onLogout - Cierra la sesión.
 */
export const VistaAdministrador = ({
  usuario,
  tipo,
  seccionAbierta,
  alternarSeccion,
  cerrarMenu,
  cerrar,
  onLogout,
}: Props) => {
  const secciones = useMemo(
    () => filtrarSecciones(SECCIONES_ADMINISTRADOR, tipo),
    [tipo],
  );

  const idMiCuenta = "menu_usuario_admin";
  const botonMiCuentaRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      {/* Destinos administrativos agrupados por área */}
      {secciones.map((seccion) => (
        <SeccionDesplegable
          key={seccion.clave}
          seccion={seccion}
          abierta={seccionAbierta === seccion.clave}
          alternar={alternarSeccion}
          cerrarMenu={cerrarMenu}
        />
      ))}

      <li className="menu_admin_separador">Cuenta</li>

      {/* Acciones de cuenta separadas de los destinos administrativos */}
      <li className="alinear menu_admin_cuenta">
        <button
          type="button"
          className="menu_control"
          ref={botonMiCuentaRef}
          onClick={() => alternarSeccion("salir")}
          aria-expanded={seccionAbierta === "salir"}
          aria-controls={idMiCuenta}
        >
          <ImExit size={20} color="#796d6d" />
          Mi Cuenta
        </button>
      </li>

      {seccionAbierta === "salir" && (
        <MenuUsuario
          id={idMiCuenta}
          ancla={botonMiCuentaRef.current}
          usuario={usuario}
          onCerrar={cerrar}
          onLogout={onLogout}
        />
      )}
    </>
  );
};