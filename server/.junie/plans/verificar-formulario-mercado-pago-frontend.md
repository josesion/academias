---
sessionId: session-261201-184442-1lf2
---

# Requirements

### Objetivo
Completar tres cobros de autoservicio con Mercado Pago: suscripción SaaS del dueño a la plataforma, renovación del alumno a su academia y pago presencial por QR. La aprobación debe verificarse en Mercado Pago y reflejarse de forma idempotente en los registros académicos y contables que correspondan.

### Alcance
- El dueño podrá pagar/renovar el plan de la plataforma desde su cuenta; esos fondos se reciben en la cuenta de Mercado Pago de la plataforma.
- El alumno autenticado podrá elegir una academia a la que está vinculado y renovar desde el portal el mismo plan vencido usando Wallet/saldo de Mercado Pago, sin el formulario de tarjeta. No se permite pagar mientras la inscripción siga activa ni cambiar de plan en esta etapa.
- El personal podrá generar un QR dinámico por alumno/plan desde la academia; al acreditarse, se crea la inscripción/renovación y el ingreso de caja una sola vez.
- Los cobros de alumnos y QR solo estarán disponibles para academias del plan intermedio con Caja habilitada y una caja abierta. El backend debe volver a validar estas reglas aunque el frontend oculte el botón.
- Las órdenes de alumno se asociarán a la caja abierta al iniciarlas. No se permitirá cerrar esa caja mientras tenga intentos de Mercado Pago pendientes; el intento deberá terminar o cancelarse primero.
- La cuenta vendedora será distinta por dominio: cuenta de plataforma para suscripciones SaaS y cuenta conectada de la academia para pagos de alumnos. Las credenciales de la academia se gestionarán de forma segura, no se pedirán ni expondrán como texto en el frontend.
- La validación usará exclusivamente credenciales y compradores de prueba; no se harán cargos reales.

### Fuera de alcance
- Reprocesar o marcar manualmente como pagados los intentos antiguos sin una orden/pago verificable de Mercado Pago.
- Repartir comisiones entre plataforma y academia; el cobro escolar se deposita en la cuenta conectada de esa academia.
- Reemplazar el flujo de tarjeta ya existente para otros usos; los nuevos recorridos solicitados usarán Wallet/QR y se mantendrán separados.

# Technical Design

### Implementación existente
`src/Servicio/metodo.pago.servicios.ts`, `src/data/metodo.pago.data.ts`, `src/utils/fetchMercadoPago.ts` y `src/rutas/webhook.mercado.pago.ruta.ts` ya implementan Orders, consulta de estado y webhook firmado para pagos de alumnos. El intento se guarda en `pagos_online`, pero la ruta `src/rutas/metodo.pago.ruta.ts` hoy solo exige autenticación; no exige plan intermedio ni caja abierta, y la aprobación no crea inscripción ni movimiento en `detalle_caja`. La configuración de Mercado Pago es global y `pagos_online` no conserva el `id_caja` del intento.

`src/rutas/caja.rutas.ts` expone `GET /api/id_caja` y protege movimientos/cierre con `validarCajaAbierta` de `src/utils/permisos.ts`; hoy no impide cerrar una caja con órdenes externas aún pendientes. `src/Servicio/inscripciones.servicios.ts` y `src/data/inscripciones.data.ts` contienen el flujo académico/transaccional que debe reutilizarse al confirmar el pago.

En el cliente, `../cliente/src/pagina/privado/SecionAlumnos/PrincipalAlumnos/PrincipalAlumnos.tsx` ya muestra escuelas y datos del alumno, pero no ofrece renovaciones. `../cliente/src/pagina/privado/caja/Caja.tsx` es la entrada existente para el trabajo de caja. `../cliente/src/pagina/privado/Admin/PaginaPlanes/PaginaPlanes.tsx` administra el catálogo de planes SaaS, no cobra la suscripción del dueño. El QR de asistencia del portal no se reutilizará como QR de cobro.

### Decisiones acordadas
- Mantener servicios y registros separados para SaaS y para pagos escolares, compartiendo el adaptador de Mercado Pago y la recepción/verificación de notificaciones. El webhook deriva cada evento al dominio correcto por tipo y referencia interna.
- Conectar cada cuenta vendedora escolar mediante OAuth y guardar sus tokens únicamente en backend; la cuenta global de plataforma se conserva para el cobro SaaS. No se guardan Access Tokens en el navegador.
- Habilitar renovaciones y QR escolares solo con plan intermedio/Caja habilitada y caja abierta. El cobro de la suscripción SaaS del dueño queda fuera de esta restricción, para que pueda contratar o renovar aunque todavía no tenga Caja habilitada.
- Una aprobación escolar crea en una única transacción de BD el estado aprobado, la inscripción/renovación y el ingreso en `detalle_caja`. El procesamiento debe ser idempotente ante polling, webhook duplicado o reintentos.
- La caja asociada no se cierra mientras haya pagos online/QR pendientes; el cierre se habilita cuando estos finalicen o se cancelen. La comprobación ocurre en servidor y dentro de la operación de cierre.
- Los nuevos recorridos usarán el flujo Wallet de Mercado Pago para saldo/cuenta y un QR dinámico para el cobro presencial. Confirmar con la cuenta y documentación de Mercado Pago la disponibilidad exacta de Wallet y los requisitos de sucursal/POS antes de habilitar QR.

