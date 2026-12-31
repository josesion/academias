import { useContext } from "react";
import { RutasProtegidasContext } from "../../../contexto/protectRutas";
//Componentes
import { SelectorPlegable } from "../../generales/Selector/Selector";
import { TarjetaInscripcion } from "../TarjetaInscripcion/TarjetaInscripcion";
import { MetodoPagoInscripcion } from "../PagoInscripcion/MetodoPago";
import { Boton } from "../../generales/Boton/Boton";

//Typado
import {
  type DataAlumno,
  type DataPlan,
} from "../../../tipadosTs/inscripciones";
import type { CampoInscripcion } from "../../../reducers/inscripcionReducer";

import "./formInscripcion.css";

interface MetodoPago {
  id_metodo: number;
  descripcion_cuenta: string;
}

interface InscripcionProps {
  errorGenerico: string | null;
  errorEntidades: Record<CampoInscripcion, string | null>;
  cargaEntidades: Record<CampoInscripcion, boolean>;

  plan: DataPlan | null;
  alumno: DataAlumno | null;
  notas: string;
  enviando: boolean;

  listadoPlan: DataPlan[];
  listadoAlumno: DataAlumno[];
  busquedaAlumno: string;
  listaMetodo: MetodoPago[];
  /**
   * Id del método de pago elegido (spec 039): lo que muestra el `SelectorOpt`.
   */
  metodoPagoSeleccionado: number | null;
  referenciasCampos: {
    plan: React.Ref<HTMLInputElement>;
    alumno: React.Ref<HTMLInputElement>;
    metodoPago: React.Ref<HTMLSelectElement>;
  };

  handleCachearPlan: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleCachearAlumno: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleCachearMetodoPago: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  handleTextAreaNotas: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;

  inscribir: (e: React.FormEvent<HTMLFormElement>) => void;
  cancelar: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export const InscripcionForm: React.FC<InscripcionProps> = (props) => {
  const { rol } = useContext(RutasProtegidasContext);

  const {
    plan,
    alumno,
    notas,
    enviando,
    errorGenerico,
    errorEntidades,
    cargaEntidades,
    listadoPlan,
    listadoAlumno,
    busquedaAlumno,
    handleCachearPlan,
    handleCachearAlumno,
    handleCachearMetodoPago,
    handleTextAreaNotas,
    inscribir,
    cancelar,
  } = props;

  return (
    <form
      className="formulario_inscripcion_contenedor"
      onSubmit={inscribir}
      role="form"
      aria-labelledby="form_inscripcion_titulo"
      aria-describedby={errorGenerico ? "form_inscripcion_error" : undefined}
      noValidate
    >
      <h2 id="form_inscripcion_titulo" className="section-title">
        Contratación e Pago Inicial del Plan
      </h2>
      <div className="formulario_inscripcion_filtros">
        <SelectorPlegable<DataPlan>
          titulo="Planes activos"
          objetoListado={listadoPlan}
          onChange={handleCachearPlan}
          input_list="list_planes"
          valueKey="descripcion"
          tipo="text"
          name="descripcion"
          hint="Escribe el nombre del plan para filtrar..."
          cargando={cargaEntidades.plan}
          error={errorEntidades.plan}
          inputRef={props.referenciasCampos.plan}
          dataTour="inscripcion-plan"
        />

        <SelectorPlegable<DataAlumno>
          titulo="Alumnos activos"
          objetoListado={listadoAlumno}
          onChange={handleCachearAlumno}
          input_list="list_alumnos"
          valueKey="email"
          displayKey="persona"
          tipo="text"
          name="busqueda"
          value={busquedaAlumno}
          hint="Busca por DNI, nombre o apellido..."
          cargando={cargaEntidades.alumno}
          error={errorEntidades.alumno}
          inputRef={props.referenciasCampos.alumno}
          dataTour="inscripcion-alumno"
        />
      </div>

      <div className="formulario_inscripcion_info">
        <TarjetaInscripcion plan={plan} alumno={alumno} />

        {rol?.tipo === "intermedio" && (
          <MetodoPagoInscripcion
            listaMetodoPago={props.listaMetodo}
            valueMetodoPago={props.metodoPagoSeleccionado}
            handleCachearMetodoPago={handleCachearMetodoPago}
            handleTextAreaNotas={handleTextAreaNotas}
            notas={notas}
            cargando={cargaEntidades.metodoPago}
            error={errorEntidades.metodoPago}
            inputRef={props.referenciasCampos.metodoPago}
            dataTour="inscripcion-metodo-pago"
          />
        )}
      </div>

      <div
        className="formulario_inscripcion_mensaje_error"
        role="alert"
        aria-live="assertive"
        id="form_inscripcion_error"
      >
        {errorGenerico && <p className="mensaje_error">{errorGenerico}</p>}
      </div>

      <div className="formulario_inscripcion_botones">
        <Boton
          texto="Confirmar Inscripcion y Pagar"
          logo="Add"
          clase="aceptar"
          focus={false}
          disable={enviando}
          dataTour="inscripcion-confirmar"
        />

        <Boton
          texto="Cancelar"
          logo="Cancel"
          clase="cancelar"
          focus={false}
          onClick={cancelar}
        />
      </div>
    </form>
  );
};
