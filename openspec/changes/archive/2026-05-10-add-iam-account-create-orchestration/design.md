## Deuda técnica conocida — superseded by `establish-cross-bc-ports-pattern`

> **No copiar el wiring cross-BC introducido aquí.** Ver explicación abajo.

Este change introduce un acoplamiento directo cross-BC para que `IamCreateAccountHandler` pueda leer `OAuthClient.applications` y computar `dApplicationCodes`:

```ts
// backend/src/@api/o-auth/o-auth.module.ts
exports: [...OAuthServices]   // todo el catálogo expuesto

// backend/src/@api/iam/iam.module.ts
imports: [SharedModule, SequelizeModule.forFeature([...IamModels]), OAuthModule]

// backend/src/@app/iam/account/application/create/iam-create-account.handler.ts
constructor(
  ...,
  private readonly findClientByIdService: OAuthFindClientByIdService,  // <-- direct
)
```

Esto es **PARCHE consciente**. Funciona, los tests pasan (24/24), desbloquea el frontend. Pero rompe el aislamiento entre bounded contexts: `iam` importa `o-auth` a nivel de módulo, y `o-auth` expone su catálogo entero de servicios en lugar de un contrato curado.

La **solución correcta** se aborda en el cambio paralelo **`establish-cross-bc-ports-pattern`**, que:

1. Define `IClientReader` (port + `CLIENT_READER` symbol) en `@app/iam/shared/ports/` — lo que iam NECESITA, sin saber quién lo implementa.
2. Implementa `IamClientReaderAdapter` en `@api/o-auth/client/infrastructure/adapters/` — la traducción concreta que o-auth ofrece para el contrato de iam.
3. Crea `BridgesModule` en `@bridges/` con `@Global()` — composition root cross-BC, único lugar del proyecto donde se ven todas las dependencias cross-BC declaradas.
4. Promueve `SharedModule` a `@Global()` por coherencia con `CacheModule.register({isGlobal: true})` y `ConfigModule.forRoot({isGlobal: true})` que ya viven dentro.
5. Refactoriza este caso iam→o-auth como ejemplo canónico y publica skill `catalyst-cross-bc-ports`.

Tras el merge de ese change posterior:

- `IamModule.imports` deja de incluir `OAuthModule`.
- `OAuthModule.exports` vuelve a NO incluir `OAuthServices` (solo el adapter, vía bridge).
- `IamCreateAccountHandler` inyecta `@Inject(CLIENT_READER) clientReader: IClientReader` en lugar del servicio concreto.
- iam y o-auth quedan **compile-time isolated** — modificar internals de o-auth no rompe iam.

**Por qué se entrega esto como deuda y no inline en este change**: la decisión arquitectónica de cómo desacoplar BCs en catalyst trasciende este caso concreto (afectará iam↔message, iam↔whatsapp, etc.) y merece su propio audit trail en OpenSpec con design, specs y skill propios. Mezclarlo aquí ocultaría el razonamiento del patrón general dentro del cierre de un caso específico.

---

## Context

El backend de Aurora Catalyst implementa un patrón de **handlers de aplicación que orquestan servicios inyectados**. Cada handler tiene una signatura `main(payload, ...rest, handlerMeta?)` que llama a uno o varios servicios para satisfacer la operación. Los servicios encapsulan la operación atómica contra el repositorio (que a su vez extiende `SequelizeCatalystRepository` del paquete upstream `@aurorajs.dev/core-back`).

El handler de creación de cuenta actualmente generado por `aurora-catalyst-cli` es trivial:

```ts
async main(payload: IamCreateAccountInput, handlerMeta?: HandlerMeta): Promise<IamAccount> {
  await this.createService.main(payload, handlerMeta);
  return await this.findByIdService.main(payload.id, {}, handlerMeta);
}
```

Esto basta para crear el aggregate plano, pero falla para casos donde:

1. El payload incluye relaciones 1:1 anidadas (`user`) que no son parte del `INSERT` directo del aggregate.
2. Hay campos derivados (`dApplicationCodes`, `dPermissions`) que el cliente no debe poder forjar.
3. Hay invariantes pre-INSERT que requieren consultas adicionales (validación de unicidad localizada, validación de permisos del caller, expansión de descendientes).

La referencia en aurora monolítico resolvió esto con una función custom basada en `CommandBus`/`QueryBus` (CQRS clásico). Catalyst eligió un patrón más directo (servicios inyectados, sin bus de mensajes) y este cambio es la primera ocasión donde se necesita orquestar múltiples agregados (account + user) y múltiples queries auxiliares (client+applications, roles+permissions, tenants tree). Las decisiones de diseño aquí establecen el patrón canónico catalyst para este tipo de orquestación.

