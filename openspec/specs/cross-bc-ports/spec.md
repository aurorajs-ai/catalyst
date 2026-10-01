# cross-bc-ports Specification

## Purpose
TBD - created by archiving change establish-cross-bc-ports-pattern. Update Purpose after archive.
## Requirements
### Requirement: Estructura canónica de un port cross-BC

Toda dependencia desde un bounded context consumer a un bounded context supplier MUST declararse como un port interface en el consumer. El port MUST vivir en `backend/src/@bridges/<consumer-bc>/<feature>/ports/<consumer-bc>-<thing>.port.ts` y MUST exponer:

- Una interface TypeScript con sufijo `I<Consumer><Thing>` (PascalCase) que declara los métodos que el consumer necesita.
- Uno o más DTOs co-localizados que representan la shape mínima que el consumer realmente usa (no el modelo completo del supplier).

Los métodos de la interface MUST ser asíncronos (`Promise<>`) y los parámetros MUST tipearse explícitamente; no se permite `any` ni `unknown` salvo justificación documentada inline.

#### Scenario: Declarar un port para leer datos de otro BC

- **WHEN** el bounded context `iam` necesita leer applications asociadas a un OAuthClient
- **THEN** el repositorio contiene `backend/src/@bridges/iam/client/ports/iam-client-reader.port.ts` exportando `interface IIamClientReader { findByIdWithApplications(id: string): Promise<IamClientWithApplications> }` y `interface IamClientWithApplications { id: string; applicationCodes: string[] }`

#### Scenario: DTO del port aplana al consumer-vocabulary

- **WHEN** un consumer necesita solo un subset de un modelo del supplier (ej. solo los `code` de las applications, no los application records completos)
- **THEN** el DTO del port expone el subset ya aplanado (`applicationCodes: string[]`) en lugar del modelo completo (`applications: OAuthApplication[]`), aislando al consumer de cambios futuros en el modelo del supplier

### Requirement: Token DI co-localizado con el port

Cada port MUST tener un Symbol DI token declarado en archivo separado `backend/src/@bridges/<consumer-bc>/<feature>/ports/<consumer-bc>-<thing>.token.ts`. El símbolo MUST exportarse con nombre en SCREAMING_SNAKE_CASE que comunica el rol (`IAM_CLIENT_READER`, no `CLIENT_PORT` ni `IIAM_CLIENT_READER`).

#### Scenario: Token DI exportado como Symbol

- **WHEN** se necesita un token DI para inyectar el port `IIamClientReader`
- **THEN** existe `backend/src/@bridges/iam/client/ports/iam-client-reader.token.ts` con `export const IAM_CLIENT_READER = Symbol('IAM_CLIENT_READER')`

#### Scenario: Token y port en archivos separados

- **WHEN** un archivo de aplicación necesita solo el token (para inyectarlo) y no la interface (porque ya recibe el tipo en el parámetro)
- **THEN** puede importar `IAM_CLIENT_READER` desde `<consumer-bc>-<thing>.token.ts` sin arrastrar `IIamClientReader` ni los DTOs (que viven en `<consumer-bc>-<thing>.port.ts`)

### Requirement: Platform-capability supplier-territory read port (open-host variant)

A **platform-capability** bounded context (one that offers reusable cross-cutting capabilities to any other BC — e.g. `tools`) MUST be allowed to publish a cross-BC **read** port in the **supplier's** territory (`backend/src/@bridges/<supplier-bc>/<feature>/ports/`) — instead of the consumer's territory — when, and only when, the contract is **consumer-agnostic**: the read methods discriminate the requesting entity purely by an `entityType`-style parameter and the returned DTO is a minimal snapshot that carries no consumer-specific projection. This is the open-host / published-language shape: the supplier owns and evolves a single contract that ANY consumer injects by one stable token. All artifacts (port, token, adapter, bridge provider) MUST still live under `backend/src/@bridges/` and MUST NOT introduce any `@app/<bc>` → `@app/<other-bc>` import, per HR-BRIDGES-001 (this variant COMPLIES with it, it does not derogate it).

This variant COMPLEMENTS — it does not override — the canonical consumer-territory read port and the supplier-territory write port. The consumer-territory read port remains the default whenever the DTO is a consumer-shaped projection (an Anti-Corruption Layer). The supplier-territory read port is reserved for consumer-agnostic contracts published by platform-capability BCs. Precedents in the repository: the supplier-territory write port `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR` and the platform key-value port `TOOLS_KEY_VALUE_CONFIG`.

Naming for this variant MUST anchor on the supplier (mirroring the write-port naming exception): the port file and token are supplier-prefixed, the interface is `I<Supplier><Thing>` and the DTO carries the supplier prefix.

