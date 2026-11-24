## Context

Aurora Catalyst es un meta-framework para construir sistemas DDD-ligeros con bounded contexts (BCs) explícitos. Cada BC vive en `backend/src/@app/<bc>/` (dominio) y `backend/src/@api/<bc>/` (API REST + GraphQL), y se registra en `app.module.ts` como `<Bc>Module`. Hasta este change, catalyst no tenía una convención formal para dependencias cross-BC: el caso del cambio anterior (`add-iam-account-create-orchestration`) resolvió el primer cross-BC del proyecto importando un módulo entero (`IamModule.imports = [OAuthModule]`) y exponiendo todos sus servicios (`OAuthModule.exports = [...OAuthServices]`).

Ese parche funciona pero rompe el aislamiento entre BCs: `iam` queda acoplado a la implementación concreta de `o-auth`, refactorizar internals de o-auth puede romper iam, y no hay un lugar único donde auditar qué dependencias cross-BC tiene el proyecto. En un sistema que crecerá con más BCs (message, whatsapp, production-planning, support, etc.), el grafo de imports cross-BC convergerá rápidamente a "todos importan todo".

El Aurora legacy resolvía este problema con CQRS `QueryBus`/`CommandBus` globales: cualquier código podía dispatch una query y un bus enrutaba al handler registrado por el supplier. Catalyst eliminó CQRS deliberadamente, priorizando DI directa con type safety estática. La consecuencia: necesita un mecanismo equivalente para desacoplar BCs sin perder type safety, y la respuesta natural en NestJS es **Hexagonal Architecture con Ports & Adapters**.

Este change establece esa convención. El primer caso que la consume (iam→o-auth) se refactoriza como ejemplo canónico, y la convención queda documentada en skill nuevo para que futuros cross-BC (iam↔message, etc.) la sigan sin negociación caso a caso.

## Goals / Non-Goals

**Goals:**

- Establecer una convención clara, reusable, y verificable para dependencias cross-BC en catalyst backend, con tres archivos por dependencia (port + adapter + bridge entry).
- Crear el composition root global (`BridgesModule` con `@Global()`) como único lugar del proyecto donde se ven todas las dependencias cross-BC declaradas — auditable de un vistazo.
- Promover `SharedModule` a `@Global()` por coherencia con `CacheModule` y `ConfigModule` que ya operan globalmente desde dentro de él.
- Refactorizar el caso iam→o-auth del cambio anterior como ejemplo canónico del patrón, dejando código de referencia para futuros cross-BC.
- Capturar la convención en un skill (`catalyst-cross-bc-ports`) consultable durante futuros cambios, y enlazarlo desde `CLAUDE.md` y `REGISTRY.md`.
- Mantener type safety completa: los handlers consumen interfaces tipadas, no envíos por bus dinámico, no `any`.
- Mantener compatibilidad con codegen: los archivos del patrón que el CLI no emite (port, adapter, bridge entry) están bajo `excludedFiles` cuando aplica.

**Non-Goals:**

- Reescribir el upstream `@aurorajs.dev/core-back` para que catalyst CLI emita el patrón por defecto. Eso es trabajo de un cambio posterior en `aurora-catalyst-cli`.
- Refactorizar TODOS los acoplamientos cross-BC existentes en catalyst. El único caso actual es iam→o-auth (introducido en el change anterior); este change lo refactoriza y deja el patrón establecido para los siguientes. Si surgen otros casos previos al merge de este change, se inventarian en `tasks.md` para tratar después.
- Introducir un message bus o event bus (CQRS, Saga). Catalyst eligió DI directa; el patrón ports/adapters mantiene esa filosofía con desacoplamiento equivalente.
- Migrar los providers existentes de `SharedModule` a un nuevo módulo. Su contenido (cache, config, http, i18n, audit) ES framework infra; se queda donde está.
- Imponer ports para TODO acceso interno a un BC. Los ports son SOLO para dependencias cross-BC. Dentro de un BC, los handlers/services se inyectan directamente como siempre.
- Refactorizar la signatura de `@CurrentAccount` o cualquier otro decorator upstream. Out of scope.

## Decisions

### Decisión 1: Tres archivos por dependencia cross-BC

**Elección**:

