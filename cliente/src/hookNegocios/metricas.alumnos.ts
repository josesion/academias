import { useContext} from "react";
import { RutasProtegidasContext } from "../contexto/protectRutas";

import { alumnosEscuelas, misAlumnos } from "../servicio/principal.alumnos.fetch";
import { useMetricasAlumnos } from "../hooks/SeccionAlumnos/MetricasAlumnos";

export const useConfigMetricasAlumnos = (dni_alumno?: string)=>{
        const { rol } = useContext(RutasProtegidasContext);

    const config ={
        usuario : rol?.usuario ? rol.usuario : "users",
        dni_alumno,
        servicios :{
            alumnosEscuelas: (datos?: { correo: string; dni_alumno?: string }) =>
                alumnosEscuelas(datos ?? { correo: rol?.usuario || "", dni_alumno }),
            misAlumnos,
        },

    };

    return useMetricasAlumnos(config)
};