## Why

El handler `IamCreateAccountHandler` del catalyst es un pass-through plano que delega en un servicio que solo invoca `repository.create(payload)` sin opciones de inclusión de relaciones. Como consecuencia, las mutaciones `iamCreateAccount` e `iamUpdateAccountById` actualmente:

- **Ignoran silenciosamente** el `user` anidado del payload, lo que impide crear cuentas tipo `USER` con su perfil asociado en una sola operación coordinada.
- **No computan** `dApplicationCodes` ni `dPermissions`, dos columnas no-nullables del agregado que deben derivarse server-side desde `client.applications` y `roles.permissions` respectivamente. Si el frontend intenta crear una cuenta sin estos campos, la mutación falla; si los inventa, introduce inconsistencias en el modelo de autorización.
- **No validan unicidad** de `email`, `username` ni `code` con `ConflictException` localizada antes del INSERT, lo que produce errores de DB en lugar de mensajes legibles para el usuario final.
- **No expanden** `hasAddChildTenants` con descendientes del árbol de tenants, lo que rompe el patrón de propagación que el frontend asume al ofrecer ese checkbox.
- **No validan** que el caller tenga permisos suficientes (`SUDO` o contención) para asignar los roles solicitados, abriendo una vía de escalado de privilegios (cualquier cuenta autenticada con permiso `iam.account.create` podría crear otra cuenta con permisos superiores a los suyos).

La referencia en el aurora monolítico (`backend/src/@api/iam/account/shared/functions/create-account.function.ts`) resuelve todo esto con una orquestación de ~225 líneas que combina `IamCreateAccountCommand` y `IamCreateUserCommand` con `operationSort` para un audit trail coherente, pero está construida sobre el `CommandBus`/`QueryBus` (CQRS clásico) que catalyst ya no usa. Este cambio reescribe la orquestación con el patrón canónico catalyst (handler que orquesta servicios inyectados directamente) eliminando el indirection del bus y manteniendo todas las garantías funcionales de la referencia.

Sin este cambio, el frontend rico de `iam/account` (cambio dependiente `extend-iam-account-form-with-user-and-tooltips`) no puede operar end-to-end y queda bloqueado.

## What Changes

- **Reescribir `IamCreateAccountHandler`** en `backend/src/@app/iam/account/application/create/iam-create-account.handler.ts` para orquestar:
  - Validación de unicidad de `email`, `username` y `code` antes del INSERT, inyectando los servicios `IamFindAccountService` (búsquedas con `where: { [Operator.or]: ... }`) o reutilizando los servicios de los additionalApis ya existentes (`IamCheckUniqueEmailAccountService`, `IamCheckUniqueUsernameAccountService`). Lanzar `ConflictException` con `translation: 'iam.error.uniqueEmail' | 'uniqueUsername' | 'uniqueCode'` y los placeholders necesarios.
  - Fetch de `client` con `applications` (vía `OAuthFindClientByIdService` con `include: [{ association: 'applications' }]`).
  - Fetch de `roles` con `permissions` (vía `IamGetRolesService` con `include: [{ association: 'permissions' }]`).
  - Cómputo de `dApplicationCodes = client.applications.map(a => a.code)`.
  - Cómputo de `dPermissions = iamCreatePermissionsFromRoles(roles)` usando un helper portado.
  - Validación de permisos del caller (recibido como contexto): si el caller no tiene `IamPermissions.SUDO`, sus permisos `dPermissions.all` MUST contener todos los `permissions.all` que se asignan a la nueva cuenta. Lanzar `ConflictException` 401 con `translation: 'iam.error.insufficientPermissions'` si falla.
  - Expansión de `hasAddChildTenants`: si `true`, fetchear todos los tenants y añadir descendientes de cada `tenantId` al payload usando `Obj.getNestedObjectsFromParentId` (helper upstream).
  - Llamada al `IamCreateAccountService` con el payload enriquecido (incluyendo `dApplicationCodes`, `dPermissions` y `tenantIds` expandidos).
  - Si `payload.type === 'USER'`, llamada secuencial al `IamCreateUserService` con `{ id: uuid(), accountId: payload.id, name, surname, avatar, mobile, langId, password, isTwoFactorAuthenticationEnabled: false, rememberToken: null, meta: null }` extraídos del payload.user.
  - Retorno de la cuenta vía `IamFindAccountByIdService.main(payload.id, {}, handlerMeta)`.
  - Mantener `@EmitEvent('iam.account.created')` y `@ApplySchema(IamAccountFieldSchema)`.
- **Reescribir `IamUpdateAccountByIdHandler`** en `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts` para orquestar análogamente:
  - Recomputar `dApplicationCodes` si `clientId` cambia (delta detection).
  - Recomputar `dPermissions` si `roleIds` cambia.
  - Validar unicidad de `email`/`username` con `avoidEmails`/`avoidUsernames` (excluyendo el id actual).
  - Llamar al `IamUpdateAccountByIdService` con el payload enriquecido.
  - Si `payload.user` viene en el payload y la cuenta es `type === 'USER'`, llamar al `IamUpdateUserByIdService` con el `userId` derivado de la relación 1:1 actual. Si el `password` viene vacío en `payload.user`, MUST eliminarse del payload del user (no actualizar).
  - Mantener decoradores y eventos.
