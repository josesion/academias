import { method as servicioUsuario } from "../src/Servicio/usuario.servicio";
import { method as dataUsuario } from "../src/data/usuario.data";
import { TipadoData } from "../src/tipados/tipado.data";

jest.mock("../src/utils/postHistorial", () => ({
  registroHistorial: jest.fn().mockResolvedValue({ error: false, code: "HISTORIAL_REGISTRADO" }),
}));

const modMiPerfil = servicioUsuario.modMiPerfil;

// Mock de la capa data (sin MySQL)
jest.mock("../src/data/usuario.data", () => ({
  method: {
    obtenerMiPerfil: jest.fn(),
    buscarPorCorreo: jest.fn(),
    buscarCorreoUsuario: jest.fn(),
    buscarCorreoAlumno: jest.fn(),
    buscarUsuarioDisponible: jest.fn(),
    buscarDniAlumno: jest.fn(),
    esTutor: jest.fn(),
    verificarContrasenaActual: jest.fn(),
    buscarIdUsuario: jest.fn(),
    modMiPerfil: jest.fn(),
  },
}));

const dataUsuarioMock = dataUsuario as jest.Mocked<typeof dataUsuario>;

const baseData: any = {
  usuario_id: 1,
  nuevo_usuario: undefined,
  nueva_contrasena: undefined,
  correo: undefined,
  celular: undefined,
  contrasena_actual: undefined,
};

const perfilAlumno: TipadoData<{
  usuario: string;
  nombre: string;
  apellido: string;
  correo: string;
  celular: string;
  rol: string;
  id_escuela: number;
}> = {
  error: false,
  message: "Perfil obtenido correctamente",
  data: {
    usuario: "alumno@mail.com",
    nombre: "Juan",
    apellido: "Perez",
    correo: "alumno@mail.com",
    celular: "1234567890",
    rol: "alumno",
    id_escuela: 1,
  },
  code: "PERFIL_EXISTE",
};

const perfilUsuario: TipadoData<{
  usuario: string;
  nombre: string;
  apellido: string;
  correo: string;
  celular: string;
  rol: string;
  id_escuela: number;
}> = {
  error: false,
  message: "Perfil obtenido correctamente",
  data: {
    usuario: "juanp",
    nombre: "Juan",
    apellido: "Perez",
    correo: "juan@mail.com",
    celular: "1234567890",
    rol: "usuario",
    id_escuela: 1,
  },
  code: "PERFIL_EXISTE",
};

const exitoTransaccion: TipadoData<any> = {
  error: false,
  message: "Transacción ejecutada con éxito",
  data: {
    usuario: "alumno@mail.com",
    nombre: "Juan",
    apellido: "Perez",
    correo: "alumno@mail.com",
    celular: "1234567890",
    rol: "alumno",
    id_escuela: 1,
  },
  code: "PROFILE_UPDATED",
};

