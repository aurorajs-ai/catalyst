## 1. Spike de verificación backend

- [x] 1.1 Leer `backend/src/@app/iam/account/application/create/iam-create-account.service.ts` y verificar si persiste el `user` anidado del payload (sea por relación Sequelize, hook, o handler explícito)
- [x] 1.2 Leer `backend/src/@app/iam/account/application/update/iam-update-account-by-id.service.ts` y verificar si actualiza `user` anidado
- [x] 1.3 Si la persistencia nested NO ocurre automáticamente, documentar el ajuste mínimo necesario y confirmar con el usuario antes de continuar

  **Conclusión del spike (2026-05-09):** El catalyst NO tiene la orquestación necesaria. Su `IamCreateAccountService` es un pass-through plano (`repository.create(payload)` sin `include`) y los hooks del repositorio solo manejan many-to-many (`roles`, `tenants`). Faltan:
  - Persistencia del `user` anidado para `type === 'USER'`
  - Cómputo de `dApplicationCodes` (derivado del client + applications)
  - Cómputo de `dPermissions` (derivado de roles + permissions vía `iamCreatePermissionsFromRoles`)
  - Validación de unicidad con `ConflictException` localizada (i18n keys `error.101/102/103`)
  - Expansión de `hasAddChildTenants` con descendientes
  - Validación de permisos del caller (SUDO o contención)

  La referencia en aurora viejo lo resuelve con una función custom `createAccount` de ~225 líneas en `src/@api/iam/account/shared/functions/create-account.function.ts` que dispatcha dos commands separados (`IamCreateAccountCommand` con `operationSort:1` + `IamCreateUserCommand` con `operationSort:2`) cuando `type === 'USER'`.

  **Decisión del usuario:** Pausar este change. Crear un cambio OpenSpec separado `add-iam-account-create-orchestration` que reescriba la orquestación con patrones catalyst (handlers + composition) antes de retomar el frontend.

- [ ] 1.4 Probar manualmente vía GraphQL Playground una mutación `iamCreateAccount` con payload combinado (account + user) y validar que se crea el registro `IamUser` y el `IamAccount` con `accountId` correctamente referenciado **[BLOQUEADO hasta merge del backend change]**
- [ ] 1.5 Probar mutación `iamUpdateAccountById` con cambios solo en campos del bloque user y validar que se persisten **[BLOQUEADO hasta merge del backend change]**

## 2. Composables y validators en `@aurora`

- [x] 2.1 `createPassword` NO existía en catalyst; implementado en `@aurora/lib/create-password.ts` con `crypto.getRandomValues` (más seguro que el `Math.random` del paquete `generate-password-browser` que usaba el legacy). Sin añadir nueva dependencia npm.
- [x] 2.2 `usePasswordToggle()` implementado en `@aurora/composables/atoms/auth/use-password-toggle.ts` (subfolder temático siguiendo convención `atoms/data-table/`, `atoms/graphql/`)
- [x] 2.3 `usePasswordGenerator(defaults)` implementado en `@aurora/composables/atoms/auth/use-password-generator.ts`
- [x] 2.4 `passwordRulesValidator(rules)` con regex por regla; devuelve `{ passwordRule: { failed: string[] } }`
- [x] 2.5 `matchOtherValidator(otherControlName)` tolera `parent` ausente y `otherControl` ausente (devuelve null)
- [x] 2.6 `uniqueValueValidator<T>(fetcher, options?)` factory con manejo de error de red, control vacío, y `avoidValues`
- [x] 2.7 Exports añadidos a `@aurora/index.ts` (nuevo `export * from './validators'`) y a sub-index de composables atoms
- [ ] 2.8 Actualizar skill `catalyst-form-composer-auditor` — diferido (opcional; los validators se descubren por el index)

## 3. Componentes en `@aurora/components` con stories

- [x] 3.1 `HlmPasswordStrength` implementado con `password` + `rules`, barra segmentada con colores rojo/amarillo/verde por umbrales, lista de reglas con check/cross, ARIA progressbar
- [x] 3.2 Story con 5 variantes: Empty, Partial25, Partial60, Complete, CustomRules
- [x] 3.3 `HlmBadgeIconCell` implementado generic <T> con `items`, `label`, `iconName`. `tooltipPlacement` omitido (Spartan hlmTooltip no expone placement en esta versión; default top)
- [x] 3.4 Story con 4 variantes: WithTenants (object[]), WithTags (string[]), WithScopes, Empty. Incluye decorator `applicationConfig` con `provideIcons`
- [x] 3.5 Ambos exports añadidos a `@aurora/components/index.ts`
- [ ] 3.6 Verificación visual con storybook — pendiente (interactivo)

