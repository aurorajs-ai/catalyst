## Why

El cambio recién archivado `add-iam-account-create-orchestration` introdujo una dependencia cross-BC entre `iam` y `o-auth` resuelta con un acoplamiento directo a nivel de módulo: `OAuthModule.exports = [...OAuthServices]` (expone el catálogo completo de servicios), `IamModule.imports = [OAuthModule]`, y `IamCreateAccountHandler` inyecta `OAuthFindClientByIdService` directamente. Su propia design.md lo declara como deuda técnica explícita ("PARCHE consciente — no copiar").

Esto rompe el aislamiento entre bounded contexts en un proyecto que está activamente posicionándose como meta-framework para construir sistemas con BCs claros. Si este parche se quedara como referencia, futuros cross-BC (iam↔message, iam↔whatsapp, message↔notification, etc.) lo replicarían y catalyst convergiría a un grafo de imports cross-BC enredado, sin curaduría de qué se expone fuera de cada BC, y sin lugar único donde un dev pueda auditar todas las dependencias cross-BC del proyecto.

El proyecto está en framework mode y `iam`/`o-auth` son módulos core. La calidad arquitectónica aquí define el patrón que se replicará en todo lo que venga después. La solución correcta es **Hexagonal puro / Ports & Adapters** con tres archivos por dependencia (port + adapter + bridge entry) y un único composition root global (`BridgesModule`). Esto sustituye al `QueryBus` global de CQRS del Aurora legacy (que catalyst eliminó deliberadamente) manteniendo desacoplamiento equivalente con type-safety en compile-time y sin la indirección de mensajería.

## What Changes

- **Establecer convención arquitectónica** para todas las dependencias cross-BC del catalyst, con tres archivos por dependencia y un composition root global:
  - El **consumer** declara qué necesita en `@app/<consumer-bc>/shared/ports/<thing>.port.ts` (interface) + `<thing>.token.ts` (Symbol DI).
  - El **supplier** implementa el contrato en `@api/<supplier-bc>/<module>/infrastructure/adapters/<consumer-bc>-<thing>.adapter.ts`.
  - El **bridge** registra el wiring en `@bridges/<consumer>-<thing>.bridge.ts` y lo expone vía `@bridges/bridges.module.ts` (carpeta nueva al nivel de `@app/`, `@api/`, `@aurora/`).
- **Crear `BridgesModule`** en `backend/src/@bridges/bridges.module.ts` con decorador `@Global()`. Es el único composition root cross-BC del proyecto: importa los módulos supplier concretos, registra los adapters como providers, y exporta solo los tokens (no las implementaciones). Cualquier handler de cualquier BC puede inyectar tokens del bridge sin que su módulo tenga que importarlo explícitamente.
- **Promover `SharedModule` a `@Global()`** por coherencia: dentro del propio shared.module ya hay `CacheModule.register({ isGlobal: true })` y `ConfigModule.forRoot({ isGlobal: true })`, pero los providers que el shared.module declara (CoreGetLangsService, CoreAddI18nConstraintService, AuditingRunner) NO son globales. Añadir `@Global()` al decorator de SharedModule resuelve la incoherencia y elimina la redundancia de `imports: [SharedModule]` en cada BC. Los imports redundantes en los módulos generados por aurora-catalyst-cli se dejan intactos (NestJS los acepta sin error); deprecarlos en codegen es trabajo de un cambio posterior en el CLI.
- **Refactorizar el caso `iam → o-auth`** archivado como ejemplo canónico del patrón:
  - Crear `IClientReader` (port) en `@app/iam/shared/ports/` con DTO `ClientWithApplications` (lo que iam consume: id + applicationCodes ya aplanados, no el modelo completo de o-auth).
  - Crear `IamClientReaderAdapter` en `@api/o-auth/client/infrastructure/adapters/`. El adapter vive con el supplier (o-auth) porque o-auth es responsable de traducir su modelo al contrato del consumer.
  - Registrar `CLIENT_READER` provider en `@bridges/iam-client-reader.bridge.ts`.
  - Modificar `IamCreateAccountHandler` y `IamUpdateAccountByIdHandler` para inyectar `@Inject(CLIENT_READER) clientReader: IClientReader` en lugar de `OAuthFindClientByIdService`.
  - **Revertir** `OAuthModule.exports` (vuelve a NO incluir `OAuthServices` — solo el adapter sale vía bridge).
  - **Revertir** `IamModule.imports = [OAuthModule]` (vuelve a `[SharedModule, SequelizeModule.forFeature(...)]`).
  - Actualizar `backend/test/mocks/` si fuera necesario; actualizar los tests unitarios de los handlers para mockear `IClientReader` con un objeto literal (más simple que mockear el service concreto).