```
Por cada dependencia cross-BC <consumer-bc> → <supplier-bc>:

  1. @app/<consumer-bc>/shared/ports/<thing>.port.ts
     export interface I<Thing> {
       <readMethod>(<inputs>): Promise<<DTO>>;
     }
     export interface <DTO> { /* shape mínimo que el consumer necesita */ }

  2. @app/<consumer-bc>/shared/ports/<thing>.token.ts
     export const <THING>_READER = Symbol('<THING>_READER');

  3. @api/<supplier-bc>/<module>/infrastructure/adapters/<consumer-bc>-<thing>.adapter.ts
     @Injectable()
     export class <Consumer><Thing>Adapter implements I<Thing> {
       constructor(private readonly <supplier-service>: <SupplierService>) {}
       async <readMethod>(<inputs>): Promise<<DTO>> {
         const raw = await this.<supplier-service>.main(...);
         return /* map raw a DTO */;
       }
     }

  4. @bridges/<consumer-bc>-<thing>.bridge.ts
     export const <consumerBc><Thing>Bridge: Provider = {
       provide: <THING>_READER,
       useExisting: <Consumer><Thing>Adapter,
     };
```

Tres ubicaciones, una entrada por archivo, naming determinístico.

**Alternativas consideradas**:

- *Todo el contrato en `@app/<bc>/ports/`*. Pone interface y token juntos en un archivo. Más compacto pero impide a otros archivos importar solo el token sin arrastrar la interface (que a su vez puede importar DTOs y crear cadenas).
- *Adapter en `@app/<supplier-bc>/`* en lugar de `@api/`. La razón de elegir `@api/<supplier-bc>/<module>/infrastructure/adapters/` es coherencia con la convención existente de adapters de infraestructura (repositories, ya existen en `infrastructure/sequelize/`). El adapter ES infraestructura — adapta un servicio interno a un contrato externo.
- *Bridge entry como objeto inline en `bridges.module.ts`*. Funciona pero infla `bridges.module.ts` con cada nuevo cross-BC. Un archivo por entrada permite grep por nombre y aísla cambios.

**Rationale**: la separación de tres archivos refleja las tres responsabilidades arquitectónicas — consumer declara qué necesita (port + token), supplier implementa cómo lo ofrece (adapter), composition root wire one to the other (bridge entry). Cada archivo cambia por razones distintas; mezclarlos crea acoplamiento accidental.

### Decisión 2: Ubicación del adapter — supplier-side

**Elección**: el adapter vive en `@api/<supplier-bc>/<module>/infrastructure/adapters/<consumer-bc>-<thing>.adapter.ts`. Naming: prefijo del consumer (`iam-`) + nombre del port (`client-reader`) + `.adapter.ts`.

**Alternativas consideradas**:

- *Adapter en `@app/<consumer-bc>/shared/adapters/`*. iam contendría el adapter que llama a OAuthFindClientByIdService. iam tendría que importar el service concreto, manteniendo el acoplamiento que queremos eliminar.
- *Adapter en módulo bridge*. El bridge se haría heavyweight, lleno de lógica de mapeo en lugar de solo wiring.

**Rationale**: el supplier ES responsable de saber cómo cumplir el contrato que un consumer le pide (DDD Customer/Supplier). Aurora viejo separaba los `*.response.ts` por BC con esta misma intuición — el BC emisor define cómo presentar sus datos a otros. Aquí lo formalizamos como adapter contra una interface concreta. El supplier sigue ignorando QUIÉN consume (puede haber varios consumers, cada uno con su propio adapter), solo sabe cuál es el contrato a cumplir.

### Decisión 3: `BridgesModule` con `@Global()`

**Elección**: `backend/src/@bridges/bridges.module.ts` con decorador `@Global()`. Imports: los `<Supplier>Module` necesarios para que los adapters puedan inyectar sus servicios internos. Providers: lista de adapters + lista de bridge entries (los providers con `provide: TOKEN, useExisting: Adapter`). Exports: solo los tokens (Symbols), NO los adapters.

```ts
@Global()
@Module({
  imports: [OAuthModule /*, otros supplier modules */],
  providers: [
    IamClientReaderAdapter,
    iamClientReaderBridge,
    // ... futuros adapters + bridges
  ],
  exports: [
    CLIENT_READER,
    // ... futuros tokens
  ],
})
export class BridgesModule {}
```

**Alternativas consideradas**:

