// useMenuNav.ts
import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { RutasProtegidasContext } from "../contexto/protectRutas";

export const useMenuNav = () => {
  const navegar = useNavigate();
  const { autenticado, rol, cerrarSesion: cerrarSesionContexto } =
    useContext(RutasProtegidasContext);
 
  // Estado para el menú en dispositivos móviles (abierto/cerrado)
  const  [menuMobileAbierto, setMenuMobileAbierto] = useState<boolean>(false);


  // Estado para el acordeón: guarda el nombre de la sección desplegada (ej: 'operaciones')
  const [seccionAbierta, setSeccionAbierta] = useState<string | null>(null);

  type Rol = { rol : "visita" | "usuario" }

  interface DataVisual{
    rol : Rol | any,
    usuario : string | null
  };

    /**
    * Sirve para colocar y podes actulizar la parte visual del nombre del usuario 
    */
  const [ dataVisualMenu, setDataVisualMenu] = useState<DataVisual>({ rol : rol?.rol  , usuario : rol?.usuario ? rol.usuario : null });
  

  /**
   * Cambia el estado de una sección del menú.
   * Si la sección ya está abierta, la cierra. Si no, abre la nueva y cierra la anterior.
   */
  const alternarSeccion = async (nombre: string) => {
    setSeccionAbierta(seccionAbierta === nombre ? null : nombre);
  };

  /**
   * Cierra el drawer móvil y colapsa el grupo abierto, sin navegar.
   *
   * Se usa en las vistas de visita, usuario y alumno. Administración usa
   * `cerrarMenuMovil` para mantener visible la sección activa.
   *
   * No se puede resolver con el "click fuera" de `MenuNav`: compara contra
   * `navRef` y los ítems están DENTRO del `<nav>`, así que nunca cuentan como
   * click externo.
   */
  const cerrarMenu = () => {
    setMenuMobileAbierto(false);
    setSeccionAbierta(null);
  };

  /** Cierra el drawer móvil sin colapsar la sección de navegación actual. */
  const cerrarMenuMovil = () => setMenuMobileAbierto(false);

  /**
   * Función centralizada para navegar.
   * Al cambiar de página, asegura que el menú mobile se cierre.
   *
   * @deprecated Los ítems son `<NavLink>`; las vistas no administrativas usan
   * `cerrarMenu` y administración usa `cerrarMenuMovil`.
   * Se conserva para navegación programática (por ejemplo desde un `navigate`
   * que no pasa por el menú).
   */
  const irA = (ruta: string) => {
    navegar(ruta);
    cerrarMenu();
  };

  const alternarMenuMobile = () => {
    setMenuMobileAbierto(!menuMobileAbierto);
  };
  
    /**
     * Logout MANUAL: solo acomoda el menú/local y delega la limpieza real
     * de la sesión en el contexto (`cerrarSesion`: rol, autenticado,
     * usuario, localStorage y cookie). Un solo camino para los 2 casos:
     * logout manual y token vencido.
     */
  const cerrarSesion = ()=>{
    cerrarMenu();
    setDataVisualMenu({ rol : "visita", usuario :  null });
    cerrarSesionContexto();
    navegar("/login");
  };

  

  return {
    autenticado,
    rol,
    menuMobileAbierto,
    seccionAbierta,
    alternarSeccion,
    alternarMenuMobile,
    irA,
    cerrarMenu,
    cerrarMenuMovil,
    cerrarSesion,
    dataVisualMenu,
    setDataVisualMenu,
    setSeccionAbierta,
    setMenuMobileAbierto
  };
};