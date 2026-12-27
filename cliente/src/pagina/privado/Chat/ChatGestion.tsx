import { useChatGestion } from "../../../hooks/chat/useChatGestion";
import { LuMessageCircle, LuPencil, LuPlus, LuX } from "react-icons/lu";
import { ChatAlumno } from "./ChatAlumno";
import "./chat.css";

export const ChatGestion = () => {
  const {
    salas,
    cargando,
    guardando,
    error,
    aviso,
    formularioAbierto,
    salaEditada,
    salaConversacion,
    nombre,
    descripcion,
    setSalaConversacion,
    setNombre,
    setDescripcion,
    abrirFormulario,
    cerrarFormulario,
    guardarSala,
    cerrarSala,
  } = useChatGestion();

  if (salaConversacion) {
    return (
      <ChatAlumno
        key={salaConversacion.id_chat_sala}
        salaTitular={salaConversacion}
        salasTitular={salas}
        onVolverGestion={() => setSalaConversacion(null)}
        onSeleccionarSalaTitular={setSalaConversacion}
      />
    );
  }

  return (
    <section className="chat-page" aria-labelledby="chat-gestion-titulo">
      <header className="chat-page__encabezado">
        <div>
          <h1 id="chat-gestion-titulo">Salas de chat</h1>
          <p>
            Creá espacios de conversación para los alumnos con inscripción
            vigente en tu academia o gimnasio.
          </p>
        </div>
        <button
          className="chat-boton chat-boton--principal"
          type="button"
          onClick={() => abrirFormulario()}
        >
          <LuPlus aria-hidden="true" size={18} />
          Crear sala
        </button>
      </header>

      {aviso && (
        <p className="chat-aviso" role="status">
          {aviso}
        </p>
      )}
      {error && (
        <p className="chat-error" role="alert">
          {error}
        </p>
      )}

      {formularioAbierto && (
        <section
          className="chat-formulario"
          aria-labelledby="chat-formulario-titulo"
        >
          <div className="chat-formulario__encabezado">
            <h2 id="chat-formulario-titulo">
              {salaEditada ? "Editar sala" : "Crear una sala"}
            </h2>
            <button
              className="chat-icono-boton"
              type="button"
              onClick={cerrarFormulario}
              aria-label="Cerrar formulario"
              disabled={guardando}
            >
              <LuX aria-hidden="true" size={18} />
            </button>
          </div>
          <form onSubmit={guardarSala}>
            <label className="chat-campo">
              <span>Nombre de la sala</span>
              <input
                autoFocus
                autoComplete="off"
                maxLength={100}
                value={nombre}
                onChange={(evento) => setNombre(evento.target.value)}
                required
              />
            </label>
            <label className="chat-campo">
              <span>
                Descripción{" "}
                <span className="chat-texto-secundario">(opcional)</span>
              </span>
              <textarea
                maxLength={500}
                rows={3}
                value={descripcion}
                onChange={(evento) => setDescripcion(evento.target.value)}
              />
            </label>
            <div className="chat-formulario__acciones">
              <button
                className="chat-boton chat-boton--secundario"
                type="button"
                onClick={cerrarFormulario}
                disabled={guardando}
              >
                Cancelar
              </button>
              <button
                className="chat-boton chat-boton--principal"
                type="submit"
                disabled={guardando || !nombre.trim()}
              >
                {guardando
                  ? "Guardando…"
                  : salaEditada
                    ? "Guardar cambios"
                    : "Crear sala"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section
        className="chat-gestion-listado"
        aria-labelledby="chat-listado-titulo"
      >
        <div className="chat-seccion__encabezado">
          <div>
            <h2 id="chat-listado-titulo">Tus salas</h2>
            <p>
              Las salas cerradas conservan su historial. Abrí una sala para
              revisar sus mensajes y participantes conectados.
            </p>
          </div>
          <span className="chat-conteo">
            {salas.length} {salas.length === 1 ? "sala" : "salas"}
          </span>
        </div>

        {cargando ? (
          <p className="chat-estado" role="status">
            Cargando salas…
          </p>
        ) : salas.length === 0 ? (
          <div className="chat-vacio">
            <LuMessageCircle aria-hidden="true" size={25} />
            <h3>Aún no hay salas</h3>
            <p>
              Creá la primera para iniciar una conversación con los alumnos de
              tu academia o gimnasio.
            </p>
            <button
              className="chat-boton chat-boton--secundario"
              type="button"
              onClick={() => abrirFormulario()}
            >
              <LuPlus aria-hidden="true" size={17} />
              Crear primera sala
            </button>
          </div>
        ) : (
          <ul className="chat-salas-gestion">
            {salas.map((sala) => (
              <li className="chat-sala-gestion" key={sala.id_chat_sala}>
                <div className="chat-sala-gestion__info">
                  <div className="chat-sala-gestion__titulo">
                    <h3>{sala.nombre}</h3>
                    <span
                      className={`chat-estado-pill ${sala.estado === "activos" ? "chat-estado-pill--activa" : "chat-estado-pill--cerrada"}`}
                    >
                      {sala.estado === "activos" ? "Abierta" : "Cerrada"}
                    </span>
                  </div>
                  <p>{sala.descripcion || "Sin descripción"}</p>
                </div>
                <div className="chat-sala-gestion__acciones">
                  {sala.estado === "activos" && (
                    <button
                      className="chat-boton chat-boton--principal"
                      type="button"
                      onClick={() => setSalaConversacion(sala)}
                    >
                      <LuMessageCircle aria-hidden="true" size={16} />
                      Ver conversación
                    </button>
                  )}
                  <button
                    className="chat-boton chat-boton--secundario"
                    type="button"
                    onClick={() => abrirFormulario(sala)}
                  >
                    <LuPencil aria-hidden="true" size={16} />
                    Editar
                  </button>
                  {sala.estado === "activos" && (
                    <button
                      className="chat-boton chat-boton--peligro"
                      type="button"
                      onClick={() => void cerrarSala(sala)}
                    >
                      Cerrar sala
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
};