#### Scenario: Platform BC publishes a consumer-agnostic read contract in supplier territory

- **WHEN** a platform-capability BC (`tools`) exposes a read contract whose only consumer discriminator is an `entityType` parameter and whose DTO is a minimal snapshot with no consumer-specific fields
- **THEN** the port and its Symbol token live in the supplier's territory — `backend/src/@bridges/tools/custom-field/ports/tools-custom-field-definition-reader.port.ts` exporting `interface IToolsCustomFieldDefinitionReader` and DTO `ToolsCustomFieldDefinitionSnapshot`, with the token `TOOLS_CUSTOM_FIELD_DEFINITION_READER` — and NOT in any consumer's `@bridges/<consumer-bc>/` slice

#### Scenario: The Nth consumer adopts by injecting the existing token, adding zero bridge artifacts

- **WHEN** a new bounded context needs to read custom-field definitions for its own `entityType`
- **THEN** it injects the already-published `TOOLS_CUSTOM_FIELD_DEFINITION_READER` token (typed against `IToolsCustomFieldDefinitionReader`) and creates NO new port, NO new token, and NO new bridge provider, and requires NO edit to the hand-written `bridges.module.ts` composition root

#### Scenario: Adapter and wiring stay under @bridges/, honoring HR-BRIDGES-001

- **WHEN** the supplier-territory read port is wired
- **THEN** its adapter lives at `backend/src/@bridges/tools/custom-field/adapters/` (supplier-prefixed, `@Injectable()`), the bridge provider maps the token via `useExisting`, `BridgesModule` exports only the Symbol token, and no `@app/<bc>` imports `@app/<other-bc>` — the change COMPLIES with HR-BRIDGES-001, whose lintable `@app → @app` core is untouched

#### Scenario: Peer-to-peer consumer-specific read port stays in consumer territory

- **WHEN** a non-platform BC needs a read from another BC and projects the supplier's model into a consumer-shaped DTO (an Anti-Corruption Layer, e.g. `IamClientWithApplications` flattening `applications` to `applicationCodes`)
- **THEN** the port MUST remain in the consumer's territory (`@bridges/<consumer-bc>/<feature>/ports/`) per the canonical read-port variant — the platform-capability supplier-territory variant does NOT apply and MUST NOT be used to relocate it

### Requirement: Adapter implementado por el supplier

La implementación del port MUST vivir en `backend/src/@bridges/<supplier-bc>/<module>/adapters/<supplier-bc>-<thing>.adapter.ts`. El adapter MUST:

- Declararse `@Injectable()` y nombrarse con prefijo del **supplier** (`<Supplier><Thing>Adapter`, ej. `OAuthClientReaderAdapter`). El nombre describe lo que el adapter ES (la oferta del supplier), no a qué consumer sirve. Esto permite que un mismo adapter sirva a múltiples consumer ports si la shape coincide.
- Implementar la interface del port (`implements I<Consumer><Thing>`).
- Inyectar los services internos del supplier necesarios y traducir su modelo al DTO del port.
- NO exportar nada del modelo interno del supplier al consumer.

#### Scenario: Adapter vive en supplier-side

- **WHEN** o-auth implementa el port `IIamClientReader` que declara iam
- **THEN** existe `backend/src/@bridges/o-auth/client/adapters/o-auth-client-reader.adapter.ts` con `class OAuthClientReaderAdapter implements IIamClientReader { ... }`, inyectando `OAuthFindClientByIdService` internamente

#### Scenario: Adapter traduce al DTO del consumer

- **WHEN** el adapter `OAuthClientReaderAdapter.findByIdWithApplications(id)` ejecuta
- **THEN** invoca `OAuthFindClientByIdService.main(id, { include: [{ association: 'applications' }] })`, mapea el resultado a `{ id: client.id, applicationCodes: (client.applications ?? []).map(a => a.code) }` y devuelve esa shape — no devuelve el `OAuthClient` ni el array `applications` original

### Requirement: BridgesModule como composition root global

El proyecto MUST tener un único módulo `BridgesModule` en `backend/src/@bridges/bridges.module.ts` decorado con `@Global()`. Su responsabilidad MUST ser:

- Importar los `<Supplier>Module`s cuyos adapters viven en su árbol.
- Registrar los adapters como providers (clase concreta).
- Registrar los bridge entries (provider con `provide: TOKEN, useExisting: AdapterClass`).
- Exportar SOLO los tokens (Symbols), nunca los adapters ni los services concretos del supplier.

`BridgesModule` MUST registrarse en `app.module.ts` como uno más de los imports del root module.