- **Crear skill `.claude/skills/catalyst-cross-bc-ports/SKILL.md`** que documenta el patrón: cuándo usarlo, los tres archivos a crear, la convención de naming, ejemplos basados en el caso iam→o-auth, y los antipatterns a evitar (importar OtherModule directamente, exportar servicios completos sin curaduría, hacer @Global cualquier módulo sin justificación).
- **Actualizar `blueprint/iam/CONTEXT.md`** para reflejar que la lectura de OAuthClient.applications desde iam se realiza vía el port `IClientReader`, no consultando o-auth directamente.
- **Excluir del codegen** los archivos del backend introducidos manualmente para este patrón (port + adapter + bridge entry + bridges.module + handlers modificados). Algunos ya están en `excludedFiles` del cambio archivado; este change añade los nuevos.
- **BREAKING** para devs: cualquier código nuevo que necesite una dependencia cross-BC MUST seguir el patrón ports/adapters/bridges; importar módulos enteros entre BCs queda prohibido por convención (auditable vía skill y revisión).

## Capabilities

### New Capabilities

- `cross-bc-ports`: Convención arquitectónica para dependencias entre bounded contexts en el backend de Aurora Catalyst. Define la estructura de tres archivos (port + adapter + bridge entry) y el composition root global (`BridgesModule` + `SharedModule @Global()`), establece naming, ubicaciones canónicas, y las garantías de aislamiento compile-time entre BCs que el patrón ofrece.

<!-- iam-account-create-orchestration NO se lista como Modified Capability: ningún
     requirement ni scenario cambia. La implementación interna pasa a usar el port
     IClientReader en lugar del service directo, pero el contrato funcional
     (API GraphQL, ConflictException + translation, escenarios de no-escalado,
     etc.) es idéntico. El cambio se documenta en design.md como migración. -->


## Business rules affected

None.

## Impact

- **Backend afectado — código nuevo**:
  - `backend/src/@app/iam/shared/ports/client-reader.port.ts` — nuevo.
  - `backend/src/@app/iam/shared/ports/client-reader.token.ts` — nuevo.
  - `backend/src/@app/iam/shared/index.ts` — añadir reexports.
  - `backend/src/@api/o-auth/client/infrastructure/adapters/iam-client-reader.adapter.ts` — nuevo.
  - `backend/src/@bridges/bridges.module.ts` — nuevo.
  - `backend/src/@bridges/iam-client-reader.bridge.ts` — nuevo.
- **Backend afectado — código modificado**:
  - `backend/src/@aurora/shared.module.ts` — añadir decorador `@Global()`.
  - `backend/src/app.module.ts` — añadir `BridgesModule` a imports.
  - `backend/src/@api/iam/iam.module.ts` — quitar `OAuthModule` de imports.
  - `backend/src/@api/o-auth/o-auth.module.ts` — quitar `exports: [...OAuthServices]`.
  - `backend/src/@app/iam/account/application/create/iam-create-account.handler.ts` — sustituir inyección directa de `OAuthFindClientByIdService` por `@Inject(CLIENT_READER) clientReader: IClientReader`.
  - `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts` — análogo.
  - Tests unitarios de ambos handlers — actualizar mocks (de `findClientByIdService.main(...)` a `clientReader.findByIdWithApplications(...)`).
- **YAML schemas**:
  - `blueprint/iam/account.aurora.yaml` — `excludedFiles` ya incluye los handlers; sin cambios adicionales necesarios.
- **Documentación / skills**:
  - `.claude/skills/catalyst-cross-bc-ports/SKILL.md` — nuevo skill que documenta el patrón.
  - `.claude/skills/REGISTRY.md` — añadir entrada del nuevo skill.
  - `blueprint/iam/CONTEXT.md` — actualizar nota sobre lectura de OAuthClient.
- **Dependencias externas**: ninguna nueva. El patrón usa únicamente `@nestjs/common` (decoradores `@Inject`, `@Global`) y TypeScript (interfaces + Symbol DI tokens).
- **Sistemas externos**: ninguno afectado.
- **Cambios desbloqueados**: ninguno bloqueado por este específicamente; el frontend change `extend-iam-account-form-with-user-and-tooltips` puede continuar después del archive de este change porque la API GraphQL no cambia. Pero antes de su task 1.4 conviene que este change esté merged para que el caso iam→o-auth esté refactorizado.
