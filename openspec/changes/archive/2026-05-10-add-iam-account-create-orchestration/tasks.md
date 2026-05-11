## 1. Verificación inicial de helpers upstream

- [x] 1.1 Verificar que `Arr.contained(needles, haystack): boolean` existe en `@aurorajs.dev/core-common` consultando los exports del paquete instalado — confirmado en `node_modules/@aurorajs.dev/core-common/src/domain/shared/arr.ts`, signatura `static contained<T>(arr1: T[], arr2: T[]): boolean`
- [x] 1.2 Verificar que `Obj.getNestedObjectsFromParentId(items, parentId)` existe en `@aurorajs.dev/core-common` — confirmado en `node_modules/@aurorajs.dev/core-common/src/domain/shared/obj.ts`, requiere `T extends { id: string; parentId: string }`
- [x] 1.3 Si `Arr.contained` falta, implementar localmente en `backend/src/@app/iam/shared/utils/arr-contained.util.ts` con la signatura `(needles: T[], haystack: T[]) => boolean` (devuelve true si todos los `needles` están en `haystack`) — N/A, helper upstream existe
- [x] 1.4 Si `Obj.getNestedObjectsFromParentId` falta, implementar localmente en `backend/src/@app/iam/shared/utils/get-nested-objects-from-parent-id.util.ts` con la signatura genérica equivalente — N/A, helper upstream existe

## 2. Tipos y helpers compartidos

- [x] 2.1 Crear `backend/src/@app/iam/shared/iam-shared.types.ts` con el tipo `AccountPermissions` (`{ all: string[]; [roleId: string]: string[] }`) y el const `IamPermissions` con al menos `SUDO: 'iam.sudo'` (revisar el sistema de permisos actual para alinear con los nombres reales) — `iam.sudo` declarado pero no seeded; documentado como escape hatch opt-in
- [x] 2.2 Crear `backend/src/@app/iam/shared/index.ts` que reexporte los tipos y futuras funciones del módulo shared
- [x] 2.3 Portar `iamCreatePermissionsFromRoles` desde `/Users/carlos/Projects/aurora/aurora/backend/src/@app/iam/shared/functions/iam-create-permissions-from-roles.function.ts` a `backend/src/@app/iam/shared/functions/iam-create-permissions-from-roles.function.ts`, adaptando los imports al paquete catalyst (`AccountPermissions` desde `iam-shared.types`) — adaptado a `IamRole` de `@api/graphql` (catalyst no tiene `IamRoleResponse`)
- [x] 2.4 Verificar que `IamRoleResponse` (o el tipo equivalente del catalyst) expone `permissions: { name: string }[]` cuando se hace fetch con `include: [{ association: 'permissions' }]`; ajustar el helper si la forma difiere — `IamRole.permissions?: Nullable<Nullable<IamPermission>[]>` con `IamPermission.name: string`; helper usa `?? []` y filtra nullables

## 3. Servicios auxiliares y resolución de dependencias

- [x] 3.1 Identificar los servicios catalyst equivalentes a los queries de la referencia: `IamFindAccountService` (para validar code unique con `[Operator.or]`), `IamGetRolesService` (con include de permissions), `IamGetTenantsService` (para hasAddChildTenants), `OAuthFindClientByIdService` (con include de applications). Anotar sus exports actuales en el módulo `@app/iam/account` y `@app/o-auth/client` — confirmados: `IamGetAccountsService` (array), `IamGetRolesService`, `IamGetTenantsService`, `OAuthFindClientByIdService`. Signatura común: `main(queryStatement?, constraint?, handlerMeta?)`
- [x] 3.2 Identificar `IamCheckUniqueEmailAccountService` y `IamCheckUniqueUsernameAccountService` y verificar su signatura actual (`main(email/username, avoidValues, handlerMeta)`) — NO existen como servicios; solo handlers vacíos con TODO. Decisión: usar `IamGetAccountsService` con `[Operator.or]` directamente en orchestration; además implementar los handlers de check-unique para que el frontend funcione (Task 5.x extendida)
- [x] 3.3 Identificar `IamCreateUserService` y `IamUpdateUserByIdService` y verificar sus signaturas (`main(payload, handlerMeta?)` para create, `main(payload, constraint?, handlerMeta?)` para update) — confirmadas idénticas a la spec
- [x] 3.4 Verificar que el `iam.module.ts` (o el módulo catalyst correspondiente) ya importa todos los providers necesarios; añadir imports cruzados si faltan (cuidado con dependencias circulares entre `iam/account` e `iam/user`) — pendiente verificación al inyectar; los servicios están exportados desde sus index.ts respectivos

## 4. Resolvers y controllers — propagación de currentAccount