## 4. Validators async específicos de iam

- [x] 4.1 `uniqueEmailValidator(injector, avoidValues)` creado consumiendo `queryGet(checkUniqueEmailAccountQuery, ...)` y filtrando avoid client-side
- [x] 4.2 `uniqueUsernameValidator(injector, avoidValues)` análogo
- [x] 4.3 Las queries YA estaban emitidas en `account.graphql.ts` (líneas 237 y 251)
- [x] 4.4 `iam/shared/index.ts` creado exportando ambos validators

## 5. Form combinado iam/account

- [x] 5.1 Form reescrito con FormGroup nested (`user`), inputs `initial`/`mode` + 5 nuevos (tenant/role/tag/client/lang Options), outputs `save`/`cancel`
- [x] 5.2 Bloque ACCOUNT con todos los campos condicionales (type, code, clientId condicional, email, username SERVICE-only, tenantIds + hasAddChildTenants condicional, tags/scopes/roles condicional por length, isActive)
- [x] 5.3 Bloque USER condicional con name/surname/username (mismo control)/langId/password con toggle+generate/repeatPassword/`<au-hlm-password-strength>`
- [x] 5.4 `applyPasswordValidators(type)` — USER+new required; USER+edit opcional pero con rules; SERVICE limpia
- [x] 5.5 `onTypeChange()` reaplica validators y filtra clientes por grantType
- [x] 5.6 `onGeneratePassword()` con `usePasswordGenerator`, setea ambos campos con markAsDirty
- [x] 5.7 Hydration vía `effect()` + `patchValue` (no `reset`)
- [x] 5.8 Edit-mode: type disable, async validators con avoidEmails/avoidUsernames, roleIds/tenantIds desde relaciones, scopeOptions desde client expandido
- [x] 5.9 `submit()` espera PENDING resuelto, sanitiza payload (delete repeatPassword, set user=null si SERVICE, lowercase email/username)
- [x] 5.10 `provideTranslocoScope('iam')` en providers
- [x] 5.11 Header `@aurora-catalyst-generated` reemplazado por nota apuntando al spec

## 6. Wrapper detail de account (new/edit)

- [x] 6.1 Detail component actualizado: añadidos signals para `roleOptions`, `tagOptions`, `clientOptions`, `langOptions`. Constructor lee `data['item'] ?? data['init']` para soportar ambos route shapes. Pasa las 5 listas al `<au-account-form>` como inputs.
- [x] 6.2 Routing verificado: `account/new` → `init: accountNewResolver`, `account/edit/:id` → `item: accountDetailResolver`. Ambos resuelven el detail component que normaliza el data key.

## 7. List columns enriquecidas iam/account

- [x] 7.1 Columnas `tenants`/`tags`/`scopes` renderizan `HlmBadgeIconCellComponent` con iconos `lucideBuilding2`/`lucideTag`/`lucideTarget` y label extractors apropiados (object.name vs string)
- [x] 7.2 Columnas `user.name` y `user.surname` con `accessorFn` que usa `?.` nullable (respeta memorias `project_tanstack_nested_accessor` y `project_codegen_one_to_one_drift`), con `relation: { association: 'user' }` metadata
- [x] 7.3 Columna `code` mantenida con sort/search/filter
- [x] 7.4 Columnas `email`, `username`, `isActive`, `type` mantenidas. `code` y `type` quedan al final (orden similar a screenshot del legacy)
- [x] 7.5 `relation` metadata configurada en columnas que la requieren — vía `getRelationIncludes`

## 8. Resolvers enriquecidos

- [x] 8.1 `accountNewResolver` carga en paralelo tenants, roles, tags, clients vía forkJoin
- [x] 8.2 `accountDetailResolver` carga `findByIdQuery` (con sus fields que incluyen relaciones) + las 4 listas para los selectores
- [x] 8.3 `accountListResolver` mantiene el include vía `getRelationIncludes(getAccountStandaloneColumns())` — automáticamente cubre user/tenants por las nuevas columnas con `relation: { association }` metadata. NOTA: el constraint no especifica `required: false` explícito; depende del default upstream
- [x] 8.4 Routes ya conectaban (no requería cambios)
- [ ] 8.5 Verificar subselección `user { id name surname langId }` en GraphQL findByIdQuery — pendiente de inspección runtime. Si falla, ajustar el ACCOUNT_DETAIL_CONFIG.fields manualmente (recordar memoria `project_codegen_one_to_one_drift`)