- *`BridgesModule` no global, importado explícitamente por cada BC consumer*. Más explícito ("iam.imports = [BridgesModule]"), pero infla los module files de cada BC sin información útil — el dev que lee iam.module ya sabe que iam consume bridges (lo dice cualquier handler con `@Inject`). Hacerlo global es exacto al rol: composition root visible globalmente.
- *Un módulo bridge por dependencia (`IamClientReaderBridgeModule`, etc.)*. Granularidad excesiva. Si hay 20 dependencias cross-BC tendrías 20 módulos, cada uno con `@Global()`, todos importando supplier modules. Concentrarlos en un único `BridgesModule` da una sola fuente de truth.
- *Bridge entry sin `useExisting`, directamente `useClass`*. Diferencia técnica: `useClass` crea una instancia separada para cada inyección; `useExisting` reusa la instancia ya registrada como `Adapter`. Usar `useExisting` mantiene una sola instancia del adapter en el contenedor DI, lo que respeta `@Injectable()` singleton scope.

**Rationale**: `@Global()` está justificado precisamente cuando un módulo ES un composition root global por diseño. `BridgesModule` lo es: su rol es ofrecer tokens cross-BC a toda la app. Cualquier otro uso de `@Global()` (digamos, en un módulo de utilidades random) sería anti-pattern, pero aquí el decorador encaja semánticamente.

### Decisión 4: `SharedModule` también `@Global()`

**Elección**: añadir `@Global()` al decorator de `backend/src/@aurora/shared.module.ts`. NO modificar los `imports: [SharedModule]` existentes en BC modules (NestJS permite imports redundantes sin error; quitarlos sería trabajo del codegen del CLI, no de este change).

**Alternativas consideradas**:

- *Dejar SharedModule sin @Global()*. Mantiene los imports explícitos pero crea incoherencia: `CacheModule.register({ isGlobal: true })` y `ConfigModule.forRoot({ isGlobal: true })` están dentro de SharedModule operando globalmente, mientras que los providers que SharedModule añade (i18n, audit) no lo son. Inconsistencia sin justificación.
- *Hacer @Global solo selectivamente (algunos providers de SharedModule)*. Imposible en NestJS — `@Global()` se aplica a nivel de módulo, no de provider individual.
- *Mover SharedModule fuera de @aurora a `src/shared.module.ts`*. Discutido y descartado: el contenido actual de SharedModule ES framework infra (cache, config, i18n, audit, http); su sitio es @aurora. El churn que justificaría moverlo sería si añadiéramos cross-BC wiring ahí — que precisamente NO hacemos (eso vive en BridgesModule).

**Rationale**: corrige una incoherencia preexistente, gratis (zero impacto runtime, los imports redundantes son no-op). El argumento "@Global pierde rastro" no aplica aquí porque SharedModule es genuinamente foundational — no hay escenario donde un BC no lo necesite.

### Decisión 5: DTO mínimo en el port, no el modelo completo del supplier

**Elección**: el port define un DTO `ClientWithApplications` con solo los campos que iam usa (`id`, `applicationCodes: string[]` ya aplanado). NO devuelve el `OAuthClient` completo con todas las relaciones.

```ts
export interface ClientWithApplications {
  id: string;
  applicationCodes: string[];
}

export interface IClientReader {
  findByIdWithApplications(id: string): Promise<ClientWithApplications>;
}
```

**Alternativas consideradas**:

- *Devolver `OAuthClient`*. iam quedaría acoplado al modelo completo de o-auth — cambios en OAuthClient (nuevos campos, renames) afectarían iam sin razón. También expone a iam tentaciones de usar campos que no le incumben.
- *Devolver un `Pick<OAuthClient, 'id' | 'applications'>`*. TypeScript-friendly pero sigue arrastrando el tipo `IamApplication` upstream y acoplando.

**Rationale**: el port es el lugar donde el consumer **describe lo que necesita en su propio vocabulario**. El adapter es responsable de traducir desde el modelo del supplier al DTO del consumer. Esto es **Anti-Corruption Layer** en DDD: protege el consumer de cambios en el modelo del supplier. Si o-auth renombra `applications` a `apis`, solo el adapter se rompe; iam no toca nada.

### Decisión 6: Skill canónico `catalyst-cross-bc-ports`

