import { useEffect, useId, useMemo, useState } from "react";
import type {
  ChangeEvent,
  FormEvent,
  InputHTMLAttributes,
  ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useModalAccesible } from "../../hooks/useModalAccesible";
import { useDisponibilidadUsuario } from "../../hooks/registro.gratuito/useDisponibilidadUsuario";
import { useRegistroGratuito } from "../../hooks/registro.gratuito/useRegistroGratuito";
import { CartelExitoRegistro } from "../CartelExitoRegistro/CartelExitoRegistro";
import { PhoneInputField } from "../generales/PhoneInputField/PhoneInputField";
import "./ModalRegistroGratuito.css";

interface ModalRegistroGratuitoProps {
  abierto: boolean;
  onCerrar: () => void;
}

interface FormularioRegistro {
  razon_social: string;
  direccion: string;
  celular: string | undefined;
  correo: string;
  rubro: "" | "baile" | "gym";
  dni_propietario: string;
  nombre_propietario: string;
  apellido_propietario: string;
  usuario: string;
  descripcion: string;
}

const estadoInicial: FormularioRegistro = {
  razon_social: "",
  direccion: "",
  celular: undefined,
  correo: "",
  rubro: "",
  dni_propietario: "",
  nombre_propietario: "",
  apellido_propietario: "",
  usuario: "",
  descripcion: "",
};

interface CampoProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  etiqueta: string;
  completo?: boolean;
  children?: ReactNode;
}

const Campo = ({
  id,
  etiqueta,
  completo,
  children,
  required = true,
  ...inputProps
}: CampoProps) => (
  <div
    className={`modal-registro-campo${completo ? " modal-registro-campo--completo" : ""}`}
  >
    <label htmlFor={id}>
      {etiqueta}
      {required && (
        <span className="modal-registro-requerido" aria-hidden="true">
          *
        </span>
      )}
    </label>
    <input id={id} required={required} {...inputProps} />
    {children}
  </div>
);