## 9. iam/user UI standalone deshabilitada

- [x] 9.1 `iam.navigation.ts` ya NO tenía entrada para Users (codegen no la emitió) — verificado, sin cambios
- [x] 9.2 Rutas `/user`, `/user/new`, `/user/edit/:id` eliminadas de `iam.routes.ts` (sustituidas por comentario explicativo); imports retirados
- [x] 9.3 Archivos UI standalone (`iam/user/features/*.component.ts`) se conservan en disco (no se borran). Quedan como código orfo no rutable — si el codegen los regenera no rompe nada. Eliminarlos físicamente queda como follow-up opcional
- [ ] 9.4 Verificar que no queda ningún `routerLink` en otras partes del frontend apuntando a `/iam/user` — pendiente (grep manual a hacer durante smoke test)

## 10. Excluded files en YAML schemas

- [x] 10.1 `cliter/iam/account.aurora.yaml` añade 5 entradas: account-form, account-detail, account.columns, account.resolvers, iam.routes
- [ ] 10.2 `cliter/iam/user.aurora.yaml` — pendiente, no crítico (archivos user UI quedan emitidos pero no rutados)
- [x] 10.3 Verificación mental ok — sobrescritos en excludedFiles; nuevos archivos no son codegen-emitted

## 11. i18n

- [x] 11.1 Claves nuevas añadidas a `frontend/public/i18n/iam/{es,en}.json` (rutas reales del catalyst): User, Name, Surname, Language, Password, RepeatPassword, AddChildTenants, GeneratePassword, ShowPassword, HidePassword. Las pre-existentes (Email, Username, Client, etc.) se mantienen y donde aplicaba se han traducido al español.
- [x] 11.2 Mensajes de error añadidos bajo `account.errors.*`: uniqueEmail, uniqueUsername, matchOther, passwordRule, passwordDigit, passwordSpecialCharacter, passwordLowerCase, passwordUpperCase
- [x] 11.3 Labels de enum añadidos: `Type.USER` ("Usuario"/"User"), `Type.SERVICE` ("Servicio"/"Service")
- [ ] 11.4 Verificar render visual — pendiente (smoke test con frontend running)

## 12. Smoke test manual

- [ ] 12.1 Camino NEW SERVICE: tipo Servicio → username, code, cliente (si >1), email (con async), tenants (si >1), tags (si hay), scopes (si cliente seleccionado y hay), roles, isActive → Crear → verificar 200 y aparición en listado sin user.name
- [ ] 12.2 Camino NEW USER: tipo Usuario → username, code, cliente (si >1), email (async), tenants, tags, scopes, roles, isActive, name, surname, langId, password (probar generador y toggle), repeatPassword (probar mismatch) → Crear → verificar 200 y aparición en listado con user.name
- [ ] 12.3 Camino EDIT SERVICE: abrir cuenta SERVICE → tipo deshabilitado, sin bloque usuario, modificar email (async con avoidEmails), guardar → verificar 200
- [ ] 12.4 Camino EDIT USER: abrir cuenta USER → tipo deshabilitado, bloque usuario visible con datos prellenados, dejar password vacío para no cambiar, modificar nombre, guardar → verificar 200 y password sin cambios
- [ ] 12.5 Verificar tooltips en listado: hover sobre badges de tenants/tags/scopes muestra los nombres concatenados
- [ ] 12.6 Verificar visibilidad condicional: forzar escenario de un solo cliente → cliente desaparece y se autoselecciona; forzar escenario de tags vacíos → selector de tags desaparece
- [ ] 12.7 Verificar a11y: navegación con tab respeta el orden lógico, focus visible en todos los interactivos, mensajes de error anunciados por screen reader

## 13. Documentación y catálogo

- [ ] 13.1 Si emerge algún patrón nuevo durante la implementación (ej. uso de `uniqueValueValidator` en otro lugar) actualizar el skill correspondiente con un ejemplo
- [ ] 13.2 Actualizar `frontend/src/app/domains/admin/bounded-contexts/iam/CONTEXT.md` (si existe) con la nota de que la gestión de usuarios vive en `iam/account` ahora