**Elección**: crear `.claude/skills/catalyst-cross-bc-ports/SKILL.md` con secciones:
- Trigger (cuándo aplica el patrón).
- Convención de naming (3 archivos, prefijos, ubicaciones).
- Ejemplo end-to-end usando el caso iam→o-auth refactorizado.
- Antipatterns (importar otro Module directamente, exportar OtherServices completo, hacer @Global sin justificación).
- Cómo testear (mockear el port directamente con objeto literal).
- Cuándo NO usar el patrón (acceso dentro del mismo BC).

Añadirlo a `.claude/skills/REGISTRY.md` y a la lista de skills en root `CLAUDE.md`.

**Rationale**: el patrón solo es viable si futuros devs (humanos o IA) lo descubren al toparse con un cross-BC. Sin skill, el patrón se olvida y volvemos al parche en el siguiente caso. El skill ES la garantía de continuidad.

### Decisión 7: Refactorizar el caso iam→o-auth en este mismo change

**Elección**: este change no solo establece el patrón abstracto; refactoriza el caso del cambio anterior como ejemplo canónico. Razón: un patrón sin un ejemplo es teoría no validada.

**Alternativas consideradas**:

- *Establecer el patrón en un change, refactorizar el caso en otro*. Más limpio en separación de concerns pero deja el parche más tiempo en main, y el ejemplo "canónico" no existe hasta el segundo change, lo que hace el primero menos valioso.
- *No refactorizar — el patrón aplica solo a casos futuros*. Acepta el parche permanente, contradiciendo la conversación con el usuario que llamó "parche" a la situación actual.

**Rationale**: la refactorización es pequeña (~15 archivos tocados, todos contenidos en iam/o-auth), no riesgo arquitectónico nuevo (el patrón está claro), y deja main libre del parche.

## Risks / Trade-offs

- **Riesgo: el adapter en `@api/o-auth/.../infrastructure/adapters/` cruza límite `@app`↔`@api` al inyectar `OAuthFindClientByIdService` desde `@app/o-auth/client`** → Aceptado y deseado: el adapter ES código de adaptación de infraestructura, vive en `@api/` donde ya viven otros adapters de infra (resolvers, controllers, DTOs). El consumer (`@app/iam`) NO cruza ese límite; solo el adapter lo hace, que es su rol.
- **Riesgo: `BridgesModule` importará TODOS los supplier modules a medida que crezca el número de cross-BC. ¿Se vuelve un grafo enredado?** → Mitigación: el grafo es POR DEFINICIÓN lo que queremos hacer auditable. Si `BridgesModule.imports` crece, es la métrica directa de "cuántos cross-BC tiene este proyecto". Es información, no problema. Si pasa de ~10, se puede particionar en sub-bridges (IamBridgesModule, MessageBridgesModule) sin cambiar el patrón.
- **Riesgo: `@Global()` en `BridgesModule` y `SharedModule` hace dos módulos invisibles a `nest g resource`-style codegen** → Aceptado: nadie usa codegen para añadir un BC a `BridgesModule` automáticamente; el bridge se edita a mano siempre.
- **Riesgo: cualquier handler que inyecte un token `@Inject(CLIENT_READER)` sin import explícito de `BridgesModule` arrastra "magia"** → Mitigado por el skill: el skill documenta el flujo y la audit pasa por `bridges.module.ts` (un archivo). Si alguien se pierde rastreando "de dónde sale CLIENT_READER", la respuesta es siempre `@bridges/`.
- **Riesgo: tests unitarios de handlers que inyectan tokens DI necesitan provider para el token** → Mitigado: en los specs unitarios se inyecta un objeto literal vía `{ provide: CLIENT_READER, useValue: { findByIdWithApplications: jest.fn() } }`. Mucho más simple que mockear `OAuthFindClientByIdService` (que requiere conocer su signatura interna `main(id, constraint, handlerMeta)`).
- **Trade-off: tres archivos por dependencia cross-BC es más boilerplate que `imports: [OtherModule]`** → Aceptado conscientemente: el coste es ~60 líneas por dependencia, el beneficio es aislamiento real entre BCs. El skill amortiza el coste (replicar el patrón es mecánico).
- **Trade-off: `useExisting` en bridge entries asume que el adapter tiene scope `@Injectable()` default (singleton)** → Aceptado: NestJS default scope es singleton, lo que es lo correcto para adapters (no hay estado por request). Si algún adapter necesitara request scope, se ajusta caso por caso.
- **Trade-off: la promoción de `SharedModule` a `@Global()` deja los `imports: [SharedModule]` existentes en los BC modules como redundantes** → Aceptado: cero coste runtime (NestJS deduplica), pequeño ruido visual. Limpiarlos requiere ajustar el codegen del CLI, lo que vive en `aurora-catalyst-cli` (otro repo / otro change).