export const ModalRegistroGratuito = ({
  abierto,
  onCerrar,
}: ModalRegistroGratuitoProps) => {
  const [form, setForm] = useState<FormularioRegistro>(estadoInicial);
  const [logo, setLogo] = useState<{ archivo: File; urlVistaPrevia: string } | null>(null);
  const [portada, setPortada] = useState<{ archivo: File; urlVistaPrevia: string } | null>(null);
  const [errorLocal, setErrorLocal] = useState("");
  const [mostrarExito, setMostrarExito] = useState(false);
  const { refDialog } = useModalAccesible({ abierto, onCerrar });
  const { estado: estadoUsuario, mensaje: mensajeUsuario } =
    useDisponibilidadUsuario(form.usuario);
  const { registrar, cargando, error } = useRegistroGratuito();

  const base = useId();
  const id = (campo: string) => `${base}-${campo}`;

  useEffect(() => {
    if (!abierto) {
      setForm(estadoInicial);
      setLogo(null);
      setPortada(null);
      setErrorLocal("");
    }
  }, [abierto]);

  useEffect(() => {
    return () => {
      if (portada?.urlVistaPrevia) URL.revokeObjectURL(portada.urlVistaPrevia);
    };
  }, [portada]);

  useEffect(() => {
    return () => {
      if (logo?.urlVistaPrevia) URL.revokeObjectURL(logo.urlVistaPrevia);
    };
  }, [logo]);

  const puedeEnviar = useMemo(() => {
    if (cargando) return false;
    if (estadoUsuario === "no_disponible" || estadoUsuario === "verificando")
      return false;
    return (
      !!form.razon_social.trim() &&
      !!form.direccion.trim() &&
      !!form.celular &&
      !!form.correo.trim() &&
      !!form.rubro &&
      !!form.dni_propietario.trim() &&
      !!form.nombre_propietario.trim() &&
      !!form.apellido_propietario.trim() &&
      !!form.usuario.trim()
    );
  }, [cargando, estadoUsuario, form]);

  const onChange =
    (campo: keyof FormularioRegistro) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setForm((prev) => ({ ...prev, [campo]: e.target.value }));
      setErrorLocal("");
    };

  /** Valida el archivo opcional y conserva una URL temporal para la vista previa. */
  const onChangePortada = (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0] ?? null;
    if (!archivo) {
      setPortada(null);
      setErrorLocal("");
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type)) {
      setPortada(null);
      setErrorLocal("La portada debe ser JPEG, PNG o WebP.");
      e.currentTarget.value = "";
      return;
    }

    if (archivo.size > 2 * 1024 * 1024) {
      setPortada(null);
      setErrorLocal("La portada no puede superar los 2 MB.");
      e.currentTarget.value = "";
      return;
    }

    setPortada({ archivo, urlVistaPrevia: URL.createObjectURL(archivo) });
    setErrorLocal("");
  };

  /** Valida el logo opcional y conserva una URL temporal para la vista previa. */
  const onChangeLogo = (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0] ?? null;
    if (!archivo) {
      setLogo(null);
      setErrorLocal("");
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type)) {
      setLogo(null);
      setErrorLocal("El logo debe ser JPEG, PNG o WebP.");
      e.currentTarget.value = "";
      return;
    }

    if (archivo.size > 2 * 1024 * 1024) {
      setLogo(null);
      setErrorLocal("El logo no puede superar los 2 MB.");
      e.currentTarget.value = "";
      return;
    }

    setLogo({ archivo, urlVistaPrevia: URL.createObjectURL(archivo) });
    setErrorLocal("");
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!puedeEnviar) return;
    setErrorLocal("");

    // Acepta "30.123.456" y lo reduce a dígitos
    const dniLimpio = form.dni_propietario.replace(/\D/g, "");
    if (!/^\d{7,8}$/.test(dniLimpio)) {
      setErrorLocal("El DNI debe tener 7 u 8 dígitos");
      return;
    }

    const res = await registrar({
      razon_social: form.razon_social.trim(),
      direccion: form.direccion.trim(),
      celular: form.celular || "",
      correo: form.correo.trim(),
      rubro: form.rubro as "baile" | "gym",
      dni_propietario: Number(dniLimpio),
      nombre_propietario: form.nombre_propietario.trim(),
      apellido_propietario: form.apellido_propietario.trim(),
      usuario: form.usuario.trim(),
      descripcion: form.descripcion.trim() || undefined,
      imagen: logo?.archivo,
      portada: portada?.archivo,
    });
    if (res.ok) {
      setMostrarExito(true);
      onCerrar();
    }
  };

  // El cartel de éxito tiene que seguir montado aunque el modal ya se cerró
  if (!abierto && !mostrarExito) return null;

  const mensajeError = errorLocal || error;

  return createPortal(
    <>
      {abierto && (
        <div className="modal-registro-overlay">
          <div
            ref={refDialog}
            className="modal-registro-tarjeta"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-registro-gratuito"
            aria-describedby="descripcion-registro-gratuito"
          >
            <button
              type="button"
              className="modal-registro-cerrar"
              onClick={onCerrar}
              aria-label="Cerrar"
            >
              <svg
                viewBox="0 0 14 14"
                fill="none"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6"
                />
              </svg>
            </button>

            <header className="modal-registro-header">
              <p className="modal-registro-eyebrow">Plan gratuito · 30 días</p>
              <h2 id="titulo-registro-gratuito">
                Crear cuenta con plan gratuito
              </h2>
              <p
                id="descripcion-registro-gratuito"
                className="modal-registro-descripcion"
              >
                Completá primero los datos de tu espacio y después los tuyos.
                Generaremos una contraseña temporal y la enviaremos al correo
                que indiques.
              </p>
            </header>

            <form
              className="modal-registro-form"
              onSubmit={onSubmit}
              aria-busy={cargando}
            >
              <p className="modal-registro-requeridos">
                Los campos sin la indicación «opcional» son obligatorios.
              </p>

              <fieldset className="modal-registro-grupo">
                <legend>Tu espacio</legend>
                <div className="modal-registro-grid">
                  <Campo
                    id={id("razon")}
                    etiqueta="Nombre de tu academia, gym o espacio de clases"
                    completo
                    value={form.razon_social}
                    onChange={onChange("razon_social")}
                    autoComplete="organization"
                  >
                    <small className="modal-registro-hint">
                      Si trabajás por tu cuenta, podés usar el nombre con el que
                      ofrecés tus clases.
                    </small>
                  </Campo>
                  <Campo
                    id={id("direccion")}
                    etiqueta="Dirección del espacio"
                    value={form.direccion}
                    onChange={onChange("direccion")}
                    autoComplete="street-address"
                  />
                  <div className="modal-registro-campo modal-registro-campo--textarea">
                    <label htmlFor={id("descripcion")}>Descripción (opcional)</label>
                    <textarea
                      id={id("descripcion")}
                      value={form.descripcion}
                      onChange={onChange("descripcion")}
                      rows={3}
                      placeholder="Contanos qué clases o actividades ofrecés"
                      autoComplete="off"
                    />
                  </div>
                  <div className="modal-registro-campo">
                    <label htmlFor={id("rubro")}>
                      Rubro
                      <span className="modal-registro-requerido" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <select
                      id={id("rubro")}
                      value={form.rubro}
                      onChange={onChange("rubro")}
                      required
                    >
                      <option value="">Seleccionar</option>
                      <option value="baile">Baile</option>
                      <option value="gym">Gym</option>
                    </select>
                  </div>
                  <div className="modal-registro-campo">
                    <PhoneInputField
                      label="Celular de contacto"
                      value={form.celular}
                      onChange={(val) => {
                        setForm((prev) => ({ ...prev, celular: val }));
                        setErrorLocal("");
                      }}
                      required
                    />
                    <small className="modal-registro-hint">
                      Lo usaremos para promocionar tu espacio.
                    </small>
                  </div>
                </div>
              </fieldset>

              <div className="modal-registro-imagenes">
                <div className="modal-registro-portada">
                  <div className="modal-registro-campo">
                    <label htmlFor={id("imagen")}>Logo (opcional)</label>
                    <input
                      id={id("imagen")}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                      onChange={onChangeLogo}
                      aria-describedby={id("imagen-hint")}
                    />
                    <small id={id("imagen-hint")} className="modal-registro-hint">
                      JPEG, PNG o WebP · hasta 2 MB. Podés crear la escuela sin logo.
                    </small>
                  </div>
                  <figure className="modal-registro-portada-vista modal-registro-logo-vista" aria-live="polite">
                    {logo ? (
                      <img src={logo.urlVistaPrevia} alt="Vista previa del logo de la escuela" />
                    ) : (
                      <span>Vista previa del logo</span>
                    )}
                  </figure>
                </div>
                <div className="modal-registro-portada">
                  <div className="modal-registro-campo">
                    <label htmlFor={id("portada")}>Portada (opcional)</label>
                    <input
                      id={id("portada")}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                      onChange={onChangePortada}
                      aria-describedby={id("portada-hint")}
                    />
                    <small id={id("portada-hint")} className="modal-registro-hint">
                      JPEG, PNG o WebP · hasta 2 MB. Podés crear la escuela sin portada.
                    </small>
                  </div>
                  <figure className="modal-registro-portada-vista" aria-live="polite">
                    {portada ? (
                      <img
                        src={portada.urlVistaPrevia}
                        alt="Vista previa de la portada de la escuela"
                      />
                    ) : (
                      <span>Vista previa de portada</span>
                    )}
                  </figure>
                </div>
              </div>

              <fieldset className="modal-registro-grupo">
                <legend>Responsable y acceso</legend>
                <div className="modal-registro-grid">
                  <Campo
                    id={id("nombre")}
                    etiqueta="Nombre"
                    value={form.nombre_propietario}
                    onChange={onChange("nombre_propietario")}
                    autoComplete="given-name"
                  />
                  <Campo
                    id={id("apellido")}
                    etiqueta="Apellido"
                    value={form.apellido_propietario}
                    onChange={onChange("apellido_propietario")}
                    autoComplete="family-name"
                  />
                  <Campo
                    id={id("dni")}
                    etiqueta="DNI"
                    inputMode="numeric"
                    value={form.dni_propietario}
                    onChange={onChange("dni_propietario")}
                    autoComplete="off"
                  />
                  <Campo
                    id={id("correo")}
                    etiqueta="Correo para recibir tus credenciales"
                    type="email"
                    value={form.correo}
                    onChange={onChange("correo")}
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                  >
                    <small className="modal-registro-hint">
                      Enviaremos aquí la contraseña temporal.
                    </small>
                  </Campo>
                  <Campo
                    id={id("usuario")}
                    etiqueta="Nombre de usuario (para ingresar)"
                    completo
                    value={form.usuario}
                    onChange={onChange("usuario")}
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-invalid={estadoUsuario === "no_disponible"}
                    aria-describedby={id("usuario-estado")}
                  >
                    {/* Siempre en el DOM: así el lector de pantalla anuncia los cambios */}
                    <small
                      id={id("usuario-estado")}
                      className="modal-registro-estado"
                      data-estado={estadoUsuario}
                      aria-live="polite"
                    >
                      {estadoUsuario === "verificando" && (
                        <span className="spinner_mini" aria-hidden="true" />
                      )}
                      {mensajeUsuario}
                    </small>
                  </Campo>
                </div>
              </fieldset>

              {mensajeError && (
                <div className="modal-registro-error" role="alert">
                  {mensajeError}
                </div>
              )}

              <div className="modal-registro-acciones">
                <button
                  className="btn-principal modal-registro-enviar"
                  type="submit"
                  disabled={!puedeEnviar}
                >
                  {cargando && (
                    <span className="spinner_mini" aria-hidden="true" />
                  )}
                  {cargando ? "Creando cuenta..." : "Crear cuenta gratuita"}
                </button>
                <p className="modal-registro-acceso-existente">
                  ¿Ya tenés cuenta?{" "}
                  <Link to="/login" onClick={onCerrar}>
                    Iniciá sesión
                  </Link>
                </p>
              </div>
            </form>
          </div>
        </div>
      )}
      <CartelExitoRegistro abierto={mostrarExito} />
    </>,
    document.body,
  );
};