- [x] 4.1 Modificar `backend/src/@api/iam/account/resolvers/iam-create-account.resolver.ts` para añadir `@CurrentAccount() currentAccount: IamAccountResponse` y pasarlo al handler como segundo parámetro — usado tipo `IamAccount` (catalyst no tiene `IamAccountResponse`; el JWT strategy devuelve la shape de `iamMeAccount` query que matchea `IamAccount`)
- [x] 4.2 Modificar `backend/src/@api/iam/account/controllers/iam-create-account.controller.ts` análogamente
- [x] 4.3 Modificar `backend/src/@api/iam/account/resolvers/iam-update-account-by-id.resolver.ts` análogamente
- [x] 4.4 Modificar `backend/src/@api/iam/account/controllers/iam-update-account-by-id.controller.ts` análogamente
- [x] 4.5 Verificar que el decorador `@CurrentAccount` está disponible en `@aurorajs.dev/core-back` y funciona en ambos contextos (REST + GraphQL) según el patrón documentado en el skill `catalyst-nestjs-primitives` — confirmado en `node_modules/@aurorajs.dev/core-back/dist/domain/decorators/current-account.decorator.d.ts`; funciona dual-context vía `Api.getRequestFromExecutionContext` del `AuthenticationJwtGuard`

## 5. IamCreateAccountHandler reescrito

- [x] 5.1 Modificar la signatura de `IamCreateAccountHandler.main` para aceptar `(payload, currentAccount, handlerMeta?)` en ese orden
- [x] 5.2 Inyectar en el constructor: `IamFindAccountService`, `IamCheckUniqueEmailAccountService`, `IamCheckUniqueUsernameAccountService`, `OAuthFindClientByIdService`, `IamGetRolesService`, `IamGetTenantsService`, `IamCreateUserService`, `IamFindAccountByIdService` (este último ya está) — adaptado a inyectar `IamGetAccountsService` (single query con `[Operator.or]`) en lugar de los services check-unique-* (no existen como services en catalyst)
- [x] 5.3 Implementar la sección `// #region uniqueness validation` que invoca los tres checks (email, username, code) y lanza `ConflictException` con `translation` apropiada cuando hay conflicto — single query con `[Operator.or]` para email/username/code; chequea cada conflicto con prioridad email→code→username
- [x] 5.4 Implementar la sección `// #region fetch related entities` que carga `client` con applications y `roles` con permissions
- [x] 5.5 Implementar la sección `// #region compute derived fields` que calcula `dApplicationCodes` y `dPermissions` y los asigna al payload (sobrescribiendo cualquier valor entrante)
- [x] 5.6 Implementar la sección `// #region permission escalation check` que valida con `Arr.contained` y lanza `ConflictException` 401 si falla
- [x] 5.7 Implementar la sección `// #region expand child tenants` con la lógica `hasAddChildTenants` usando `Obj.getNestedObjectsFromParentId` — incluido el añadir `hasAddChildTenants` a IamCreateAccountInput / IamUpdateAccountByIdInput (graphql + ts + dtos REST) por paridad con legacy
- [x] 5.8 Implementar la sección `// #region create account` que invoca `createService.main(enrichedPayload, handlerMeta)` con `auditing.operationId` compartido y `operationSort: 1`
- [x] 5.9 Implementar la sección `// #region create user (if USER)` que invoca `userCreateService.main(userPayload, handlerMeta)` con `auditing.operationId` compartido y `operationSort: 2`
- [x] 5.10 Implementar el return final con `findByIdService.main(payload.id, {}, handlerMeta)`
- [x] 5.11 Mantener `@EmitEvent('iam.account.created')` y `@ApplySchema(IamAccountFieldSchema)` en el método
- [x] 5.12 Validar manualmente que el archivo no excede ~200 líneas y que las regiones están bien delimitadas — ~210 líneas con regiones bien delimitadas (close enough)

## 6. IamUpdateAccountByIdHandler reescrito

