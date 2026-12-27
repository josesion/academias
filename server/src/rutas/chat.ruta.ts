import { Router } from "express";
import { method as chatControlador } from "../controladores/chat.controlador";
import { method as permisos } from "../utils/permisos";

const ruta = Router();

ruta.get(
    "/api/chat/categorias/gestion",
    permisos.validarPermiso,
    permisos.soloUsuario,
    chatControlador.listarCategoriasGestion
);

ruta.get(
    "/api/chat/categorias",
    permisos.validarPermiso,
    permisos.soloAlumno,
    chatControlador.listarCategoriasAlumno
);

ruta.post(
    "/api/chat/categorias",
    permisos.validarPermiso,
    permisos.soloUsuario,
    chatControlador.crearCategoria
);

ruta.put(
    "/api/chat/categorias/:id",
    permisos.validarPermiso,
    permisos.soloUsuario,
    chatControlador.modificarCategoria
);

ruta.delete(
    "/api/chat/categorias/:id",
    permisos.validarPermiso,
    permisos.soloUsuario,
    chatControlador.desactivarCategoria
);

ruta.post(
    "/api/chat/salas",
    permisos.validarPermiso,
    permisos.soloUsuario,
    chatControlador.crearSala
);

ruta.get(
    "/api/chat/salas/gestion",
    permisos.validarPermiso,
    permisos.soloUsuario,
    chatControlador.listarSalasGestion
);

ruta.put(
    "/api/chat/salas/:id",
    permisos.validarPermiso,
    permisos.soloUsuario,
    chatControlador.modificarSala
);

ruta.delete(
    "/api/chat/salas/:id",
    permisos.validarPermiso,
    permisos.soloUsuario,
    chatControlador.eliminarSala
);

ruta.put(
    "/api/chat/salas/:id/cerrar",
    permisos.validarPermiso,
    permisos.soloUsuario,
    chatControlador.cerrarSala
);

ruta.get(
    "/api/chat/salas",
    permisos.validarPermiso,
    permisos.soloAlumno,
    chatControlador.listarSalasAlumno
);

ruta.get(
    "/api/chat/salas/:id/mensajes",
    permisos.validarPermiso,
    chatControlador.historialSala
);

ruta.post(
    "/api/chat/salas/:id/mensajes",
    permisos.validarPermiso,
    chatControlador.crearMensajeComunidad
);

ruta.get(
    "/api/chat/salas/:id/mensajes/:idMensaje/hilo",
    permisos.validarPermiso,
    chatControlador.listarHilo
);

ruta.get(
    "/api/chat/salas/:id/fijados",
    permisos.validarPermiso,
    chatControlador.listarFijados
);

ruta.put(
    "/api/chat/salas/:id/mensajes/:idMensaje/fijado",
    permisos.validarPermiso,
    permisos.soloUsuario,
    chatControlador.actualizarFijado
);

ruta.delete(
    "/api/chat/salas/:id/mensajes/:idMensaje",
    permisos.validarPermiso,
    permisos.soloUsuario,
    chatControlador.borrarMensajeComunidad
);

ruta.post(
    "/api/chat/salas/:id/mensajes/:idMensaje/reacciones",
    permisos.validarPermiso,
    chatControlador.alternarReaccion
);

ruta.get(
    "/api/chat/salas/:id/silencios",
    permisos.validarPermiso,
    permisos.soloUsuario,
    chatControlador.listarSilencios
);

ruta.post(
    "/api/chat/salas/:id/silencios",
    permisos.validarPermiso,
    permisos.soloUsuario,
    chatControlador.crearSilencio
);

ruta.delete(
    "/api/chat/salas/:id/silencios/:dniAlumno",
    permisos.validarPermiso,
    permisos.soloUsuario,
    chatControlador.quitarSilencio
);

export default ruta;