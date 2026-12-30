import "./formulariosuscripcion.css";

import { Boton } from "../../generales/Boton/Boton";
import { CompoError } from "../../generales/Error/Error";
import { SelectorOpt } from "../../generales/CompSelecObt/SelectorOpt";

import type { CeldasInput } from "../../../reducers/suspcripciones";
import type {
  EscuelaSelect,
  PlanSaasRow,
} from "../../../servicio/suspcripciones.fetch";

/* ==========================================================================
   FORMULARIO DE SUSCRIPCIONES (POST / PUT)

   Presentacional: recibe todo por props, no toca el estado.
   Elige POST o PUT según `metodo`, igual que FormularioEscuelas.
   ========================================================================== */

/** Claves exactas del formulario en el reducer de suscripciones */
export interface FormularioSuscripcionTipado {
  id_escuela: CeldasInput;
  id_plan_saas: CeldasInput;
  fecha_inscripcion: CeldasInput;
  estado: CeldasInput;
}

interface PropsFormSuscripciones {
  metodo: "POST" | "PUT" | null;
  formulario: FormularioSuscripcionTipado;
  error: string | null;
  carga: boolean;
  cargaOpciones: boolean;
  errorOpciones: string | null;

  escuelas: EscuelaSelect[];
  planes: PlanSaasRow[];

  /* Tipos de eventos de los campos que conserva el formulario. */
  cachearFormulario: (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => void;
  postSuscripcion: (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => Promise<void>;
  putSuscripcion: (event: React.MouseEvent<HTMLButtonElement>) => Promise<void>;
  onCerrar: () => void;
}

export const FormularioSuscripciones = (props: PropsFormSuscripciones) => {
  const {
    metodo,
    formulario,
    error,
    carga,
    cargaOpciones,
    errorOpciones,
    escuelas,
    planes,
    cachearFormulario,
    postSuscripcion,
    putSuscripcion,
    onCerrar,
  } = props;

  return (
    <form className="form-susp" action="">
      <header className="form-susp__encabezado">
        <h2 className="form-susp__titulo" id="form_susp_titulo">
          {metodo === "PUT" ? "Editar suscripción" : "Nueva suscripción"}
        </h2>
        <p className="form-susp__subtitulo">
          Elegí la academia y el plan. La fecha de inscripción se registra al guardar.
        </p>
      </header>

      <div className="form-susp__grupo form-susp__grupo--datos">
        {/* ---------- Academia ---------- */}
        <div className="form-susp__campo">
          <span className="form-susp__label">Academia</span>

          <SelectorOpt<EscuelaSelect>
            categorias={escuelas}
            itemKey="id_escuela"
            itemLabel="razon_social"
            name={formulario.id_escuela.name}
            value={formulario.id_escuela.value}
            labelDefault={
              cargaOpciones
                ? "Cargando academias..."
                : errorOpciones
                  ? "Academias no disponibles"
                  : escuelas.length === 0
                    ? "No hay academias activas"
                    : "Seleccione una academia..."
            }
            disabled={cargaOpciones || Boolean(errorOpciones) || escuelas.length === 0}
            error={cargaOpciones ? null : errorOpciones}
            onChangeSelector={cachearFormulario}
          />
        </div>

        {/* ---------- Plan ---------- */}
        <div className="form-susp__campo">
          <span className="form-susp__label">Plan</span>

          <SelectorOpt<PlanSaasRow>
            categorias={planes}
            itemKey="id_plan"
            itemLabel="descripcion"
            name={formulario.id_plan_saas.name}
            value={formulario.id_plan_saas.value}
            labelDefault={
              cargaOpciones
                ? "Cargando planes..."
                : errorOpciones
                  ? "Planes no disponibles"
                  : planes.length === 0
                    ? "No hay planes activos"
                    : "Seleccione un plan..."
            }
            disabled={cargaOpciones || Boolean(errorOpciones) || planes.length === 0}
            error={cargaOpciones ? null : errorOpciones}
            onChangeSelector={cachearFormulario}
          />
        </div>

        {/* El vencimiento NO se muestra: lo calcula el server (hoy + 1 mes).
            El estado tampoco: un alta nueva siempre nace "activo". */}
      </div>

      <div className="form-susp__acciones">
        <Boton
          disable={carga}
          clase="agregar"
          logo="Add"
          type="button"
          texto={metodo === "PUT" ? "Actualizar" : "Guardar"}
          onClick={
            metodo === "POST"
              ? postSuscripcion
              : metodo === "PUT"
                ? putSuscripcion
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
