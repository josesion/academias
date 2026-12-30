import { LuX } from "react-icons/lu";

import { Boton } from "../../generales/Boton/Boton";
import { Inputs } from "../../generales/Inputs/Inputs";
import { CompoError } from "../../generales/Error/Error";
import { FORMATOS_LOGO_EMPRESA } from "./formularioEmpresa.funciones";

import type { EmpresasTipado } from "../../../reducers/empresas.reducer";
import "./formularioempresa.css";

/* ==========================================================================
   FORMULARIO DE EMPRESAS — ALTA (POST /api/empresa_alta) y MODIFICACIÓN
   (PUT /api/empresa_mod)

   Presentacional: recibe todo por props, no toca el estado. El modo lo dice
   `metodo`: en PUT el botón llama a `putEmpresa` y el logo arranca sin
   cambios (hay que elegir uno nuevo para reemplazarlo).

   El logo se manda como archivo en el campo `logo` del multipart, y el server
   lo valida: solo JPG, PNG o WEBP, y hasta 2 MB.
   ========================================================================== */

interface PropsFormularioEmpresa {
    /** Celdas del form en el reducer (`EmpresasTipado["formulario"]`) */
    formulario: EmpresasTipado["formulario"];
    /** Logo nuevo elegido en el form. `null` = se conserva el actual */
    logo: File | null;
    /** URL temporal del logo nuevo o URL existente de la empresa. */
    urlPrevia: string | null;
    /** Aviso del alta o de la modificación. Null = sin error */
    error: string | null;
    /** ¿Enviando? → el botón Guardar queda `disable` (muestra spinner) */
    carga: boolean;
    /** Modo del modal: `"POST"` = alta, `"PUT"` = modificación */
    metodo: EmpresasTipado["metodo"];
    cachearFormulario: (event: React.ChangeEvent<HTMLInputElement>) => void;
    /** Elige el archivo del logo */
    cambiarLogo: (event: React.ChangeEvent<HTMLInputElement>) => void;
    /** Deselecciona el logo nuevo */
    quitarLogo: (event: React.MouseEvent<HTMLButtonElement>) => void;
    /** Guarda el alta (modo POST) */
    postEmpresa: (event: React.MouseEvent<HTMLButtonElement>) => Promise<void>;
    /** Guarda la modificación (modo PUT) */
    putEmpresa: (event: React.MouseEvent<HTMLButtonElement>) => Promise<void>;
    onCerrar: () => void;
}

export const FormularioEmpresa = (props: PropsFormularioEmpresa) => {
    const {
        formulario,
        logo,
        urlPrevia,
        error,
        carga,
        metodo,
        cachearFormulario,
        cambiarLogo,
        quitarLogo,
        postEmpresa,
        putEmpresa,
        onCerrar,
    } = props;

    return (
        <form
            className="form-empresa"
            onSubmit={(event) => event.preventDefault()}
        >
            <header className="form-empresa__encabezado">
                <h2 className="form-empresa__titulo" id="form_empresa_titulo">
                    {metodo === "PUT" ? "Modificar empresa" : "Nueva empresa"}
                </h2>

                <p className="form-empresa__subtitulo">
                    {metodo === "PUT"
                        ? "Actualizá los datos. Si no elegís un logo nuevo, se conserva el actual."
                        : "Cargá los datos de la empresa. El logo y las redes son opcionales."}
                </p>
            </header>

            <div className="form-empresa__grupo form-empresa__grupo--datos">
                <Inputs
                    type="text"
                    label="Razón social"
                    placeholder="ej: ELPHIS Comunicación"
                    readonly={false}
                    name={formulario.razon_social.name}
                    value={formulario.razon_social.value}
                    onChange={cachearFormulario}
                />

                <Inputs
                    type="text"
                    label="Domicilio"
                    placeholder="Dirección de la empresa"
                    readonly={false}
                    name={formulario.domicilio.name}
                    value={formulario.domicilio.value}
                    onChange={cachearFormulario}
                />

                {/* ---------- Las 3 redes: todas opcionales ---------- */}
                <Inputs
                    type="text"
                    label="WhatsApp (opcional)"
                    placeholder="+598 99 999 999"
                    readonly={false}
                    name={formulario.whatsapp.name}
                    value={formulario.whatsapp.value}
                    onChange={cachearFormulario}
                />

                <Inputs
                    type="text"
                    label="Instagram (opcional)"
                    placeholder="@usuario"
                    readonly={false}
                    name={formulario.instagram.name}
                    value={formulario.instagram.value}
                    onChange={cachearFormulario}
                />

                <Inputs
                    type="text"
                    label="Facebook (opcional)"
                    placeholder="usuario o página"
                    readonly={false}
                    name={formulario.facebook.name}
                    value={formulario.facebook.value}
                    onChange={cachearFormulario}
                />
            </div>

            {/* ---------- Logo: input de archivo + vista previa ---------- */}
            <div className="form-empresa__grupo form-empresa__grupo--logo">
                <div className="form-empresa__logo-input">
                    <Inputs
                        type="file"
                        label="Logo (opcional)"
                        name="logo"
                        readonly={false}
                        accept={FORMATOS_LOGO_EMPRESA}
                        onChange={cambiarLogo}
                    />

                    {logo && (
                        <button
                            type="button"
                            className="form-empresa__logo-quitar"
                            aria-label="Quitar el logo nuevo"
                            onClick={quitarLogo}
                        >
                            <LuX size={14} />
                            Quitar logo nuevo
                        </button>
                    )}
                </div>

                <figure className="form-empresa__logo-panel" aria-live="polite">
                    <div className="form-empresa__logo-marco">
                        {urlPrevia ? (
                            <img
                                src={urlPrevia}
                                alt="Vista previa del logo de la empresa"
                                className="form-empresa__logo-img"
                            />
                        ) : (
                            <span className="form-empresa__logo-vacio">Logo</span>
                        )}
                    </div>

                    <figcaption className="form-empresa__logo-leyenda">
                        {logo
                            ? "Logo nuevo"
                            : urlPrevia
                                ? "Logo actual (sin cambios)"
                                : "Sin logo"}
                    </figcaption>
                </figure>
            </div>

            <div className="form-empresa__acciones">
                {/* El botón elige la función según el método */}
                <Boton
                    disable={carga}
                    clase="agregar"
                    logo={metodo === "PUT" ? "Edit" : "Add"}
                    type="button"
                    texto={metodo === "PUT" ? "Guardar cambios" : "Guardar"}
                    onClick={metodo === "PUT" ? putEmpresa : postEmpresa}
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