#### Scenario: BridgesModule expone solo tokens

- **WHEN** se inspecciona `bridges.module.ts`
- **THEN** el array `exports` contiene únicamente Symbols (ej. `IAM_CLIENT_READER`), nunca clases de adapter ni services concretos del supplier

#### Scenario: BridgesModule importa supplier modules

- **WHEN** un adapter registrado en BridgesModule necesita un service interno de su supplier (ej. `OAuthClientReaderAdapter` necesita `OAuthFindClientByIdService`)
- **THEN** `BridgesModule.imports` incluye `OAuthModule` (o el supplier module correspondiente)

#### Scenario: BridgesModule registrado en app.module

- **WHEN** se inspecciona `app.module.ts`
- **THEN** `BridgesModule` aparece en el array `imports` del módulo raíz

### Requirement: Bridge entry por dependencia

Cada bridge entry MUST vivir en archivo propio `backend/src/@bridges/<consumer-bc>-<thing>.bridge.ts` exportando un `Provider` que vincula el token con el adapter vía `useExisting`. Esto MUST tener efecto de mantener una sola instancia del adapter en el contenedor DI (NestJS singleton scope).

#### Scenario: Bridge entry usa useExisting

- **WHEN** se inspecciona el bridge entry `iam-client-reader.bridge.ts`
- **THEN** exporta `{ provide: IAM_CLIENT_READER, useExisting: OAuthClientReaderAdapter } as Provider`, no `useClass` (que crearía instancia separada)

### Requirement: Consumer inyecta vía @Inject(TOKEN)

El handler/service consumer MUST inyectar el port por token, no por clase concreta:

```ts
constructor(
  @Inject(IAM_CLIENT_READER)
  private readonly clientReader: IIamClientReader,
) {}
```

El consumer MUST NO importar ninguna clase concreta del supplier (services, models, DTOs internos). Solo importa la interface, el DTO del port, y el Symbol del token.

#### Scenario: Handler inyecta port por token

- **WHEN** se inspecciona `IamCreateAccountHandler` después del refactor
- **THEN** su constructor incluye `@Inject(IAM_CLIENT_READER) private readonly clientReader: IIamClientReader` y NO incluye `private readonly findClientByIdService: OAuthFindClientByIdService`

#### Scenario: Imports del handler sin supplier internals

- **WHEN** se inspeccionan los imports de `IamCreateAccountHandler`
- **THEN** importa `IIamClientReader` y `IAM_CLIENT_READER` desde `@bridges/iam/client/ports/`, y NO importa `OAuthFindClientByIdService` ni ningún otro símbolo desde `@app/o-auth/` o `@api/o-auth/`

### Requirement: Consumer module sin import del supplier module

El módulo NestJS del consumer (ej. `IamModule`) MUST NO incluir el módulo del supplier (ej. `OAuthModule`) en su array `imports` cuando la única razón sería consumir un port. La resolución del token MUST ocurrir vía `BridgesModule` que es `@Global()`.

#### Scenario: IamModule no importa OAuthModule

- **WHEN** se inspecciona `IamModule.imports` después del refactor
- **THEN** contiene `[SharedModule, SequelizeModule.forFeature([...IamModels])]` y NO contiene `OAuthModule`

#### Scenario: Resolución vía BridgesModule global

- **WHEN** un handler de iam inyecta `IAM_CLIENT_READER` y la app se inicializa
- **THEN** NestJS resuelve el token desde `BridgesModule` (que es global) sin error, aunque `IamModule.imports` no incluya ni `BridgesModule` ni `OAuthModule`

### Requirement: Supplier module sin exports innecesarios

El módulo NestJS del supplier (ej. `OAuthModule`) MUST NO exportar masivamente sus services (`exports: [...OAuthServices]`). Solo los adapters cuya consumption sea cross-BC se hacen accesibles, y SOLO a través de `BridgesModule`, no de exports directos.

#### Scenario: OAuthModule sin exports masivos

- **WHEN** se inspecciona `OAuthModule.exports` después del refactor
- **THEN** NO contiene `[...OAuthServices]`. Cualquier export presente está justificado individualmente (por ejemplo, servicios usados internamente por otros módulos del mismo BC).

### Requirement: SharedModule @Global() por coherencia

`backend/src/@aurora/shared.module.ts` MUST declararse `@Global()`. Esto resuelve la incoherencia actual donde `CacheModule.register({ isGlobal: true })` y `ConfigModule.forRoot({ isGlobal: true })` viven dentro de SharedModule operando globalmente, pero los providers que el propio SharedModule añade (i18n, auditing) NO lo son. Los `imports: [SharedModule]` redundantes en los BC modules existentes MUST permanecer intactos (NestJS los acepta sin error; deprecarlos en codegen es trabajo de un cambio futuro en aurora-catalyst-cli).

