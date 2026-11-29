import { Router } from "express";
import { method as controladorRegistro } from "../controladores/registro.gratuito.controlador";
import { uploadEscuelas } from "../middleware/upload";

const ruta = Router();

ruta.get("/api/registro-escuela-gratuita/disponible-usuario/:usuario", controladorRegistro.disponibilidadUsuario);
ruta.post("/api/registro-escuela-gratuita", uploadEscuelas.single("portada"), controladorRegistro.registroGratuito);

export default ruta;