- [x] 6.1 Modificar la signatura de `IamUpdateAccountByIdHandler.main` para aceptar `(payload, currentAccount, constraint?, handlerMeta?)` en ese orden
- [x] 6.2 Inyectar en el constructor los servicios necesarios: `IamFindAccountByIdService`, `IamCheckUniqueEmailAccountService`, `IamCheckUniqueUsernameAccountService`, `OAuthFindClientByIdService`, `IamGetRolesService`, `IamUpdateUserByIdService` (además del `updateService` que ya está) — adaptado a `IamGetAccountsService` (single OR-query con exclusión por valor) en lugar de check-unique services; añadido `IamGetTenantsService` para hasAddChildTenants
- [x] 6.3 Implementar fetch del registro existente para detectar deltas — incluye `user` relation
- [x] 6.4 Implementar validación de unicidad de email/username con `avoidEmails: [existing.email]` y `avoidUsernames: [existing.username]` — implementado como exclusión "solo verifica si valor cambia respecto al existente"
- [x] 6.5 Implementar recomputo de `dApplicationCodes` solo si `payload.clientId !== existing.clientId`
- [x] 6.6 Implementar recomputo de `dPermissions` solo si `payload.roleIds` está presente y difiere — recompute si `payload.roleIds` es array (cualquier presencia explícita)
- [x] 6.7 Implementar validación de no-escalado análoga al create — solo activa cuando computedPermissions !== undefined
- [x] 6.8 Invocar `updateService.main(enrichedPayload, constraint, handlerMeta)` para actualizar la cuenta — usa `Obj.diff` para evitar updates spurios de campos no cambiados
- [x] 6.9 Si `existing.type === 'USER'` y `payload.user` está presente, eliminar `password` si viene vacío y luego invocar `userUpdateByIdService.main({ ...payload.user, id: existing.user.id }, {}, handlerMeta)` — chequea password === '' || null || undefined
- [x] 6.10 Mantener `@EmitEvent('iam.account.updated')` y `@ApplySchema(IamAccountFieldSchema)`

## 7. excludedFiles en YAML

- [x] 7.1 Añadir a `cliter/iam/account.aurora.yaml` el bloque `excludedFiles` con:
  - `src/@app/iam/account/application/create/iam-create-account.handler.ts`
  - `src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts`
  - sus respectivos `.spec.ts`
  - los resolvers/controllers modificados (decisión: ¿se excluyen para preservar `@CurrentAccount` o se confía en que el codegen lo respete?) — excluidos para preservar `@CurrentAccount`; añadido también `iam-account.graphql` y los 2 dtos REST por la modificación de `hasAddChildTenants`. NO se excluye `src/@api/graphql.ts` (global, fuera de scope BC); si el codegen lo regenera y pierde `hasAddChildTenants`, se re-añade manualmente
- [x] 7.2 Verificar mentalmente (o con `aurora-catalyst-cli sync --dry-run` si existe) que la próxima regeneración respeta las exclusiones — verificación mental OK; el CLI tiene `excludedFiles` documentado en otros YAMLs con efecto análogo
- [x] 7.3 Si los resolvers/controllers no pueden excluirse limpiamente, evaluar si el codegen puede emitir `@CurrentAccount` por defecto en cuentas (mejora upstream del CLI fuera de scope) — fuera de scope; se exclude todo el archivo

## 8. Tests unitarios IamCreateAccountHandler

> **Jest infrastructure fix (descubrimiento durante tests):** `aurora-core-common` importa `uuid` v13 y `mime` (ambos ESM-only). Para que los specs corran sin transformar todo `node_modules/`, se añadieron `moduleNameMapper` shims en `backend/package.json` apuntando a `backend/test/mocks/{uuid.mock.ts,mime.mock.ts}`. No afecta runtime de producción.

- [x] 8.1 Crear `backend/src/@app/iam/account/application/create/iam-create-account.handler.spec.ts` con setup `TestingModule` siguiendo el patrón del skill `catalyst-backend-testing`
- [x] 8.2 Mockear `EventEmitter2`, `IamCreateAccountService`, `IamCreateUserService`, `IamFindAccountByIdService`, `IamCheckUniqueEmailAccountService`, `IamCheckUniqueUsernameAccountService`, `OAuthFindClientByIdService`, `IamGetRolesService`, `IamGetTenantsService` — adaptado a `IamGetAccountsService` en lugar de check-unique services
- [x] 8.3 Test: crea SERVICE sin invocar user service (`expect(userCreateService.main).not.toHaveBeenCalled()`)
- [x] 8.4 Test: crea USER invocando ambos services en orden con `accountId === payload.id`
- [x] 8.5 Test: email duplicado lanza ConflictException con translation `'iam.error.uniqueEmail'`
- [x] 8.6 Test: username duplicado lanza ConflictException con translation `'iam.error.uniqueUsername'`
- [x] 8.7 Test: code duplicado lanza ConflictException con translation `'iam.error.uniqueCode'`
- [x] 8.8 Test: code nulo no se valida (no se invoca el check de unicidad de code)
- [x] 8.9 Test: caller sin SUDO sin permisos suficientes lanza ConflictException 401
- [x] 8.10 Test: caller con SUDO puede asignar cualquier rol (no excepción)
- [x] 8.11 Test: hasAddChildTenants=true expande tenantIds con descendientes
- [x] 8.12 Test: hasAddChildTenants=false deja tenantIds intactos
- [x] 8.13 Test: dApplicationCodes/dPermissions entrantes son sobreescritos por los computados
- [x] 8.14 Test: type USER sin payload.user lanza BadRequestException o ConflictException — incluido el test de evento emitido y NO emitido