El catálogo de business rules para `iam` está vacío. Las invariantes implicadas existen hoy implícitas en el código de la referencia y en restricciones del schema; este cambio las hace explícitas en el handler y las declara como reglas a crystallizar post-archive.

## Goals / Non-Goals

**Goals:**

- Establecer el patrón "handler orquestador" para operaciones que cruzan agregados o requieren cálculo de campos derivados pre-persistencia.
- Garantizar que `iamCreateAccount` e `iamUpdateAccountById` cumplan todas las invariantes de la referencia (unicidad localizada, dApplicationCodes/dPermissions derivados, expansión de tenants hijos, no escalado de privilegios, creación coordinada de user para tipo USER).
- Mantener la atomicidad transaccional usando `handlerMeta.repositoryOptions.transaction` cuando esté disponible (delegando al repository upstream).
- Escribir tests unitarios siguiendo el patrón establecido en el skill `catalyst-backend-testing` (TestingModule, decoradores que se disparan, mocking de EventEmitter2).
- Dejar la orquestación legible y mantenible: secciones bien delimitadas, helpers extraídos, mensajes de error localizados.

**Non-Goals:**

- Migrar el resto del backend a un patrón CQRS con CommandBus/QueryBus. El patrón catalyst (servicios inyectados) se mantiene; solo se enriquece el handler.
- Implementar la lógica de `update-me` (otra operación con TODO scaffold). Pertenece a un cambio dedicado de profile-edit.
- Implementar `forgot-password` / `reset-password` del aggregate user. Flow público pre-auth fuera de scope.
- Implementar bulk create con orquestación (`iam-create-accounts` plural). Si surge la necesidad, será un cambio aparte; por ahora la mutación bulk queda como pass-through (suficiente para imports administrativos sin user).
- Cambiar el contrato GraphQL `IamCreateAccountInput` o `IamUpdateAccountByIdInput`. Ambos ya admiten `user` nested y los campos derivados como required (workaround: el handler los sobreescribe ignorando el valor entrante).
- Documentar las reglas de negocio en el catálogo en este cambio. Se hará post-archive vía `/business-rules:promote`.

## Decisions

### Decisión 1: Orquestación inline en el handler vs función shared importada

**Elección**: Mantener la orquestación dentro de `IamCreateAccountHandler.main()` con secciones claramente delimitadas por comentarios. No extraer a `iam/shared/functions/create-account.function.ts` como hizo la referencia.

**Alternativas consideradas**:

- *Función shared `createAccount` análoga a la referencia*. Reduce el tamaño del handler pero introduce un nivel de indirección sin valor real (la función no se reutiliza en ningún otro sitio). El bus pattern de la referencia justificaba la función externa porque el bus llamaba al CommandHandler con argumentos específicos; aquí no hay bus.
- *Particionar en métodos privados (`validateUniqueness()`, `computeDerived()`, `expandTenants()`, `createUser()`)*. Más legible pero proliferación de métodos pequeños que solo se llaman una vez.

**Rationale**: Inline con comentarios `// #region` mantiene el flujo lineal y permite seguir la operación de arriba a abajo sin saltar entre archivos. Los helpers verdaderamente reusables (`iamCreatePermissionsFromRoles`) sí se extraen a `iam/shared/functions/`.

### Decisión 2: Propagar `currentAccount` al handler como parámetro explícito

**Elección**: La signatura del handler pasa a:

```ts
async main(
  payload: IamCreateAccountInput,
  currentAccount: IamAccountResponse,
  handlerMeta?: HandlerMeta,
): Promise<IamAccount>
```

El resolver/controller decora con `@CurrentAccount() currentAccount: IamAccountResponse` y lo pasa explícitamente. El parámetro va antes de `handlerMeta` por convención (cosas obligatorias primero, metadata después).

**Alternativas consideradas**:

- *Empotrar `currentAccount` en `handlerMeta`*. `HandlerMeta` es un tipo upstream que no debería contaminarse con concerns de iam. Si el upstream cambia su forma, romper.
- *Acceder a `currentAccount` vía un servicio singleton tipo `RequestContext`*. Anti-pattern en NestJS (los servicios singleton no tienen scoped request context). Las alternativas (`REQUEST` scope) tienen costes de performance y rigidez.
- *Recibirlo como tercer parámetro nombrado en un objeto de opciones*. Aumenta la verbosidad sin valor.