### Contratos y datos
- Extender `pagos_online` con el vínculo a `id_caja` y el canal de cobro (`wallet` o `qr`), conservando `referencia_interna`, la academia, plan, alumno, importe/moneda e identificadores de orden/transacción. El backend obtiene academia, alumno autorizado y caja desde la sesión/BD; no confía en esos IDs ni en el importe enviados por el cliente.
- Incorporar un registro de cuenta conectada por academia (identificador del vendedor, estado OAuth, vencimiento y tokens cifrados/renovables) y un registro separado de pagos SaaS, con referencia idempotente, ID de preferencia Wallet e ID del pago de Mercado Pago.
- Vincular cada inscripción y movimiento de caja con el pago aprobado para evitar duplicados. Agregar migraciones SQL aditivas bajo `consultas.data/`; definir nombres/columnas finales y aprobarlas antes de crearlas o aplicarlas.
- Para renovar desde el portal, verificar en backend que el alumno autenticado esté vinculado a la academia elegida y que el plan/importe siga vigente; no usar el DNI del cliente como única prueba de pertenencia.
- La autorización de plan y caja se verifica también en el backend con `permisosSaas.verificarPlan`/permisos de Caja y la consulta de caja abierta. No se devuelve token de vendedor ni secretos en la respuesta de configuración.

### Flujo
```mermaid
graph LR
  O[Dueño paga SaaS] --> S[Servicio SaaS]
  A[Alumno renueva] --> P[Servicio escolar]
  Q[Personal genera QR] --> P
  S --> M[Adaptador Mercado Pago]
  P --> M
  M --> W[Webhook y consulta verificada]
  W --> R[Derivación por dominio]
  R --> B[Suscripción plataforma]
  R --> C[Pago, inscripción y caja escolar]
```

### Riesgos y mitigaciones
- Un pago aprobado puede llegar en webhook duplicado o mientras hay un fallo temporal de BD: usar referencias/IDs únicos y transacción reintentable, sin duplicar inscripción ni ingreso.
- Una orden pendiente puede quedar abierta y bloquear el cierre: ofrecer cancelación/expiración cuando Mercado Pago lo permita y mostrar qué referencia impide cerrar.
- El QR presencial requiere configuración del comercio/POS de cada academia; no habilitarlo en producción hasta confirmar ese requisito y hacer una prueba de punta a punta.
- `permisosSaas` toma el tipo de plan de la sesión/JWT; al activar o renovar SaaS, actualizar también la autorización visible para que el dueño no quede con el plan anterior en una sesión ya abierta.

# Testing

### Validaciones
- Backend: denegar pagos escolares si el usuario no es de plan intermedio/Caja habilitada, no tiene caja abierta, no pertenece a la academia o el plan/importe no coincide; confirmar que también se oculta/bloquea el control en cliente.
- Caja: no cerrar mientras haya una orden/QR pendiente asociado; permitir cierre después de un estado final o cancelación, y rechazar la carrera si se intenta cerrar simultáneamente.
- Aprobación: verificar Wallet y QR con credenciales de prueba; comprobar que crea una sola inscripción y un solo `detalle_caja`, aun al repetir webhook/consulta.
- Seguridad/aislamiento: verificar que el pago escolar usa el vendedor OAuth de la academia correcta, el SaaS usa la cuenta de plataforma y ningún token privado llega al navegador.
- Suscripción SaaS: comprobar que la confirmación activa/renueva el plan, actualiza el acceso del dueño y un rechazo/no pago no lo activa.
- Ejecutar builds, pruebas focalizadas y migraciones únicamente contra la BD local de desarrollo; no usar credenciales reales ni Aiven.

# Delivery Steps

### ✓ Step 1: Aplicar elegibilidad de plan y caja al ciclo de pagos escolares
Las academias no pueden iniciar pagos escolares sin plan intermedio/Caja habilitada y caja abierta, y no pueden cerrar una caja con órdenes de Mercado Pago pendientes.

