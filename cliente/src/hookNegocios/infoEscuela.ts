import { useContext} from "react";
import { RutasProtegidasContext } from "../contexto/protectRutas";

import { dataEscuela, horarioEscuela, misAlumnos } from "../servicio/principal.alumnos.fetch"; 
import { asistenciasPorInscripcion } from "../servicio/asistencia.fetch";
import { useInfoEscuelas } from "../hooks/SeccionAlumnos/InfoEscuelas";

export const useConfigInfoEscuelas = (dni_alumno?: string)=>{
        const { rol } = useContext(RutasProtegidasContext);

    const config ={
        usuario : rol?.usuario ? rol.usuario : "users",
        dni_alumno,
        servicios :{
            dataEscuela: (datos?: { correo: string; id_escuela: number; dni_alumno?: string }) =>
                dataEscuela(datos ?? { correo: rol?.usuario || "", id_escuela: 0, dni_alumno }),
            misAlumnos     : misAlumnos,
            horarioEscuela: (datos?: { id_escuela: number }) =>
                horarioEscuela(datos ?? { id_escuela: 0 }),
            asistenciasPorInscripcion: (datos?: { id_inscripcion: number }, signal?: AbortSignal) =>
                asistenciasPorInscripcion(datos ?? { id_inscripcion: 0 }, signal),
        },

    };

    return useInfoEscuelas(config)
};