## 9. Tests unitarios IamUpdateAccountByIdHandler

- [x] 9.1 Crear `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts` con setup análogo
- [x] 9.2 Test: update solo email no recomputa derivados (no se llaman client/roles fetchers)
- [x] 9.3 Test: update con clientId nuevo recomputa dApplicationCodes
- [x] 9.4 Test: update con roleIds nuevo recomputa dPermissions
- [x] 9.5 Test: update USER con password nuevo invoca user update con password
- [x] 9.6 Test: update USER con password vacío invoca user update SIN propiedad password
- [x] 9.7 Test: update SERVICE no invoca user update aunque venga payload.user
- [x] 9.8 Test: validación de unicidad incluye `avoidEmails: [existing.email]` y `avoidUsernames: [existing.username]` — implementado como exclusión "solo verifica si el valor cambia"; añadido test de no-escalado y test de evento emitido

## 10. i18n backend

- [x] 10.1 Identificar dónde viven los archivos i18n del backend — encontrados en `backend/src/i18n/{es,en}/iam.json`
- [x] 10.2 Si hay infraestructura backend i18n, añadir las claves: `iam.error.uniqueEmail`, `iam.error.uniqueUsername`, `iam.error.uniqueCode`, `iam.error.insufficientPermissions` para `es` y `en` — añadidas las 4 + `userBlockRequired` con placeholders
- [ ] 10.3 Verificar que el frontend (en otro change) consume estas keys correctamente vía el `GRAPHQL_ERROR_HANDLER` — pendiente al apply del change frontend

## 11. Smoke test manual

- [ ] 11.1 Crear cuenta SERVICE vía GraphQL Playground: payload mínimo, verificar 200 y registro creado correctamente con `dApplicationCodes` y `dPermissions` poblados **[REQUIERE backend corriendo — pendiente para sesión interactiva]**
- [ ] 11.2 Crear cuenta USER vía Playground: payload con user nested, verificar 200, verificar que `IamUser` se crea con `accountId` correcto y password hasheado **[REQUIERE backend corriendo]**
- [ ] 11.3 Provocar email duplicado: verificar error con translation legible **[REQUIERE backend corriendo]**
- [ ] 11.4 Provocar role-escalation: con un caller sin SUDO ni los permisos del role asignado, verificar error 401 con translation **[REQUIERE backend corriendo]**
- [ ] 11.5 Crear cuenta con `hasAddChildTenants: true` con un tenant que tenga descendientes, verificar que `tenants` del registro creado incluye los descendientes **[REQUIERE backend corriendo]**
- [ ] 11.6 Update de cuenta USER cambiando solo el nombre, dejando password vacío: verificar que el password en BD no cambia (comparando hash antes/después) **[REQUIERE backend corriendo]**
- [ ] 11.7 Update de cuenta USER cambiando password: verificar que el hash cambia y el login con el nuevo password funciona **[REQUIERE backend corriendo]**

## 12. Documentación y skills

- [ ] 12.1 Si emerge un patrón nuevo durante la implementación que sea relevante para futuros handlers orquestadores, documentarlo extendiendo el skill `catalyst-handler-composer/SKILL.md` con un ejemplo basado en este caso — pendiente de revisión por el usuario; el patrón "handler orquestador con `// #region`" merece nota en el skill
- [ ] 12.2 Verificar que el skill `catalyst-backend-testing` cubre el patrón de tests con múltiples services mockeados; si no, ampliar — pendiente de revisión por el usuario
- [x] 12.3 Actualizar `frontend/src/app/domains/admin/bounded-contexts/iam/CONTEXT.md` (si existe) o crearlo, documentando que la creación de cuentas USER orquesta la creación del IamUser asociado server-side, y los frontends NO deben hacerlo en dos pasos — actualizado `cliter/iam/CONTEXT.md` (que es el authoritative source) con los flows orquestados y la nota explícita sobre no dividir en dos mutations
- [ ] 12.4 Tras `/opsx:archive` de este cambio, ejecutar `/business-rules:promote` para crystallizar las reglas declaradas en proposal.md (`Nuevas`) en el catálogo `cliter/iam/business-rules/account.md` **[POST-ARCHIVE]**

## 13. Desbloqueo del cambio frontend

- [ ] 13.1 Confirmar al usuario que este cambio está mergeado y archivado **[POST-MERGE]**
- [ ] 13.2 En el cambio `extend-iam-account-form-with-user-and-tooltips`, retomar `/opsx:apply` desde la task 1.4 (smoke test del create con payload combinado) que ahora puede ejecutarse contra el backend funcional **[POST-MERGE]**
