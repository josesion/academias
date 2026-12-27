import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

import { HiMenu, HiX } from "react-icons/hi";

import { useMenuNav } from "../../hooks/navegacion";

import { VistaVisita } from "./partes/VistaVisita";
import { VistaAdministrador } from "./partes/VistaAdministrador";
import { VistaUsuario } from "./partes/VistaUsuario";
import { VistaAlumno } from "./partes/VistaAlumno";
import { BloqueMiCuenta } from "./partes/BloqueMiCuenta";

import { type TipoPlan } from "./menu.types";
import "./menuNav.css";

/** `id` de la lista del menú: lo anuncia el `aria-controls` del botón de móvil. */
const ID_LISTA_MENU = "menu_nav_lista_principal";

/** Renderiza la navegación principal y adapta el panel lateral a pantallas móviles. */
export const MenuNav = () => {
  const {
    autenticado,
    rol,
    menuMobileAbierto,
    seccionAbierta,
    alternarSeccion,
    alternarMenuMobile,
    cerrarSesion,
    dataVisualMenu,
    setDataVisualMenu,
    setSeccionAbierta,
    setMenuMobileAbierto,
    cerrarMenu,
  } = useMenuNav();

  const navRef = useRef<HTMLElement>(null);
  const btnMenuRef = useRef<HTMLButtonElement>(null);

  // Ruta actual: avisa el cambio de página para cerrar el menú (spec 018) y es
  // lo que marca cuál ítem está activo.
  const { pathname: rutaActual } = useLocation();

  useEffect(() => {
    setDataVisualMenu({
      rol: rol?.rol,
      usuario: rol?.rol ? rol.usuario : null,
    });
  }, [rol, setDataVisualMenu]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target;
      const dentroDelPanelDeCuenta =
        target instanceof Element && target.closest(".menu_usuario_panel");

      if (
        navRef.current?.contains(target as Node) ||
        dentroDelPanelDeCuenta
      ) {
        return;
      }

      setSeccionAbierta(null);
      setMenuMobileAbierto(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [setSeccionAbierta, setMenuMobileAbierto]);

  // Cierra el submenú y el menú móvil al cambiar de ruta, y NO solo cuando se
  // navega desde un ítem del menú (spec 018). Cubre los dos caminos que el
  // `onClick` no alcanza:
  //   - la navegación con teclado desde un ítem ya cubierto por el `onClick`;
  //   - cualquier otra navegación de la app (el botón "volver" de un formulario,
  //     un `navigate` desde un `useEffect`, el login que redirige al panel, o el
  //     logo de la barra), donde el menú se quedaba abierto tapando la pantalla.
  useEffect(() => {
    setSeccionAbierta(null);
    setMenuMobileAbierto(false);
  }, [rutaActual, setMenuMobileAbierto, setSeccionAbierta]);

  useEffect(() => {
    if (!menuMobileAbierto) return;

    navRef.current
      ?.querySelector<HTMLElement>(`#${ID_LISTA_MENU} a[href], #${ID_LISTA_MENU} button`)
      ?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;

      setSeccionAbierta(null);
      setMenuMobileAbierto(false);
      btnMenuRef.current?.focus();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuMobileAbierto, setMenuMobileAbierto, setSeccionAbierta]);

  // Sin sesión no se pinta NADA del usuario logueado (red de seguridad:
  // aunque `rol` quedara con datos viejos, la barra muestra solo "visita")
  const sinSesion = !autenticado;
  const esVisitante = sinSesion || dataVisualMenu?.rol === "visita";
  const esUsuario = !sinSesion && dataVisualMenu?.rol === "usuario";
  const mostrarMiCuenta = !sinSesion && (rol?.rol === "alumno" || esUsuario);
  return (
    <nav className="menu_nav" ref={navRef} aria-label="Navegación principal">
      <div className="app-name-container">
        <div className="menu_nav_logo_contenedor">
          <img
            className="menu_nav_logo"
            src="/logo_empresa.png"
            alt="ELPHIS"
            width={160}
            height={96}
            loading="eager"
          />
        </div>
        {!sinSesion && dataVisualMenu.usuario && (
          <div className="app-user-info">
            <span className="app-user-label">Usuario</span>
            <span className="app-user-name">{dataVisualMenu.usuario}</span>
          </div>
        )}
      </div>

      {menuMobileAbierto && (
        <button
          className="menu_nav_overlay"
          type="button"
          aria-label="Cerrar el menú"
          tabIndex={-1}
          onClick={() => {
            cerrarMenu();
            btnMenuRef.current?.focus();
          }}
        />
      )}

      <ul
        className={`menu_nav_lista ${menuMobileAbierto ? "abierto" : "menu"}`}
        id={ID_LISTA_MENU}
      >
        {esVisitante && <VistaVisita cerrarMenu={cerrarMenu} />}

        {!sinSesion && rol?.rol === "administrador" && (
          <VistaAdministrador
            alternarSeccion={alternarSeccion}
            seccionAbierta={seccionAbierta}
            cerrarMenu={cerrarMenu}
            onLogout={cerrarSesion}
            cerrar={() => setSeccionAbierta(null)}
            usuario={dataVisualMenu.usuario ?? ""}
          />
        )}

        {esUsuario && (
          <VistaUsuario
            tipo={(rol?.tipo as TipoPlan) || "basico"}
            rubro={rol?.rubro}
            seccionAbierta={seccionAbierta}
            alternarSeccion={alternarSeccion}
            cerrarMenu={cerrarMenu}
          />
        )}

        {!sinSesion && rol?.rol === "alumno" && <VistaAlumno cerrarMenu={cerrarMenu} />}

        {mostrarMiCuenta && (
          <BloqueMiCuenta
            usuario={dataVisualMenu.usuario ?? ""}
            abierto={seccionAbierta === "salir"}
            alternar={alternarSeccion}
            cerrar={() => setSeccionAbierta(null)}
            onLogout={cerrarSesion}
          />
        )}
      </ul>

      {/* Botón del menú en móvil: es un ícono solo, así que sin `aria-label`
          no tendría nombre accesible (spec 014) */}
      <button
        className="btn_menu"
        type="button"
        ref={btnMenuRef}
        onClick={alternarMenuMobile}
        aria-expanded={menuMobileAbierto}
        aria-controls={ID_LISTA_MENU}
        aria-label={menuMobileAbierto ? "Cerrar el menú" : "Abrir el menú"}
      >
        {menuMobileAbierto ? (
          <HiX size={25} />
        ) : (
          <HiMenu size={25} />
        )}
      </button>
    </nav>
  );
};
