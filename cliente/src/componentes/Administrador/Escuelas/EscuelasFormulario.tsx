import "./formularioescuela.css";

import { Boton } from "../../generales/Boton/Boton";
import { Inputs } from "../../generales/Inputs/Inputs";
import { CompoError } from "../../generales/Error/Error";
import { SelectorOpt } from "../../generales/CompSelecObt/SelectorOpt";
import { PhoneInputField } from "../../generales/PhoneInputField/PhoneInputField";

import { type CeldasInput } from "../../../reducers/escuelas.reducer";

// Este es el tipo exacto solo para la propiedad "formulario"
export interface FormularioEscuelaTipado {
  dni_propietario: CeldasInput;
  nombre_propietario: CeldasInput;
  apellido_propietario: CeldasInput;
  razon_social: CeldasInput;
  direccion: CeldasInput;
  celular: CeldasInput;
  /** Rubro de la escuela (`baile` | `gym`). Spec 047. */
  rubro: CeldasInput;
  /** Descripción de la escuela (spec 051). Opcional. */
  descripcion: CeldasInput;
}

/**
 * Opciones del rubro (spec 047).
 *
 * El `valor` es lo que viaja al back (`escuelas.rubro`); la `etiqueta` es lo que
 * ve el administrador. Se define acá afuera para no recrear el array en cada
 * render (el select lo usa como `categorias`).
 */
const OPCIONES_RUBRO = [
  { valor: "baile", etiqueta: "Academia de baile" },
  { valor: "gym", etiqueta: "Gimnasio / Entrenamiento" },
];

interface ImagenFormularioTipado {
  imagen: File | null;
  urlVistaPrevia: string | null;
  modificado?: boolean | null;
}