- **Portar el helper `iamCreatePermissionsFromRoles`** desde aurora viejo a `backend/src/@app/iam/shared/functions/iam-create-permissions-from-roles.function.ts` con su tipo `AccountPermissions` co-localizado en `backend/src/@app/iam/shared/iam-shared.types.ts` o donde corresponda.
- **Inyectar `@CurrentAccount`** en los resolvers/controllers que invocan los handlers (`IamCreateAccountResolver`, `IamCreateAccountController`, `IamUpdateAccountByIdResolver`, `IamUpdateAccountByIdController`) para propagar la cuenta actual al handler como tercer parámetro o como campo de `handlerMeta`. Decisión técnica en `design.md`.
- **Excluir del codegen** los archivos sobreescritos vía `excludedFiles` en `blueprint/iam/account.aurora.yaml` (los handlers de create y update-by-id) y en `blueprint/iam/user.aurora.yaml` si fuera necesario.
- **Tests unitarios** para los nuevos handlers cubriendo: creación SERVICE sin user, creación USER con user nested, validación de unicidad, validación de permisos, expansión de hasAddChildTenants, update solo de account, update con user nested.

## Capabilities

### New Capabilities

- `iam-account-create-orchestration`: Reglas de orquestación cross-aggregate para crear y actualizar cuentas IAM, incluyendo validación de unicidad localizada, cómputo server-side de campos denormalizados (`dApplicationCodes`, `dPermissions`), expansión de tenants hijos, validación de permisos del caller (escalado prevenido), y creación/actualización coordinada del perfil de usuario asociado para cuentas tipo `USER`.

### Modified Capabilities

<!-- Aurora Catalyst aún no tiene specs publicados que cubran iam/account orchestration; este cambio crea la primera capability normativa. -->

## Business rules affected

Nuevas:
- en `iam/account` — Account de tipo USER MUST crear el perfil IamUser asociado en la misma operación
- en `iam/account` — Account de tipo SERVICE MUST rechazar payloads con `user` no nulo (o ignorar silenciosamente, decisión a tomar)
- en `iam/account` — `dApplicationCodes` y `dPermissions` MUST derivarse server-side desde clientId+roleIds; payloads de cliente que los incluyan se sobreescriben
- en `iam/account` — Caller sin permiso `SUDO` MUST tener todos los permisos que asigna a la nueva cuenta (regla de no-escalado)
- en `iam/account` — Email, username y code MUST ser únicos a nivel global; conflictos producen `ConflictException` localizada antes del INSERT
- en `iam/account` — `hasAddChildTenants=true` MUST expandir tenantIds con descendientes del árbol antes de persistir

## Impact

- **Backend afectado**:
  - `backend/src/@app/iam/account/application/create/iam-create-account.handler.ts` — reescrito.
  - `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts` — reescrito.
  - `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts` — nuevo.
  - `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts` — nuevo.
  - `backend/src/@app/iam/shared/functions/iam-create-permissions-from-roles.function.ts` — nuevo (portado).
  - `backend/src/@app/iam/shared/iam-shared.types.ts` (o equivalente) — nuevo si no existe, con tipo `AccountPermissions`.
  - `backend/src/@api/iam/account/resolvers/iam-create-account.resolver.ts` — modificado para propagar `@CurrentAccount`.
  - `backend/src/@api/iam/account/controllers/iam-create-account.controller.ts` — modificado análogamente.
  - `backend/src/@api/iam/account/resolvers/iam-update-account-by-id.resolver.ts` — modificado.
  - `backend/src/@api/iam/account/controllers/iam-update-account-by-id.controller.ts` — modificado.
- **YAML schemas**:
  - `blueprint/iam/account.aurora.yaml` — añadir entradas a `excludedFiles` para los handlers reescritos.
- **i18n backend** (claves nuevas para mensajes localizados):
  - `iam.error.uniqueEmail`, `iam.error.uniqueUsername`, `iam.error.uniqueCode`, `iam.error.insufficientPermissions`.
- **Dependencias**: ninguna nueva. Se utilizan servicios y modelos ya existentes (`IamCreateUserService`, `OAuthFindClientByIdService` o equivalente, `IamGetRolesService`, `IamFindAccountService`, `IamUpdateUserByIdService`, `IamGetTenantsService`).
- **Sistemas externos**: ninguno afectado.
- **Cambios desbloqueados**: `extend-iam-account-form-with-user-and-tooltips` (frontend rico) puede retomar las tasks 1.4-1.5 y subsiguientes una vez este cambio esté merged y archivado.