#### Scenario: SharedModule con decorador @Global

- **WHEN** se inspecciona `backend/src/@aurora/shared.module.ts`
- **THEN** la clase `SharedModule` tiene el decorador `@Global()` aplicado además de `@Module(...)`

#### Scenario: Imports redundantes preservados

- **WHEN** se inspeccionan los BC modules después del cambio
- **THEN** `IamModule.imports`, `OAuthModule.imports`, etc. siguen incluyendo `SharedModule` explícitamente — la redundancia con `@Global()` se acepta porque deprecarla pertenece al codegen del CLI

### Requirement: Testing del port con mock literal

Los tests unitarios de los consumers MUST mockear el port directamente como objeto literal en el provider `useValue`, sin necesidad de conocer la signatura interna de los services del supplier. Esto MUST ser más simple que mockear el service del supplier (que requeriría replicar su signatura `main(...)`, incluir `handlerMeta`, etc.).

#### Scenario: Mock del port en TestingModule

- **WHEN** un test unitario de `IamCreateAccountHandler` quiere simular la lectura del client
- **THEN** registra el provider `{ provide: IAM_CLIENT_READER, useValue: { findByIdWithApplications: jest.fn().mockResolvedValue({ id: '...', applicationCodes: ['APP_A'] }) } }`, sin importar `OAuthFindClientByIdService` ni replicar su signatura

### Requirement: Antipatterns documentados en skill

El proyecto MUST tener un skill `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` que documenta el patrón y lista explícitamente los antipatterns que NO se permiten en código cross-BC nuevo:

- Importar `OtherModule` directamente desde `<Consumer>Module.imports`.
- Exportar todo el catálogo de services (`exports: [...XServices]`) desde un módulo.
- Inyectar una clase concreta del supplier en un handler del consumer.
- Aplicar `@Global()` a módulos que no son composition roots.

El skill MUST aparecer en `.claude/skills/REGISTRY.md` y MUST listarse en el índice de skills del proyecto en `CLAUDE.md`.

#### Scenario: Skill creado y registrado

- **WHEN** se inspecciona `.claude/skills/`
- **THEN** existe el directorio `catalyst-cross-bounded-context-ports/` con `SKILL.md` documentando el patrón, sus 4 archivos, ejemplos basados en iam→o-auth, antipatterns explícitos, y guía de testing

#### Scenario: Skill descubrible desde REGISTRY

- **WHEN** un dev o agente AI lee `.claude/skills/REGISTRY.md`
- **THEN** encuentra entrada `catalyst-cross-bounded-context-ports` con trigger ("cuando una operación cross-BC necesita lectura/escritura desde un BC a otro"), descripción breve y enlace al SKILL.md

### Requirement: A data hand-off with no answer uses a declaration and a collector, not a port

When a bounded context only hands data to another bounded context and expects no answer, the
dependency SHALL be broken with a declaration and a collector, not with a port. Registering its IAM
bounded context and permissions is one case. Contributing report cubes is another. The contributing
bounded context provides a framework-owned declaration value in its own module. The receiving bounded
context discovers every declaration at boot. Neither bounded context imports the other.

When a bounded context needs an answer at runtime, the dependency SHALL stay a port in `@bridges/` with
an adapter in the supplier (HR-BRIDGES-002). One example is `o-auth` reading the impersonation
deny-list from the `tools` key-value store. That dependency is real, and the package that carries the
consumer SHALL also carry the supplier.

The skill `catalyst-cross-bounded-context-ports` SHALL document this boundary in its own section, with
both examples. The doc comment of the core-back declaration class SHALL state the same boundary.

#### Scenario: A hand-off with no answer is not modelled as a port

- **WHEN** a bounded context needs only to register data in another bounded context and reads nothing back
- **THEN** it provides a declaration value in its own module
- **AND** no port, token, adapter or bridge provider is created for that hand-off

#### Scenario: A runtime read stays a port

- **WHEN** a bounded context reads a value from another bounded context while serving a request
- **THEN** it injects a port token whose adapter lives in the supplier's `@bridges/<supplier-bc>/`
- **AND** the package that distributes the consumer also distributes the supplier

#### Scenario: The skill documents the boundary

- **WHEN** `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` is read
- **THEN** it contains a section that states when to use a declaration and a collector and when to use a port, with the IAM registration and the `o-auth` deny-list read as examples
- **AND** it no longer cites `IAM_BOUNDED_CONTEXT_SEEDER` or `IAM_PERMISSION_SEEDER` as live examples
