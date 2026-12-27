import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  cerrarSalaChat,
  crearSalaChat,
  listarSalasGestion,
  modificarSalaChat,
  type ChatSala,
  type ChatSalaInput,
} from "../../servicio/chat.fetch";

/** Gestiona el listado, el formulario y las acciones CRUD de las salas de chat. */
export const useChatGestion = () => {
  const [salas, setSalas] = useState<ChatSala[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [salaEditada, setSalaEditada] = useState<ChatSala | null>(null);
  const [salaConversacion, setSalaConversacion] = useState<ChatSala | null>(null);
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");

  const cargarSalas = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await listarSalasGestion();
      if (respuesta.error) {
        setError(respuesta.message);
        return;
      }
      setSalas(respuesta.data ?? []);
    } catch (errorDesconocido) {
      setError(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudieron cargar las salas.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarSalas();
  }, [cargarSalas]);

  const abrirFormulario = (sala?: ChatSala) => {
    setError(null);
    setAviso(null);
    setSalaEditada(sala ?? null);
    setNombre(sala?.nombre ?? "");
    setDescripcion(sala?.descripcion ?? "");
    setFormularioAbierto(true);
  };

  const cerrarFormulario = () => {
    if (guardando) return;
    setFormularioAbierto(false);
    setSalaEditada(null);
    setNombre("");
    setDescripcion("");
  };

  const guardarSala = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const datos: ChatSalaInput = { nombre: nombre.trim(), descripcion: descripcion.trim() || null };
    if (!datos.nombre) return;

    setGuardando(true);
    setError(null);
    try {
      const respuesta = salaEditada
        ? await modificarSalaChat(salaEditada.id_chat_sala, datos)
        : await crearSalaChat(datos);
      if (respuesta.error) {
        setError(respuesta.message);
        return;
      }
      setAviso(salaEditada ? "La sala se actualizó." : "La sala se creó.");
      cerrarFormulario();
      await cargarSalas();
    } catch (errorDesconocido) {
      setError(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudo guardar la sala.");
    } finally {
      setGuardando(false);
    }
  };

  const cerrarSala = async (sala: ChatSala) => {
    if (!window.confirm(`¿Cerrar la sala “${sala.nombre}”? Los alumnos ya no podrán ingresar ni leer su historial.`)) return;
    setError(null);
    setAviso(null);
    try {
      const respuesta = await cerrarSalaChat(sala.id_chat_sala);
      if (respuesta.error) {
        setError(respuesta.message);
        return;
      }
      setAviso(`Se cerró “${sala.nombre}”.`);
      await cargarSalas();
    } catch (errorDesconocido) {
      setError(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudo cerrar la sala.");
    }
  };

  return {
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
  };
};