- Añadir controles de plan intermedio y Caja habilitada a `src/rutas/metodo.pago.ruta.ts` y a los servicios que crean órdenes; conservar la validación autoritativa del servidor.
- Consultar la caja abierta mediante el patrón existente de `GET /api/id_caja` y asociar cada nuevo intento a esa caja, sin aceptar `id_caja` desde el cliente.
- Extender el cierre existente de `src/rutas/caja.rutas.ts`/servicio de Caja para bloquearlo si quedan pagos/QR pendientes asociados; permitir el cierre al completar o cancelar los intentos.
- Añadir la migración aditiva necesaria para guardar el vínculo a caja/canal y probar caja cerrada, plan no permitido, pendientes y cierre concurrente.
- Conectar la disponibilidad visual en `../cliente/src/pagina/privado/caja/Caja.tsx` y los accesos de pago escolar al estado de caja, manteniendo el rechazo backend aunque el cliente sea manipulado.

### ✓ Step 2: Conectar de forma segura las cuentas de Mercado Pago de las academias
Cada academia puede vincular su cuenta vendedora y los pagos escolares usan las credenciales de esa cuenta, nunca las de otra academia.

- Añadir el flujo OAuth de vinculación/desvinculación y el almacenamiento cifrado/renovable de tokens en backend, reutilizando el adaptador de `src/utils/fetchMercadoPago.ts`.
- Crear migración para la relación academia-vendedor y endpoints autenticados para iniciar OAuth, recibir el retorno y consultar solo el estado de conexión.
- Añadir la pantalla de configuración de la academia; exponer estado y datos no secretos únicamente.
- Probar separación de vendedores, expiración/renovación de credenciales, desconexión y fallos OAuth con cuentas de prueba.

### ✓ Step 3: Habilitar pago y renovación de suscripción SaaS del dueño
El dueño puede pagar su suscripción a la cuenta de la plataforma y el plan queda activo solo tras confirmar el pago.

- Añadir registro de pagos SaaS separado de `pagos_online` y crear una preferencia `/checkout/preferences` con `purpose: "wallet_purchase"` usando la credencial central de la plataforma; el pago se completa en el checkout Wallet alojado por Mercado Pago.
- Extender `src/Servicio/suscripcion.escuela.servicios.ts` y su data para verificar precio/plan en backend y activar o renovar la suscripción tras estado confirmado, de forma idempotente.
- Añadir el recorrido de autoservicio del dueño, distinto de `../cliente/src/pagina/privado/Admin/PaginaPlanes/PaginaPlanes.tsx`, que solo administra el catálogo.
- Actualizar/renovar el contexto de plan de la sesión después de la confirmación y probar aprobado, pendiente, rechazado y notificación duplicada.

### ✓ Step 4: Añadir renovación de alumnos con Wallet desde el portal
El alumno autenticado puede elegir una academia vinculada, pagar con su cuenta/saldo de Mercado Pago y renovar el mismo plan después del vencimiento, junto con su ingreso de Caja una sola vez.

- Extender el portal `../cliente/src/pagina/privado/SecionAlumnos/PrincipalAlumnos/PrincipalAlumnos.tsx` con la academia, el mismo plan vencido, importe y resultado de renovación; bloquear el pago si aún hay inscripción activa y dejar el cambio de plan fuera de esta etapa.
- Validar vínculo alumno-academia y precio/plan en backend; crear la orden Wallet con el token OAuth de esa academia y el `id_caja` abierto que determinó el servidor.
- Al aprobar, completar transaccionalmente `pagos_online`, la inscripción/renovación y `detalle_caja`; conservar el webhook firmado y consulta/reintento idempotentes.
- Probar acceso a academias no vinculadas, falta de caja, pendiente, aprobación, rechazo, reintento y eventos duplicados con datos de prueba.
- Dejar pendiente para una fase posterior la decisión de permitir cambio de plan durante una renovación; en esta etapa solo se renueva el mismo plan.

### ✓ Step 5: Incorporar el QR presencial de cobro en Caja
El personal genera un QR de cobro dinámico ligado a alumno, plan, academia y caja; su acreditación activa la misma finalización académica/contable segura.

- Usar Orders API con `type: "qr"` y `config.qr.mode: "dynamic"`; listar los POS existentes de la cuenta OAuth de la academia y permitir que el personal seleccione uno, sin aceptar un ID no verificado ni guardar credenciales/IDs manuales.
- Añadir la acción QR a la interfaz de inscripción/Caja, bloqueada sin caja abierta, plan intermedio/Caja habilitada o cuenta vendedora conectada.
- Crear la orden QR con importe y referencia internos; mostrar el QR y su estado sin reutilizar el QR de asistencia de `PrincipalAlumnos.tsx`.
- Verificar requisitos de sucursal/POS y el formato compatible con Orders/QR para cada vendedor antes de habilitar; procesar la aprobación por el mismo flujo idempotente de inscripción y `detalle_caja`.
- Probar pago aprobado, pendiente, vencido/cancelado, caja con QR pendiente y recepción repetida del webhook, usando solo cuentas de prueba.