**Rationale**: Parámetro explícito posicional es el pattern catalyst más legible y testeable. El test del handler simplemente pasa un mock de `IamAccountResponse` sin ninguna magia de DI. Esta decisión también afecta a `IamUpdateAccountByIdHandler` análogamente.

### Decisión 3: Validación de unicidad — fetch directo vs reutilizar additionalApi services

**Elección**: Reutilizar `IamCheckUniqueEmailAccountService` y `IamCheckUniqueUsernameAccountService` (los additionalApis existentes) inyectándolos en el handler. Para `code`, hacer un fetch directo con `IamFindAccountService` porque no hay additionalApi para `check-unique-code`.

**Alternativas consideradas**:

- *Tres fetches manuales con `[Operator.or]`*. Replicaría el patrón de la referencia, pero ya existen los servicios; no usarlos sería duplicar lógica.
- *Crear un `IamCheckUniqueCodeAccountService` adicional*. Sobrediseño; el código de la cuenta no es un concept con tracción suficiente para justificar un additionalApi propio.

**Rationale**: Reutilización de servicios existentes minimiza duplicación. La asimetría con `code` (fetch directo) está justificada porque no es un campo con la misma frecuencia de chequeo que email/username (no tiene async validator en el frontend).

### Decisión 4: Persistencia de user nested — secuencial sin transacción explícita

**Elección**: Cuando `payload.type === 'USER'`, llamar a `IamCreateUserService.main(userPayload, handlerMeta)` DESPUÉS de `IamCreateAccountService.main(accountPayload, handlerMeta)`. Si la creación del user falla, dejar que la excepción suba (no hay rollback explícito del account). Aceptar la inconsistencia transaccional como deuda técnica conocida.

**Alternativas consideradas**:

- *Envolver ambas llamadas en una transacción explícita Sequelize*. El patrón catalyst delega transacciones al `repositoryOptions` que el upstream gestiona. Inyectar manualmente un `Transaction` aquí rompería el patrón.
- *Crear el user PRIMERO, luego el account con `userId`*. Invierte la dependencia 1:1 (account.id es el accountId del user). El schema actual (`accountId` en user) impone el orden account-first.
- *Compensación explícita: si user falla, llamar a `deleteAccount(account.id)`*. Atómico pero frágil; si la compensación falla, peor que la inconsistencia.

**Rationale**: Es la estrategia que la referencia usaba y que ha funcionado en producción durante años. La inconsistencia se mitiga con: (a) el chequeo de unicidad pre-INSERT reduce drásticamente la probabilidad de fallo en CreateUser, (b) el evento `iam.account.created` puede engancharse a un janitor que limpie cuentas huérfanas si fuese necesario, (c) el `operationId` compartido en el audit permite identificar pares incompletos para análisis manual.

**Riesgo asumido**: cuenta huérfana si CreateUser falla por algo distinto a unicidad (DB caída entre statements, OOM, etc.). Mitigación documentada en sección Risks.

### Decisión 5: Update — detectar deltas para recomputar dApplicationCodes/dPermissions

**Elección**: En `IamUpdateAccountByIdHandler`, antes de invocar al service:

```ts
const existing = await this.findByIdService.main(payload.id, {}, handlerMeta);

if (payload.clientId && payload.clientId !== existing.clientId) {
  const newClient = await this.clientFindByIdService.main(payload.clientId, { include: [{ association: 'applications' }] });
  payload.dApplicationCodes = newClient.applications.map(a => a.code);
}

if (payload.roleIds) {
  const newRoles = await this.roleGetService.main({ where: { id: payload.roleIds }, include: [{ association: 'permissions' }] });
  payload.dPermissions = iamCreatePermissionsFromRoles(newRoles);
}
```

Si neither cambia, los campos quedan intactos.

**Alternativas consideradas**:

- *Recomputar siempre*. Trabajo innecesario en el caso común (update solo de email/nombre).
- *Forzar al cliente a indicar qué cambió*. Acopla al cliente a la implementación.

**Rationale**: Detección de delta server-side es invisible al cliente y mantiene los campos derivados consistentes con el modelo.

### Decisión 6: Update del user nested — solo si la cuenta es USER y password vacío significa "no cambiar"

**Elección**: En `IamUpdateAccountByIdHandler`, después de actualizar la cuenta:

```ts
if (existing.type === 'USER' && payload.user) {
  const userPayload = { ...payload.user };
  if (!userPayload.password || userPayload.password.trim() === '') {
    delete userPayload.password;  // no actualizar password si viene vacío
  }
  await this.userUpdateByIdService.main(
    { ...userPayload, id: existing.user.id },
    {},
    handlerMeta,
  );
}
```