## Migration Plan

1. **Crear infraestructura del patrón sin tocar el caso existente** — el caso iam→o-auth sigue funcionando con el parche mientras los nuevos archivos se añaden.
   - Crear `@bridges/` carpeta vacía con `bridges.module.ts` inicial (sin providers todavía, exports vacíos).
   - Registrar `BridgesModule` en `app.module.ts`.
   - Añadir `@Global()` a `SharedModule`.
   - Validar que `pnpm back:test` sigue verde (24/24 tests del cambio anterior).
2. **Añadir el primer port + adapter + bridge entry** (iam→o-auth).
   - Crear `@app/iam/shared/ports/client-reader.port.ts` + `.token.ts`.
   - Crear `@api/o-auth/client/infrastructure/adapters/iam-client-reader.adapter.ts`.
   - Crear `@bridges/iam-client-reader.bridge.ts` y registrarlo en `BridgesModule`.
   - Verificar que el adapter puede inyectar `OAuthFindClientByIdService` (Bridges importa OAuthModule).
3. **Modificar los handlers para consumir el port**.
   - `IamCreateAccountHandler`: sustituir `OAuthFindClientByIdService` por `@Inject(CLIENT_READER) clientReader: IClientReader`.
   - Equivalente en `IamUpdateAccountByIdHandler`.
   - Actualizar las llamadas: `client.applications.map(...)` pasa a ser `clientReader.findByIdWithApplications(id)` que devuelve ya `applicationCodes`.
   - Validar que los tests fallan por mock obsoleto (es la señal esperada).
4. **Actualizar tests unitarios**.
   - Cambiar `findClientByIdService` mock por `clientReader: { findByIdWithApplications: jest.fn().mockResolvedValue({ id, applicationCodes }) }`.
   - Reorganizar el provider del TestingModule del handler.
   - Validar que `pnpm back:test` vuelve a 24/24 verde.
5. **Revertir el parche** (orden crítico — después de los tests verdes).
   - `OAuthModule.exports`: quitar `[...OAuthServices]`.
   - `IamModule.imports`: quitar `OAuthModule`.
   - Validar que `pnpm back:test` sigue verde.
6. **Documentar el patrón**.
   - Crear `.claude/skills/catalyst-cross-bc-ports/SKILL.md` con ejemplo del caso iam→o-auth ya refactorizado.
   - Actualizar `REGISTRY.md`.
   - Actualizar `blueprint/iam/CONTEXT.md`.
7. **Validar end-to-end**.
   - `openspec validate establish-cross-bc-ports-pattern --type change --strict`.
   - Smoke check mental: tests verde + el adapter compila + el bridge wirea correctamente.

**Rollback**: revertir el commit restaura el parche del cambio anterior. No hay migración de datos (este change es solo arquitectura interna; la API GraphQL no cambia).

## Open Questions

- **¿`@bridges/` o `@aurora/bridges/`?** El razonamiento del usuario fue claro: @aurora se pretende estable. Si bridges vibra (un entry por cross-BC), no debe vivir bajo @aurora. Confirmar antes de implementar.
- **¿Naming del token: `CLIENT_READER`, `IAM_CLIENT_READER`, `CROSS_BC_CLIENT_READER`?** Propuesta: el prefijo lo identifica el archivo (`client-reader.token.ts` está en `@app/iam/shared/ports/`, por tanto consumer es iam). El símbolo en sí: `CLIENT_READER` corto. Si dos BCs necesitan readers de tipos distintos del mismo recurso, se diferencia por nombre completo (`CLIENT_READER` vs `CLIENT_AUTHENTICATOR`).
- **¿`@Inject(CLIENT_READER) clientReader: IClientReader` o un `@ClientReaderInject()` decorator helper?** Lo primero es más explícito y NestJS-idiomático. Helper decorator es azúcar opcional, fuera de scope.
