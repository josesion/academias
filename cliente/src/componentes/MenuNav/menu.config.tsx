import {
  MdOutlineAnalytics,
  MdOutlineSettingsSuggest,
  MdOutlineClass,
  MdOutlineAssignmentInd,
  MdOutlineMusicNote,
  MdOutlineCategory,
  MdOutlineAdminPanelSettings,
  MdOutlineSchool,
  MdOutlineStorefront,
  MdOutlineCampaign,
  MdOutlineDashboard,
} from "react-icons/md";
import {
  PiStudentBold,
  PiPresentationChartBold,
  PiCardsBold,
  PiCalendarCheckBold,
} from "react-icons/pi";
import { BsCashStack } from "react-icons/bs";
import {
  LuClipboardCheck,
  LuClipboardList,
  LuUserPlus,
  LuLayers,
  LuCreditCard,
} from "react-icons/lu";

import type { SeccionMenu } from "./menu.types";

const AZUL = "#38bdf8";
const VIOLETA = "#a78bfa";
const AZUL_CLARO = "#60a5fa";
const VERDE = "#34d399"; // Color distintivo para administración/SaaS

/**
 * Secciones del menú para el rol "usuario".
 *
 * - **Diario**: tareas diarias como asistencia, caja e inscripciones.
 * - **Mi Escuela**: gestión de alumnos, profesores, planes y horarios.
 * - **Ajustes**: configuración de niveles, géneros, categorías y tipos de cuenta.
 */
export const SECCIONES_USUARIO: SeccionMenu[] = [
  {
    clave: "diario",
    etiqueta: "Diario",
    icono: MdOutlineAnalytics,
    items: [
      {
        etiqueta: "Asistencia",
        icono: LuClipboardCheck,
        ruta: "/asistencia",
        color: AZUL,
        planes: ["intermedio", "basico"],
      },
      {
        etiqueta: "Listado de Asistencias",
        icono: LuClipboardList,
        ruta: "/listado_asistencias",
        color: AZUL,
        planes: ["intermedio", "basico"],
      },
      {
        etiqueta: "Inscripciones",
        icono: LuUserPlus,
        ruta: "/list_inscrip",
        color: AZUL,
        planes: ["intermedio", "basico"],
      },
      {
        etiqueta: "Arqueo de Caja",
        icono: BsCashStack,
        ruta: "/caja_usuario",
        color: AZUL,
        planMinimo: "intermedio",
      },
      {
        etiqueta: "Listado Cajas",
        icono: PiCardsBold,
        ruta: "/caja_listado",
        color: AZUL,
        planMinimo: "intermedio",
      },
    ],
  },
  {
    clave: "mi_escuela",
    etiqueta: "Mi Escuela",
    icono: MdOutlineClass,
    items: [
      {
        etiqueta: "Flyers y Novedades",
        icono: LuLayers,
        ruta: "/flayers",
        color: VIOLETA,
        planes: ["intermedio", "basico"],
      },
      {
        etiqueta: "Alumnos Inscriptos",
        icono: PiStudentBold,
        ruta: "/user_alumno",
        color: VIOLETA,
        planes: ["intermedio", "basico"],
      },
      {
        etiqueta: "Profesores",
        icono: PiPresentationChartBold,
        ruta: "/user_profesores",
        color: VIOLETA,
        planes: ["intermedio", "basico"],
      },
      {
        etiqueta: "Planes Pago",
        icono: PiCardsBold,
        ruta: "/user_planes",
        color: VIOLETA,
        planes: ["intermedio", "basico"],
      },
      {
        etiqueta: "Horarios",
        icono: PiCalendarCheckBold,
        ruta: "/horario_page",
        color: VIOLETA,
        planes: ["intermedio", "basico"],
      },
    ],
  },
  {
    clave: "ajustes",
    etiqueta: "Ajustes",
    icono: MdOutlineSettingsSuggest,
    items: [
      {
        etiqueta: "Niveles",
        icono: LuLayers,
        ruta: "/user_nivel",
        color: AZUL_CLARO,
        planes: ["intermedio", "basico"],
        ocultarEnRubro: ["gym"],
      },
      {
        etiqueta: "Salas",
        icono: MdOutlineCategory,
        ruta: "/user_sala",
        color: AZUL_CLARO,
        planes: ["intermedio", "basico"],
      },
      {
        etiqueta: "Géneros Musicales",
        // En una escuela de gym este ABM administra entrenamientos, no géneros
        // musicales. Misma ruta: sigue siendo el alta de `tipo_clase`.
        etiquetaPorRubro: { gym: "Entrenamientos" },
        icono: MdOutlineMusicNote,
        ruta: "/user_tipo",
        color: AZUL_CLARO,
        tamano: 20,
        planes: ["intermedio", "basico"],
      },
      {
        etiqueta: "Categoría Cajas",
        icono: MdOutlineAssignmentInd,
        ruta: "/user_categoria_caja",
        color: AZUL_CLARO,
        planMinimo: "intermedio",
      },
      {
        etiqueta: "Tipos Cuentas",
        icono: MdOutlineCategory,
        ruta: "/user_tipo_cuenta",
        color: AZUL_CLARO,
        planMinimo: "intermedio",
      },
    ],
  },
];

export const SECCIONES_ADMINISTRADOR: SeccionMenu[] = [
  {
    clave: "plataforma",
    etiqueta: "Plataforma",
    icono: MdOutlineAdminPanelSettings,
    items: [
      {
        etiqueta: "Escuelas",
        icono: MdOutlineSchool,
        ruta: "/admin/escuelas",
        color: VERDE,
      },
      {
        etiqueta: "Usuarios",
        icono: MdOutlineAssignmentInd,
        ruta: "/admin/usuarios_admin",
        color: AZUL_CLARO,
      },
      {
        etiqueta: "Salud del sistema",
        icono: MdOutlineAnalytics,
        ruta: "/admin/salud",
        color: VERDE,
      },
    ],
  },
  {
    clave: "planes_suscripciones",
    etiqueta: "Planes y suscripciones",
    icono: LuCreditCard,
    items: [
      {
        etiqueta: "Suscripciones",
        icono: MdOutlineDashboard,
        ruta: "/assistant_manager_priv",
        color: VERDE,
      },
      {
        etiqueta: "Planes SaaS",
        icono: LuCreditCard,
        ruta: "/admin/planes_saas",
        color: VERDE,
      },
    ],
  },
  {
    clave: "empresas_anuncios",
    etiqueta: "Empresas y anuncios",
    icono: MdOutlineStorefront,
    items: [
      // Empresas y anuncios (spec 017). Sin `planes` ni `planMinimo`: la
      // sección se renderiza solo cuando el rol es "administrador"
      // (MenuNav elige la vista por rol), así que no hace falta filtrar.
      {
        etiqueta: "Empresas",
        icono: MdOutlineStorefront,
        ruta: "/admin/empresas",
        color: VERDE,
      },
      {
        etiqueta: "Anuncios",
        icono: MdOutlineCampaign,
        ruta: "/admin/anuncios",
        color: VERDE,
      },
    ],
  },
];