describe("modMiPerfil - casos de validación y transacción", () => {
  beforeEach(() => {
    // resetAllMocks limpia implementaciones y llamadas entre tests
    jest.resetAllMocks();
    // Por defecto, obtenerMiPerfil retorna alumno y modMiPerfil retorna éxito
    dataUsuarioMock.obtenerMiPerfil.mockResolvedValue(perfilAlumno);
    dataUsuarioMock.modMiPerfil.mockResolvedValue(exitoTransaccion);
    dataUsuarioMock.esTutor.mockResolvedValue({ code: "TUTOR_NO_EXISTE" } as any);
    dataUsuarioMock.buscarDniAlumno.mockResolvedValue({
      code: "DNI_ALUMNO_EXISTE",
      data: { dni_alumno: 123 },
    } as any);
    dataUsuarioMock.buscarCorreoAlumno.mockResolvedValue({ code: "CORREO_NO_EXISTE" } as any);
    require("../src/utils/postHistorial").registroHistorial.mockResolvedValue({
      error: false,
      code: "HISTORIAL_REGISTRADO",
    });
  });

  it("CASO 1: solo cambiar celular (sin contraseña, sin otros campos) -> 200", async () => {
    const resultado = await modMiPerfil({
      ...baseData,
      celular: "9876543210",
    });

    expect(resultado.code).toBe("PROFILE_UPDATED");
    expect(resultado.error).toBe(false);
    expect(dataUsuarioMock.modMiPerfil).toHaveBeenCalledWith(
      expect.objectContaining({ celular: "9876543210", dni_alumno: 123 })
    );
    expect(dataUsuarioMock.buscarDniAlumno).toHaveBeenCalledWith(1);
  });

  it("CASO 2: alumno, correo repetido en alumnos.email -> 409 ALUMNO_EMAIL_EXISTE", async () => {
    dataUsuarioMock.buscarDniAlumno.mockResolvedValue({
      error: false,
      message: "Alumno encontrado",
      data: { dni_alumno: 123 },
      code: "DNI_ALUMNO_EXISTE",
    } as any);
    dataUsuarioMock.buscarPorCorreo.mockResolvedValue({
      error: false,
      message: "Correo disponible",
      code: "CORREO_NO_EXISTE",
    } as any);
    dataUsuarioMock.buscarCorreoAlumno.mockResolvedValue({
      error: true,
      message: "El correo ya está registrado para otro alumno",
      code: "CORREO_EXISTE",
    } as any);

    const resultado = await modMiPerfil({
      ...baseData,
      correo: "otroalumno@mail.com",
    });

    expect(resultado.error).toBe(true);
    expect(dataUsuarioMock.buscarCorreoAlumno).toHaveBeenCalledWith(
      "otroalumno@mail.com",
      expect.anything(),
      123
    );
    expect(dataUsuarioMock.modMiPerfil).not.toHaveBeenCalled();
  });

  it("permite editar el correo de un tutor sin resolver un DNI de alumno", async () => {
    dataUsuarioMock.esTutor.mockResolvedValue({ code: "TUTOR_EXISTE" } as any);
    dataUsuarioMock.buscarCorreoAlumno.mockResolvedValue({ code: "CORREO_NO_EXISTE" } as any);

    const resultado = await modMiPerfil({
      ...baseData,
      nuevo_usuario: "ana.nueva@mail.com",
      correo: "ana.nueva@mail.com",
    });

    expect(resultado.code).toBe("PROFILE_UPDATED");
    expect(dataUsuarioMock.buscarDniAlumno).not.toHaveBeenCalled();
    expect(dataUsuarioMock.modMiPerfil).toHaveBeenCalledWith(
      expect.objectContaining({ es_tutor: true, dni_alumno: undefined })
    );
  });

  it("CASO 3: alumno, nuevo_usuario repetido como correo de alumno -> 409 EMAIL_TAKEN", async () => {
    dataUsuarioMock.buscarCorreoAlumno.mockResolvedValue({
      error: true,
      message: "El correo ya está en uso",
      code: "CORREO_EXISTE",
    } as any);

    const resultado = await modMiPerfil({
      ...baseData,
      nuevo_usuario: "otroalumno@mail.com",
    });

    expect(resultado.error).toBe(true);
    expect(dataUsuarioMock.buscarCorreoAlumno).toHaveBeenCalledWith(
      "otroalumno@mail.com",
      1,
      123
    );
    expect(dataUsuarioMock.modMiPerfil).not.toHaveBeenCalled();
  });

  it("CASO 4: alumno, nuevo_usuario repetido en usuarios.email -> 409 EMAIL_TAKEN", async () => {
    dataUsuarioMock.buscarCorreoAlumno.mockResolvedValue({
      error: true,
      message: "El correo ya esta en uso",
      code: "CORREO_EXISTE",
    } as any);

    const resultado = await modMiPerfil({
      ...baseData,
      nuevo_usuario: "otro@mail.com",
    });

    expect(resultado.error).toBe(true);
    expect(dataUsuarioMock.buscarCorreoAlumno).toHaveBeenCalledWith("otro@mail.com", 1, 123);
    expect(dataUsuarioMock.modMiPerfil).not.toHaveBeenCalled();
  });

  it("CASO 5: cualquier rol, correo repetido en usuarios.email -> 409 EMAIL_TAKEN", async () => {
    dataUsuarioMock.obtenerMiPerfil.mockResolvedValue(perfilUsuario);
    dataUsuarioMock.buscarCorreoUsuario.mockResolvedValue({
      error: true,
      message: "El correo ya esta en uso",
      code: "CORREO_EXISTE",
    } as any);

    const resultado = await modMiPerfil({
      ...baseData,
      correo: "otro@mail.com",
    });

    expect(resultado.code).toBe("EMAIL_TAKEN");
    expect(resultado.error).toBe(true);
    expect(dataUsuarioMock.modMiPerfil).not.toHaveBeenCalled();
    expect(dataUsuarioMock.buscarCorreoUsuario).toHaveBeenCalledWith("otro@mail.com", 1);
  });

  it("CASO 6: rol usuario (no alumno), cambiar nuevo_usuario a email valido -> 200", async () => {
    dataUsuarioMock.obtenerMiPerfil.mockResolvedValue(perfilUsuario);
    dataUsuarioMock.buscarUsuarioDisponible.mockResolvedValue({
      error: false,
      message: "Usuario disponible",
      code: "USUARIO_NO_EXISTE",
    } as any);
    dataUsuarioMock.buscarPorCorreo.mockResolvedValue({
      error: false,
      message: "Correo disponible",
      code: "CORREO_NO_EXISTE",
    } as any);

    const resultado = await modMiPerfil({
      ...baseData,
      nuevo_usuario: "cualquier@mail.com",
    });

    expect(resultado.code).toBe("PROFILE_UPDATED");
    expect(resultado.error).toBe(false);
    expect(dataUsuarioMock.buscarCorreoAlumno).not.toHaveBeenCalled();
    expect(dataUsuarioMock.buscarDniAlumno).not.toHaveBeenCalled();
  });

  it("CASO 7: alumno, cambio exitoso de correo y usuario -> 200 transaccional con dni_alumno", async () => {
    dataUsuarioMock.buscarDniAlumno.mockResolvedValue({
      error: false,
      message: "Alumno encontrado",
      data: { dni_alumno: 123 },
      code: "DNI_ALUMNO_EXISTE",
    } as any);
    dataUsuarioMock.buscarCorreoAlumno.mockResolvedValue({
      error: false,
      message: "Email de alumno disponible",
      code: "CORREO_NO_EXISTE",
    } as any);
    dataUsuarioMock.buscarUsuarioDisponible.mockResolvedValue({
      error: false,
      message: "Usuario disponible",
      code: "USUARIO_NO_EXISTE",
    } as any);
    dataUsuarioMock.buscarPorCorreo.mockResolvedValue({
      error: false,
      message: "Correo disponible",
      code: "CORREO_NO_EXISTE",
    } as any);

    const resultado = await modMiPerfil({
      ...baseData,
      nuevo_usuario: "nuevo@mail.com",
      correo: "nuevo@mail.com",
    });

    expect(resultado.code).toBe("PROFILE_UPDATED");
    expect(resultado.error).toBe(false);
    expect(dataUsuarioMock.modMiPerfil).toHaveBeenCalledWith(
      expect.objectContaining({ dni_alumno: 123 })
    );
  });

  it("CASO 8: alumno, solo cambiar nuevo_usuario (email valido) -> 200 con dni_alumno resuelto", async () => {
    dataUsuarioMock.buscarDniAlumno.mockResolvedValue({
      error: false,
      message: "Alumno encontrado",
      data: { dni_alumno: 123 },
      code: "DNI_ALUMNO_EXISTE",
    } as any);
    dataUsuarioMock.buscarUsuarioDisponible.mockResolvedValue({
      error: false,
      message: "Usuario disponible",
      code: "USUARIO_NO_EXISTE",
    } as any);
    dataUsuarioMock.buscarPorCorreo.mockResolvedValue({
      error: false,
      message: "Correo disponible",
      code: "CORREO_NO_EXISTE",
    } as any);

    const resultado = await modMiPerfil({
      ...baseData,
      nuevo_usuario: "nuevo@mail.com",
    });

    expect(resultado.code).toBe("PROFILE_UPDATED");
    expect(resultado.error).toBe(false);
    expect(dataUsuarioMock.modMiPerfil).toHaveBeenCalledWith(
      expect.objectContaining({ dni_alumno: 123 })
    );
  });
});
