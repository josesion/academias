import { Router } from "express";
import { method as chatControlador } from "../controladores/chat.controlador";
import { method as permisos } from "../utils/permisos";

const ruta = Router();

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

export default ruta;