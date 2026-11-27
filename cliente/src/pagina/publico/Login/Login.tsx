import { useEffect, useContext, useId } from "react";
import { Link, useNavigate } from "react-router-dom";

// Seccion de componentes
import { Formulario } from "../../../componentes/generales/Formulario/Formulario";
import { TarjeteroEscuelas } from "../../../componentes/TarjeteroEscuelas/TarjeteroEscuelas";

// Seccion de estilos
import "../Login/login.css";

import { RutasProtegidasContext } from "../../../contexto/protectRutas";
import { useLoginLogica } from "../../../hooks/login";

export const Login = () => {
  const navegar = useNavigate();
  const { autenticado, rol } = useContext(RutasProtegidasContext);

  // Si ya hay sesión válida, redirige a su panel (evita ver login logueado)
  useEffect(() => {
    if (autenticado) {
      if (rol?.rol === "administrador") {
        navegar("/assistant_manager_priv", { replace: true });
      } else if (rol?.rol === "alumno") {
        navegar("/alumno_principal", { replace: true });
      } else {
        navegar("/user_manager_priv", { replace: true });
      }
    }
  }, [autenticado, rol, navegar]);

  const {
    errorGenerico,
    errorsZod,
    handleCancelar,
    handleChange,
    handleSubmit,
    inputsLogin,
    dataLogin,
  } = useLoginLogica();

  const formId = useId();

  // El h1 va oculto a la vista porque el `Formulario` ya pinta su propio
  // título visible ("Iniciar Sesión"); lo que faltaba era el <h1> de la
  // página, para que el lector de voz anuncie un título nivel 1.
  // NO va `role="main"` ni `<main>`: el layout (`menuManager.tsx`) ya
  // aporta el unico `<main id="contenido_principal">` de la pagina, que es
  // ademas el destino del skip link. Poner un segundo `<main>` aqui deja
  // dos landmarks principales, que WCAG no permite.
  return (
    <>
      <h1 className="visually-hidden">Iniciar sesión en ELPHIS</h1>

      <div className="login_pagina_contenedor">
        {/* Tarjetero publico de escuelas y gimnasios (spec 054): carrusel arriba en mobile, 
            a la izquierda en desktop. Consume su propio hook y no agrega landmarks. */}
        <TarjeteroEscuelas />

        <section aria-labelledby={formId} className="login_pagina_seccion">
          <h2 id={formId} className="visually-hidden">
            Formulario de acceso
          </h2>
          <Formulario
            data={inputsLogin}
            textoSubmit="Iniciar Sesión"
            tituloFormulario="Iniciar Sesión"
            formData={dataLogin}
            onCancelar={handleCancelar}
            onSubmit={handleSubmit}
            onChange={handleChange}
            errorsZod={errorsZod}
            errorGenerico={errorGenerico}
          />
          <p className="login_registro_enlace">
            ¿No tenés cuenta? <Link to="/?registro=gratuito">Registrate</Link>
          </p>
        </section>
      </div>
    </>
  );
};