**Alternativas consideradas**:

- *Pasar `password: undefined` al servicio*. Comportamiento inconsistente: algunos servicios upsert con undefined sobreescriben, otros no. Mejor eliminar la key.
- *Validar `password === null`*. El frontend envía `''` (string vacío) cuando el campo está pristine; chequear `null` no cubre el caso real.

**Rationale**: El comportamiento "vacío = no cambiar" matchea la UX del frontend (campo opcional en EDIT) y es seguro porque eliminamos la key antes de delegar al servicio (sin riesgo de que el upstream interprete diferente).

### Decisión 7: Validación de permisos del caller (no escalado)

**Elección**: Después de calcular `permissions = iamCreatePermissionsFromRoles(roles)`:

```ts
import { Arr } from '@aurorajs.dev/core-common';
import { IamPermissions } from '@app/iam/iam.types';

if (
  !currentAccount.dPermissions.all.includes(IamPermissions.SUDO) &&
  !Arr.contained(permissions.all, currentAccount.dPermissions.all)
) {
  throw new ConflictException({
    statusCode: 401,
    message: 'Insufficient permissions to create account with these roles',
    translation: 'iam.error.insufficientPermissions',
  });
}
```

**Alternativas consideradas**:

- *Validar a nivel de guard en el resolver*. Imposible: la lista de permisos requeridos depende del payload (roles asignados), que solo está disponible en el handler.
- *Validar en un interceptor post-procesando el payload*. Posible pero rompe la cohesión: el handler ya tiene todas las dependencias.

**Rationale**: La validación vive donde están los datos. El test unitario del handler la cubre con un caso explícito.

### Decisión 8: Tipo `IamPermissions` y archivo `iam.types.ts`

**Elección**: Crear `backend/src/@app/iam/shared/iam-shared.types.ts` con:

```ts
export type AccountPermissions = {
  all: string[];
  [roleId: string]: string[];
};

export const IamPermissions = {
  SUDO: 'iam.sudo',
  // ...
} as const;
```

**Alternativas consideradas**:

- *Co-locar en `iam-account/domain`*. El tipo se usa también desde la lógica de roles; ubicarlo en account lo acopla.
- *Importar desde aurora viejo si los nombres existen*. No procede; el aurora viejo es separado.

**Rationale**: Carpeta `iam/shared` es el patrón natural para tipos cross-aggregate dentro del bounded context.

### Decisión 9: Tests unitarios siguiendo skill `catalyst-backend-testing`

**Elección**: `iam-create-account.handler.spec.ts` cubre:

- create SERVICE sin user nested → verifica que NO se llame a `userCreateService`.
- create USER con user nested → verifica que ambos services se llamen en orden, con accountId correcto.
- email duplicado → ConflictException con translation.
- username duplicado → ConflictException con translation.
- code duplicado → ConflictException con translation.
- caller sin SUDO ni contención → ConflictException 401.
- hasAddChildTenants=true → tenantIds expandidos correctamente (mock del fetch de tenants).
- hasAddChildTenants=false → tenantIds intactos.
- dApplicationCodes y dPermissions sobrescritos aunque vengan en payload.

`iam-update-account-by-id.handler.spec.ts` cubre:

- update solo email → no recomputo de derivados.
- update con clientId nuevo → recomputo de dApplicationCodes.
- update con roleIds nuevo → recomputo de dPermissions.
- update con user nested + password vacío → no actualiza password.
- update con user nested + password nuevo → actualiza password.

**Alternativas consideradas**:

- *Solo e2e tests*. Más caros, dependientes de DB, no cubren los caminos de error con la misma granularidad.
- *Sin tests para entregar antes*. Inaceptable; este handler concentra invariantes de seguridad (validación de permisos).

**Rationale**: Tests unitarios son la primera línea de defensa para invariantes; e2e en la integración del frontend cubrirá la pila completa.

### Decisión 10: i18n para errores

**Elección**: Añadir las claves en los archivos i18n del backend (`backend/src/assets/i18n/{es,en}/iam.json` o donde estén los i18n del backend) con las keys: `iam.error.uniqueEmail`, `iam.error.uniqueUsername`, `iam.error.uniqueCode`, `iam.error.insufficientPermissions`. Los `ConflictException` lanzados llevan `translation: '<key>'` en el body para que el `GRAPHQL_ERROR_HANDLER` del frontend los traduzca.

**Rationale**: Sigue el patrón establecido por la referencia (que usaba `error.101/102/103/105`); aquí actualizamos a keys semánticas en lugar de numéricas para mejor mantenibilidad.

