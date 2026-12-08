import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ImExit } from "react-icons/im";
import { VscAccount } from "react-icons/vsc";
import { FiUser } from "react-icons/fi";

import "./logout.css";

interface PropsMenuUsuario {
  usuario: string;
  onCerrar: () => void;
  onLogout: () => void;
  onPerfil?: () => void;
  ancla?: HTMLElement | null;
  /**
   * `id` del panel, para que el botón que lo abre pueda anunciarlo con
   * `aria-controls` (spec 014). Opcional: si no viene, el panel queda sin id.
   */
  id?: string;
}

/**
 * Panel de "Mi Cuenta": avatar del usuario, acceso a perfil y cerrar sesión.
 *
 * Se monta en `document.body` para que su tamaño y posicionamiento no dependan
 * de la lista ni del scroll del menú de navegación. Es un panel flotante, no
 * un modal: no tiene trampa de foco ni Escape (para eso está `useModalAccesible`),
 * solo se cierra con el backdrop o al elegir una opción.
 *
 * @param usuario - Nombre del usuario conectado.
 * @param onCerrar - Cierra el panel (click en el backdrop).
 * @param onLogout - Cierra la sesión.
 * @param onPerfil - Navega a la página de perfil (opcional).
 * @param ancla - Botón que abre el panel, usado para posicionarlo junto a él.
 * @param id - `id` opcional para enlazar con `aria-controls`.
 */
export const MenuUsuario = ({
  usuario,
  onCerrar,
  onLogout,
  onPerfil,
  ancla,
  id,
}: PropsMenuUsuario) => {
  const panelRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel || !ancla) return;

    /** Mantiene el panel junto al botón y dentro de los límites del viewport. */
    const posicionarPanel = () => {
      const rectAncla = ancla.getBoundingClientRect();
      const rectPanel = panel.getBoundingClientRect();
      const margen = 12;
      const separacion = window.innerWidth > 1180 ? -12 : 8;
      const posicionDerecha = rectAncla.right + separacion;
      const posicionIzquierda = rectAncla.left - rectPanel.width - separacion;
      const prefiereIzquierda = rectAncla.left > window.innerWidth - rectAncla.right;
      const posicionPreferida = prefiereIzquierda
        ? posicionIzquierda
        : posicionDerecha;
      const posicionAlternativa = prefiereIzquierda
        ? posicionDerecha
        : posicionIzquierda;
      const cabeEnViewport = (left: number) =>
        left >= margen && left + rectPanel.width <= window.innerWidth - margen;
      const izquierda = cabeEnViewport(posicionPreferida)
        ? posicionPreferida
        : cabeEnViewport(posicionAlternativa)
          ? posicionAlternativa
          : Math.min(
              Math.max(margen, posicionPreferida),
              window.innerWidth - rectPanel.width - margen,
            );
      const arriba = Math.max(
        margen,
        Math.min(rectAncla.top, window.innerHeight - rectPanel.height - margen),
      );

      panel.style.left = `${izquierda}px`;
      panel.style.top = `${arriba}px`;
    };

    posicionarPanel();
    window.addEventListener("resize", posicionarPanel);
    document.addEventListener("scroll", posicionarPanel, true);

    return () => {
      window.removeEventListener("resize", posicionarPanel);
      document.removeEventListener("scroll", posicionarPanel, true);
    };
  }, [ancla]);

  return createPortal(
    <>
      {/* El backdrop es decorativo: no aporta nada al lector de voz y si
          fuera enfocable crearia un segundo boton "invisible" en el tabulador. */}
      <div className="menu_usuario_backdrop" onClick={onCerrar} aria-hidden="true" />

      <div
        className="menu_usuario_panel"
        ref={panelRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-label="Menú de usuario"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="menu_usuario_header">
          <div className="menu_usuario_avatar" aria-hidden="true">
            <VscAccount size={28} />
          </div>

          <div className="menu_usuario_info">
            <span className="menu_usuario_label">Usuario conectado</span>

            <h3>{usuario}</h3>
          </div>
        </div>

        <div className="menu_usuario_divider" aria-hidden="true" />

        {onPerfil && (
          <button
            type="button"
            className="menu_usuario_opcion"
            onClick={() => {
              onPerfil();
              onCerrar();
            }}
          >
            <FiUser size={18} aria-hidden="true" />
            <span>Mi Perfil</span>
          </button>
        )}

        <div className="menu_usuario_divider" aria-hidden="true" />

        <button
          type="button"
          className="menu_usuario_logout"
          onClick={onLogout}
        >
          <ImExit size={18} aria-hidden="true" />

          <span>Cerrar sesión</span>
        </button>
      </div>
    </>,
    document.body,
  );
};
