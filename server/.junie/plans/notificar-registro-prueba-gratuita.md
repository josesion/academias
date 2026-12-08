---
sessionId: session-261208-172042-c7m9
---

# Requisitos

### Objetivo
Al completar una inscripción gratuita desde la portada, enviar a `elphis.lat@gmail.com` un correo de seguimiento con los datos del nuevo registro y avisar que corresponde a una prueba de 30 días.

### Alcance
- Enviar el aviso solo después de crear correctamente la escuela, el usuario y la suscripción gratuita de 30 días.
- Incluir razón social, nombre y apellido del propietario, DNI, domicilio, celular, correo, rubro y usuario.
- No incluir la contraseña temporal ni adjuntar logo o portada.
- Enviar el nuevo aviso administrativo como un correo adicional: no reemplaza ni elimina el correo de bienvenida que ya recibe la persona inscrita.
- Mantener sin cambios el contenido y envío del correo de bienvenida, la respuesta del endpoint, las validaciones y la duración de la prueba.
- No agregar rutas, tablas ni dependencias.

# Diseño técnico

### Implementación actual
`src/rutas/registro.gratuito.ruta.ts` expone el alta pública y delega en `src/controladores/registro.gratuito.controlador.ts`. El controlador pasa los datos multipart a `src/Servicio/registro.gratuito.servicio.ts`, que valida los campos con `src/squemas/registro.gratuito.ts`, persiste el registro, crea la suscripción de 30 días y envía el correo de bienvenida. `src/utils/emailService.ts` ya contiene plantillas HTML/texto con escape de valores y `enviarCorreoEnBackground`, que registra fallos sin frenar el flujo. También contempla `CORREO_ADMIN` como dirección de contacto.

### Decisiones y cambios propuestos
- Agregar en `emailService.ts` una plantilla de aviso para el nuevo registro, en HTML y texto plano, escapando los valores recibidos.
- Desde `registro.gratuito.servicio.ts`, despachar ese aviso en segundo plano solamente después del alta y la suscripción exitosos, sin bloquear la respuesta al formulario.
- Usar la variable existente `CORREO_ADMIN` configurada como `elphis.lat@gmail.com`; no dejar la dirección fija en el código ni modificar credenciales. La contraseña temporal queda excluida del mensaje.
- Conservar intactos el correo de bienvenida que recibe la persona inscrita y el contrato `REGISTRO_GRATUITO_OK`; el aviso a `CORREO_ADMIN` será un segundo correo independiente.

```mermaid
graph LR
  A[Formulario de portada] --> B[POST registro gratuito]
  B --> C[Servicio de registro]
  C --> D[Escuela y usuario]
  C --> E[Suscripcion 30 dias]
  C --> F[Correo de bienvenida existente]
  F --> H[Persona inscrita]
  C --> G[Nuevo aviso en segundo plano]
  G --> I[CORREO_ADMIN]
```

### Archivos involucrados
- Modificar `src/utils/emailService.ts` para la plantilla del aviso.
- Modificar `src/Servicio/registro.gratuito.servicio.ts` para enviar el aviso tras el registro exitoso.

# Validación

### Comprobaciones
- Confirmar que el mensaje tenga los campos acordados y no incluya la contraseña temporal; verificar que los valores se escapen en HTML.
- Confirmar que no se envíe el aviso ante registros fallidos y que un fallo de correo no cambie la respuesta ni impida completar el alta.
- Ejecutar `npm run build` y las pruebas estructurales focalizadas del dominio. `tests/estructura/README.md` ya documenta fallos preexistentes en `registro.gratuito.servicio.ts` y `registro.gratuito.data.ts`; distinguirlos de regresiones de este cambio.
- No hacer envíos reales a Resend durante las pruebas.

# Delivery Steps

### ✓ Step 1: Crear el contenido del aviso de inscripción gratuita
`emailService.ts` puede generar el aviso administrativo en HTML y texto plano con datos seguros del registro.
- Añadir una plantilla de nueva inscripción gratuita que indique la prueba de 30 días.
- Incluir razón social, nombre y apellido, DNI, domicilio, celular, correo, rubro y usuario; excluir la contraseña temporal y los archivos.
- Escapar en HTML todos los valores dinámicos siguiendo las plantillas existentes.

### ✓ Step 2: Enviar el aviso tras completar el alta gratuita
Cada alta exitosa conserva el correo de bienvenida al inscrito y además dispara un aviso administrativo, sin demorar la respuesta al formulario.
- En `src/Servicio/registro.gratuito.servicio.ts`, invocar `enviarCorreoEnBackground` después de crear la suscripción, sin sustituir el envío existente de bienvenida.
- Usar `CORREO_ADMIN` configurado con `elphis.lat@gmail.com`; mantener intactos el correo de bienvenida y la respuesta del endpoint.
- Validar con `npm run build` y la prueba estructural focalizada, teniendo en cuenta los fallos preexistentes documentados para este dominio.