## Risks / Trade-offs

- **Riesgo: Inconsistencia transaccional account+user** → Mitigación: validaciones pre-INSERT minimizan probabilidad de fallo en createUser. Documentar como deuda conocida y plantear (en cambio futuro) el uso explícito de `Sequelize.transaction()` si la frecuencia de inconsistencias lo justifica.
- **Riesgo: La excepción durante la validación de permisos no muestra mensaje claro al usuario** → Mitigación: usar `translation` en el body del `ConflictException` y verificar que el frontend lo renderiza correctamente en smoke test.
- **Riesgo: El test del handler no detecta regresiones del decorator `@ApplySchema` si TestingModule no lo dispara** → Mitigación: el skill `catalyst-backend-testing` documenta que `@ApplySchema` SE dispara dentro de TestingModule. Tests añaden `expect()` sobre los efectos del schema cuando relevante.
- **Riesgo: La validación de permisos rechaza cuentas que la UI permite asignar** → Aceptado y deseado: la UI puede mostrar opciones que el backend rechaza si el caller no tiene los permisos. El error 401 con i18n informa al usuario; la UI debería pre-filtrar las opciones según `currentAccount.dPermissions` para minimizar este caso (mejora futura, fuera de scope).
- **Riesgo: `Arr.contained` y `Obj.getNestedObjectsFromParentId` no existen en la versión de `@aurorajs.dev/core-common` instalada en catalyst** → Mitigación: verificar en Task 1 del checklist; si faltan, implementar localmente en `iam/shared/utils/` con la misma signatura.
- **Riesgo: El cambio expone `currentAccount` al handler, que podría usarse para business logic adicional acoplando el handler al caller** → Aceptado; el caller es contexto legítimo para validación de permisos. El acoplamiento es deseado y limitado a esa validación.
- **Trade-off: La re-escritura aumenta el handler de 4 líneas a ~150** → Aceptado; la complejidad refleja la operación real. El alternativo (mantenerlo trivial) deja la lógica fuera del handler con peor cohesión.
- **Trade-off: El cambio introduce dependencias de servicios entre módulos (`IamCreateAccount` depende de `IamCreateUser`, `OAuthFindClient`, `IamGetRoles`, etc.)** → Aceptado; las dependencias reflejan la naturaleza orquestadora del handler. NestJS las resuelve por DI sin fricción.

## Migration Plan

1. **Portar helper** (`iamCreatePermissionsFromRoles`) y tipos (`AccountPermissions`, `IamPermissions`) primero — sin consumidores aún, no rompe nada.
2. **Modificar resolvers/controllers** para añadir `@CurrentAccount` — los handlers lo aceptan opcionalmente al principio (parámetro con default) para no romper otros call sites; al final, removemos el default cuando todos los call sites estén actualizados.
3. **Reescribir `IamCreateAccountHandler`** con la nueva orquestación. Mantener la signatura compatible.
4. **Reescribir `IamUpdateAccountByIdHandler`** análogo.
5. **Añadir `excludedFiles`** en `cliter/iam/account.aurora.yaml` para los handlers reescritos antes de cualquier `aurora-catalyst-cli sync`.
6. **Tests unitarios** se desarrollan en paralelo con cada handler y se ejecutan con `pnpm back:test`.
7. **Smoke manual** con GraphQL Playground: createAccount SERVICE, createAccount USER, updateAccount con user nested, updateAccount con password vacío, casos de error (duplicado, sin permisos).
8. **Rollback**: revertir el commit y regenerar handlers vía CLI restaura el pass-through. Las migraciones de DB no se afectan (este cambio es solo lógica de aplicación).

## Open Questions

- **¿Existe `Arr.contained` y `Obj.getNestedObjectsFromParentId` en `@aurorajs.dev/core-common` versión instalada?** → Resolver al inicio de Task 1 leyendo el package y verificando los exports. Si no existen, implementar localmente.
- **¿Es válido lanzar `ConflictException` con `statusCode: 401`?** → La referencia lo hace pero técnicamente 401 es Unauthorized. Valorar usar `ForbiddenException` (403) en su lugar. Decisión menor en implementación.
- **¿Qué hacer con bulk `iam-create-accounts` (plural)?** → Por ahora se deja como pass-through (sin orquestación). Si se requiere orquestar bulk, será cambio aparte.
- **¿El frontend envía `payload.id` (uuid generado client-side) o el backend lo genera?** → La referencia usa `payload.id` enviado por el cliente. Catalyst sigue el mismo patrón porque el contrato GraphQL `IamCreateAccountInput.id: ID!` es required. Mantener.
