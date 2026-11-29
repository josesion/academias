import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAmbPerfilUsuario } from "../../../hookNegocios/abmPerfilUsuario";
import { Boton } from "../../../componentes/generales/Boton/Boton";
import { FormularioInfoUsuario } from "../../../componentes/formularioInfoUsuario/FormularioInfoUsuario";
import { Inputs } from "../../../componentes/generales/Inputs/Inputs";
import { LogoEscuelaPerfil } from "../../../componentes/logoEscuelaPerfil/LogoEscuelaPerfil";
import { FormularioDatosEscuela } from "../../../componentes/generales/formularioDatosEscuela/FormularioDatosEscuela";
import { getMiEscuela, putPortadaEscuela } from "../../../servicio/escuela.perfil.fetch";
import "./perfilusuario.css";

const FORMATOS_PORTADA = ["image/jpeg", "image/png", "image/webp"];
const TAMANO_MAXIMO_PORTADA = 2 * 1024 * 1024;

export const PerfilUsuarioPage = () => {
  const {
    state,
    limpiarExito,
    getValor,
    getError,
    tieneError,
    handleChange,
    handleCambiarEdicionUsuario,
    guardarPerfil,
  } = useAmbPerfilUsuario();

  const navigate = useNavigate();

  const {
    carga,
    error,
    exito,
    datos,
  } = state;

  // Carga global inicial (GET)
  if (carga.inicial) {
    return (
      <div className="perfil_contenedor" role="status" aria-live="polite" aria-busy="true">
        <div className="carga-global">
          <div className="spinner" aria-hidden="true" />
          <span className="visually-hidden">Cargando tu perfil...</span>
        </div>
      </div>
    );
  }

  // Error en carga inicial
  if (error.inicial && !datos) {
    return (
      <div className="perfil_contenedor">
        <header className="perfil_encabezado">
          <div className="perfil_encabezado_titulos">
            <span className="perfil_encabezado_etiqueta">Configuración</span>
            <h1>Mi Perfil</h1>
          </div>
        </header>
        <div className="perfil_alerta perfil_alerta--error" role="alert" aria-live="assertive">
          {error.inicial}
          <button type="button" className="btn-secundario" onClick={() => window.location.reload()}>
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="perfil_contenedor">
      {/* Encabezado */}
      <header className="perfil_encabezado">
        <div className="perfil_encabezado_titulos">
          <span className="perfil_encabezado_etiqueta">Configuración</span>
          <h1>Mi Perfil</h1>
          <p>Actualiza tus datos personales y credenciales de acceso.</p>
        </div>
      </header>

      {/* Datos de mi escuela: solo para rol `usuario` (spec 051).
          Los alumnos y administradores no ven esta sección. */}
      {datos?.rol === "usuario" && <FormularioDatosEscuela />}

      {/* Sección propia del logo, solo para rol `usuario` (spec 051).
          Los alumnos y administradores no ven esta sección. */}
      {datos?.rol === "usuario" && (
        <LogoEscuelaPerfil
          rol={(datos?.rol as "usuario" | "administrador" | "alumno") ?? "usuario"}
        />
      )}

      {datos?.rol === "usuario" && <EditorPortadaEscuela />}

      {/* Formulario delegado a componente reutilizable */}
      <FormularioInfoUsuario
        rol={(datos?.rol as "usuario" | "administrador" | "alumno") ?? "usuario"}
        carga={carga}
        error={error}
        exito={exito}
        edicionUsuarioHabilitada={state.edicionUsuarioHabilitada}
        handleCambiarEdicionUsuario={handleCambiarEdicionUsuario}
        handleChange={handleChange}
        guardarPerfil={guardarPerfil}
        limpiarExito={limpiarExito}
        onCancelar={() => navigate(-1)}
        getValor={getValor}
        tieneError={tieneError}
        getError={getError}
      />
    </div>
  );
};

/** Sección independiente para cargar por primera vez o reemplazar la portada. */
const EditorPortadaEscuela = () => {
  const [urlPortada, setUrlPortada] = useState<string | null>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");
  const [imagenRota, setImagenRota] = useState(false);
  const vistaPreviaRef = useRef<string | null>(null);
  const guardandoRef = useRef(false);

  useEffect(() => {
    let vigente = true;

    const cargarPortada = async () => {
      setCargando(true);
      try {
        const resultado = await getMiEscuela();
        if (!vigente) return;

        if (resultado.error === false && resultado.data) {
          setUrlPortada(resultado.data.urlPortada);
        } else {
          setError(resultado.message || "No se pudo cargar la portada actual.");
        }
      } catch {
        if (vigente) setError("No se pudo cargar la portada actual.");
      } finally {
        if (vigente) setCargando(false);
      }
    };

    void cargarPortada();

    return () => {
      vigente = false;
      if (vistaPreviaRef.current) {
        URL.revokeObjectURL(vistaPreviaRef.current);
        vistaPreviaRef.current = null;
      }
    };
  }, []);

  /** Descarta el archivo pendiente y libera la vista previa temporal. */
  const limpiarSeleccion = () => {
    setArchivo(null);
    setVistaPrevia(null);
    if (vistaPreviaRef.current) {
      URL.revokeObjectURL(vistaPreviaRef.current);
      vistaPreviaRef.current = null;
    }
  };

  /** Valida el archivo antes de mostrarlo como vista previa. */
  const elegirArchivo = (evento: ChangeEvent<HTMLInputElement>) => {
    const nuevoArchivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!nuevoArchivo) return;

    setError("");
    setExito("");

    if (!FORMATOS_PORTADA.includes(nuevoArchivo.type)) {
      limpiarSeleccion();
      setError("Formato no válido. Elegí un archivo JPG, PNG o WEBP.");
      return;
    }

    if (nuevoArchivo.size > TAMANO_MAXIMO_PORTADA) {
      limpiarSeleccion();
      setError("La portada no puede superar los 2 MB.");
      return;
    }

    if (vistaPreviaRef.current) URL.revokeObjectURL(vistaPreviaRef.current);
    const nuevaVistaPrevia = URL.createObjectURL(nuevoArchivo);
    vistaPreviaRef.current = nuevaVistaPrevia;
    setVistaPrevia(nuevaVistaPrevia);
    setArchivo(nuevoArchivo);
    setImagenRota(false);
  };

  /** Guarda el archivo elegido sin enviar ni modificar otros datos del perfil. */
  const guardarPortada = async () => {
    if (!archivo || guardandoRef.current) return;

    guardandoRef.current = true;
    setGuardando(true);
    setError("");
    setExito("");

    try {
      const resultado = await putPortadaEscuela(archivo);
      if (resultado.error === false && resultado.data) {
        setUrlPortada(resultado.data.urlPortada);
        setArchivo(null);
        setImagenRota(false);
        setExito("La portada se actualizó correctamente.");
        if (vistaPreviaRef.current) {
          URL.revokeObjectURL(vistaPreviaRef.current);
          vistaPreviaRef.current = null;
        }
        setVistaPrevia(null);
      } else {
        setError(resultado.message || "No se pudo guardar la portada.");
      }
    } catch {
      setError("No se pudo guardar la portada. Intentá nuevamente.");
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  };

  const urlVisible = vistaPrevia ?? urlPortada;

  return (
    <section className="perfil_portada_seccion" aria-labelledby="perfil_portada_titulo" aria-busy={cargando || guardando}>
      <div className="perfil_portada_encabezado">
        <h2 id="perfil_portada_titulo">Portada de mi escuela</h2>
        <p>Elegí una imagen horizontal para presentar tu academia. La portada actual se conserva si el reemplazo falla.</p>
      </div>

      <div className="perfil_portada_marco">
        {urlVisible && !imagenRota ? (
          <img
            className="perfil_portada_imagen"
            src={urlVisible}
            alt="Vista previa de la portada de mi escuela"
            onError={() => setImagenRota(true)}
          />
        ) : (
          <span className="perfil_portada_vacia">
            {cargando ? "Cargando portada…" : imagenRota ? "No se pudo cargar la imagen" : "Sin portada"}
          </span>
        )}
      </div>

      {vistaPrevia && <p className="perfil_portada_ayuda">Vista previa sin guardar</p>}

      <div className="perfil_portada_controles">
        <Inputs
          type="file"
          label="Elegir portada"
          name="portada_escuela_perfil"
          readonly={false}
          accept="image/jpeg,image/png,image/webp"
          onChange={elegirArchivo}
          disabled={guardando}
          hint="JPG, PNG o WEBP. Máximo 2 MB."
        />

        <div className="perfil_portada_acciones">
          <Boton
            texto={guardando ? "Guardando..." : urlPortada ? "Reemplazar portada" : "Guardar portada"}
            logo="Check"
            clase="aceptar"
            type="button"
            disable={!archivo || cargando || guardando}
            cargando={guardando}
            onClick={guardarPortada}
          />
        </div>
      </div>

      {error && <p className="perfil_portada_mensaje perfil_portada_mensaje--error" role="alert">{error}</p>}
      {exito && <p className="perfil_portada_mensaje perfil_portada_mensaje--exito" role="status">{exito}</p>}
    </section>
  );
};