interface PropsFormEscuelas {
  postEscuelas: (event: React.MouseEvent<HTMLButtonElement>) => Promise<void>;
  putEscuelas: (event: React.MouseEvent<HTMLButtonElement>) => Promise<void>;
  cambioImagen: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCerrar: () => void;
  cachearFormulario: (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => void;
  metodo: "POST" | "PUT" | null;
  formulario: FormularioEscuelaTipado;
  imagen: ImagenFormularioTipado;
  portada: ImagenFormularioTipado;
  cambioPortada: (e: React.ChangeEvent<HTMLInputElement>) => void;
  error: string | null;
  carga: boolean;
}

export const FormularioEscuelas = (data: PropsFormEscuelas) => {
  const {
    error,
    carga,
    formulario,
    metodo,
    postEscuelas,
    putEscuelas,
    onCerrar,
    imagen,
    portada,
    cambioImagen,
    cambioPortada,
    cachearFormulario,
  } = data;

  const { urlVistaPrevia } = imagen;
  const { urlVistaPrevia: urlPortadaVistaPrevia } = portada;

  return (
    <form action="" className="form-escuela">
      <header className="form-escuela__encabezado">
        <h2 className="form-escuela__titulo" id="form_escuela_titulo">
          Datos de la Academia
        </h2>
        <p className="form-escuela__subtitulo">
          Completá la información del propietario y de la academia.
        </p>
      </header>

      <div className="form-escuela__grupo form-escuela__grupo--datos">
        <Inputs
          type="number"
          placeholder="Dni del propietario"
          label="Dni Cliente"
          name={formulario.dni_propietario.name}
          value={formulario.dni_propietario.value}
          readonly={false}
          onChange={cachearFormulario}
        />{" "}
        <Inputs
          type="text"
          placeholder="Nombre Academia"
          label="Razon Social"
          name={formulario.razon_social.name}
          value={formulario.razon_social.value}
          readonly={false}
          onChange={cachearFormulario}
        />
        <Inputs
          type="text"
          placeholder="Apellido"
          label="Apellido"
          name={formulario.apellido_propietario.name}
          value={formulario.apellido_propietario.value}
          readonly={false}
          onChange={cachearFormulario}
        />
        <Inputs
          type="text"
          placeholder="Nombre"
          label="Nombre"
          name={formulario.nombre_propietario.name}
          value={formulario.nombre_propietario.value}
          readonly={false}
          onChange={cachearFormulario}
        />
        <Inputs
          type="text"
          placeholder="Direccion"
          label="Direccion Academia"
          name={formulario.direccion.name}
          value={formulario.direccion.value}
          readonly={false}
          onChange={cachearFormulario}
        />
        <PhoneInputField
          label="Celular"
          value={formulario.celular.value || undefined}
          onChange={(val) => {
            cachearFormulario({
              target: { name: "celular", value: val || "" },
            } as React.ChangeEvent<HTMLInputElement | HTMLSelectElement>);
          }}
          required
        />
        <div className="form-escuela__campo form-escuela__campo--textarea">
          <label htmlFor={formulario.descripcion.name}>
            Descripción de la academia
          </label>
          <textarea
            id={formulario.descripcion.name}
            name={formulario.descripcion.name}
            value={formulario.descripcion.value}
            onChange={cachearFormulario}
            rows={3}
            placeholder="Breve descripción de la academia o gym"
          />
        </div>

        {/* ---------- Rubro (spec 047) ----------
            Va último del grupo para no alterar las columnas que ya define
            `formularioescuela.css` con `:nth-child(3)` y `:nth-child(4)`. */}
        <div className="form-escuela__campo">
          <label htmlFor={formulario.rubro.name}>Rubro de la escuela</label>

          <SelectorOpt
            categorias={OPCIONES_RUBRO}
            itemKey="valor"
            itemLabel="etiqueta"
            name={formulario.rubro.name}
            value={formulario.rubro.value}
            labelDefault="Seleccione el rubro..."
            onChangeSelector={cachearFormulario}
          />

          <p className="form-escuela__subtitulo">
            Define el tema visual y los tipos de clase que se crean al dar de
            alta la escuela.
          </p>
        </div>
      </div>

      <div className="form-escuela__grupo form-escuela__grupo--logo">
        <div className="form-escuela__logo-input">
          <Inputs
            type="file"
            placeholder="Logo"
            label="Logo Academia"
            name="imagen"
            onChange={cambioImagen}
            readonly={false}
          />
        </div>

        <figure className="form-escuela__logo-panel" aria-live="polite">
          <div className="form-escuela__logo-marco">
            {urlVistaPrevia ? (
              <img
                src={urlVistaPrevia}
                alt="Vista previa del logo de la academia"
                className="form-escuela__logo-img"
              />
            ) : (
              <span className="form-escuela__logo-vacio">Logo</span>
            )}
          </div>
          <figcaption className="form-escuela__logo-leyenda">
            {urlVistaPrevia ? "Vista previa" : "Sin logo"}
          </figcaption>
        </figure>
      </div>

      {metodo === "POST" && (
        <div className="form-escuela__grupo form-escuela__grupo--portada">
          <div className="form-escuela__portada-input">
            <Inputs
              type="file"
              label="Portada (opcional)"
              name="portada"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              onChange={cambioPortada}
              readonly={false}
              hint="JPEG, PNG o WebP · hasta 2 MB."
            />
          </div>

          <figure className="form-escuela__portada-panel" aria-live="polite">
            <div className="form-escuela__portada-marco">
              {urlPortadaVistaPrevia ? (
                <img
                  src={urlPortadaVistaPrevia}
                  alt="Vista previa de la portada de la academia"
                  className="form-escuela__portada-img"
                />
              ) : (
                <span className="form-escuela__portada-vacia">Sin portada</span>
              )}
            </div>
            <figcaption className="form-escuela__portada-leyenda">
              {urlPortadaVistaPrevia ? "Vista previa" : "Opcional"}
            </figcaption>
          </figure>
        </div>
      )}

      <div className="form-escuela__acciones">
        <Boton
          disable={carga}
          clase="agregar"
          logo="Add"
          type="button" // 👈 Lo dejamos como botón común
          texto={metodo === "PUT" ? "Actualizar" : "Guardar"}
          onClick={
            metodo === "POST"
              ? postEscuelas
              : metodo === "PUT"
                ? putEscuelas
                : undefined
          }
        />
        <Boton
          clase="cancelar"
          logo="Cancel"
          type="button"
          texto="Cancelar"
          onClick={onCerrar}
        />
      </div>

      {error && <CompoError mensaje={error} />}
    </form>
  );
};
