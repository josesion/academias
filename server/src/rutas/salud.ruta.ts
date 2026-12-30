import { Router } from "express";
import { method as controladorSalud } from "../controladores/salud.controlador";
import { method as permisos } from "../utils/permisos";

const rutas = Router();

// Ambas operaciones exigen primero validar la sesión y luego confirmar el rol administrador.
rutas.get(
    "/api/admin/salud",
    permisos.validarPermiso,
    permisos.soloAdministrador,
    controladorSalud.obtenerSalud,
);
rutas.delete(
    "/api/admin/salud/alertas",
    permisos.validarPermiso,
    permisos.soloAdministrador,
    controladorSalud.limpiarAlertas,
);

export default rutas;