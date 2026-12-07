import { normalizarRuta, urlCanonica } from "./seo.constantes";

/**
 * Metadatos de una vista.
 *
 * - `indexable`: define `index, follow` o `noindex, nofollow`.
 * - `canonical`: si se omite, se calcula desde la ruta; `null` lo elimina
 *   (caso 404, que no debe declarar una URL canónica propia).
 */
export interface SeoRuta {
  titulo: string;
  descripcion: string;
  indexable: boolean;
  canonical?: string | null;
}

/** Descripción compartida por las pantallas privadas de gestión. */
const DESCRIPCION_USUARIO =
  "Área privada de ELPHIS para la gestión diaria de la academia: alumnos, planes, horarios, caja y asistencias.";

/** Descripción compartida por las pantallas del alumno. */
const DESCRIPCION_ALUMNO =
  "Área privada del alumno en ELPHIS para consultar su academia, plan, horarios y asistencias.";

/** Descripción compartida por las pantallas de administración. */
const DESCRIPCION_ADMIN =
  "Área privada de administración de ELPHIS para gestionar escuelas, planes, cuentas, empresas y anuncios.";

/** Descripción compartida por el manual de ayuda. */
const DESCRIPCION_AYUDA =
  "Guía de uso de ELPHIS para resolver las tareas habituales de la academia.";

/**
 * Mapa de metadatos por ruta de `App.tsx`.
 * Los títulos son únicos y no superan los 60 caracteres.
 */
export const SEO_RUTAS: Record<string, SeoRuta> = {
  "/": {
    titulo: "ELPHIS | Software para academias de baile y gym",
    descripcion:
      "Gestioná alumnos, horarios, caja, asistencias e inscripciones de tu academia de baile o gimnasio desde un solo lugar. Probá ELPHIS gratis 30 días.",
    indexable: true,
  },
  "/login": {
    titulo: "Iniciar sesión | ELPHIS",
    descripcion:
      "Ingresá a tu cuenta de ELPHIS y gestioná alumnos, horarios, inscripciones, caja y asistencias de tu academia o gimnasio desde un solo panel en segundos.",
    indexable: true,
  },

  // Usuario dueño de escuela
  "/user_manager_priv": {
    titulo: "Panel de gestión | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/user_alumno": {
    titulo: "Alumnos | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/user_planes": {
    titulo: "Planes de alumnos | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/user_tipo_cuenta": {
    titulo: "Tipos de cuenta | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/user_profesores": {
    titulo: "Profesores | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/user_nivel": {
    titulo: "Niveles | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/user_tipo": {
    titulo: "Tipos de clase | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/user_sala": {
    titulo: "Salas | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/caja_usuario": {
    titulo: "Caja diaria | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/caja_listado": {
    titulo: "Historial de cajas | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/inscrip_page": {
    titulo: "Inscripciones | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/horario_page": {
    titulo: "Horarios | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/flayers": {
    titulo: "Flyers | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/list_inscrip": {
    titulo: "Listado de inscripciones | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/user_categoria_caja": {
    titulo: "Categorías de caja | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/asistencia": {
    titulo: "Asistencia | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/listado_asistencias": {
    titulo: "Historial de asistencias | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },

  // Manual de ayuda
  "/ayuda": {
    titulo: "Manual de ayuda | ELPHIS",
    descripcion: DESCRIPCION_AYUDA,
    indexable: false,
  },
  "/ayuda/panel": {
    titulo: "Guía: Panel | ELPHIS",
    descripcion: DESCRIPCION_AYUDA,
    indexable: false,
  },
  "/ayuda/asistencia": {
    titulo: "Guía: Asistencia | ELPHIS",
    descripcion: DESCRIPCION_AYUDA,
    indexable: false,
  },
  "/ayuda/inscripciones": {
    titulo: "Guía: Inscripciones | ELPHIS",
    descripcion: DESCRIPCION_AYUDA,
    indexable: false,
  },
  "/ayuda/alumnos": {
    titulo: "Guía: Alumnos | ELPHIS",
    descripcion: DESCRIPCION_AYUDA,
    indexable: false,
  },
  "/ayuda/planes": {
    titulo: "Guía: Planes | ELPHIS",
    descripcion: DESCRIPCION_AYUDA,
    indexable: false,
  },
  "/ayuda/horarios": {
    titulo: "Guía: Horarios | ELPHIS",
    descripcion: DESCRIPCION_AYUDA,
    indexable: false,
  },
  "/ayuda/flyers": {
    titulo: "Guía: Flyers | ELPHIS",
    descripcion: DESCRIPCION_AYUDA,
    indexable: false,
  },
  "/ayuda/ajustes": {
    titulo: "Guía: Ajustes | ELPHIS",
    descripcion: DESCRIPCION_AYUDA,
    indexable: false,
  },

  // Perfil compartido y alumno
  "/user_perfil": {
    titulo: "Mi perfil | ELPHIS",
    descripcion: DESCRIPCION_USUARIO,
    indexable: false,
  },
  "/alumno_principal": {
    titulo: "Panel del alumno | ELPHIS",
    descripcion: DESCRIPCION_ALUMNO,
    indexable: false,
  },
  "/data_escuela": {
    titulo: "Datos de la academia | ELPHIS",
    descripcion: DESCRIPCION_ALUMNO,
    indexable: false,
  },

  // Administración
  "/assistant_manager_priv": {
    titulo: "Suscripciones | ELPHIS",
    descripcion: DESCRIPCION_ADMIN,
    indexable: false,
  },
  "/admin/planes_saas": {
    titulo: "Planes SaaS | ELPHIS",
    descripcion: DESCRIPCION_ADMIN,
    indexable: false,
  },
  "/admin/escuelas": {
    titulo: "Escuelas | ELPHIS",
    descripcion: DESCRIPCION_ADMIN,
    indexable: false,
  },
  "/admin/usuarios_admin": {
    titulo: "Cuentas | ELPHIS",
    descripcion: DESCRIPCION_ADMIN,
    indexable: false,
  },
  "/admin/empresas": {
    titulo: "Empresas | ELPHIS",
    descripcion: DESCRIPCION_ADMIN,
    indexable: false,
  },
  "/admin/anuncios": {
    titulo: "Anuncios | ELPHIS",
    descripcion: DESCRIPCION_ADMIN,
    indexable: false,
  },
};

/** Metadatos de la página 404: sin canonical propio y sin indexación. */
export const SEO_404: SeoRuta = {
  titulo: "Página no encontrada | ELPHIS",
  descripcion:
    "La página que buscás no existe o cambió de lugar. Volvé al inicio o a tu panel de ELPHIS.",
  indexable: false,
  canonical: null,
};

/**
 * Devuelve los metadatos que corresponden a la ruta activa.
 * Si la ruta no está mapeada, usa la entrada 404.
 */
export const obtenerSeoRuta = (pathname: string): SeoRuta => {
  const ruta = normalizarRuta(pathname);
  const entrada = SEO_RUTAS[ruta];

  if (!entrada) return SEO_404;

  return entrada.canonical === undefined
    ? { ...entrada, canonical: urlCanonica(ruta) }
    : entrada;
};
