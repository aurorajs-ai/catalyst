## Why

El pipeline declarativo de `@aurorajs.dev/core-back` (`FieldSchema` + decoradores `@Sanitize` / `@Format` / `@ApplySchema`) está diseñado para sustituir al dúo legacy Value Objects + Mapper como **punto único de validación y transformación** de datos por aggregate. Hoy cumple el contrato a nivel top-level, pero NO atraviesa las entidades cargadas vía `QueryStatement.include` ni los sub-payloads anidados en creates/updates.

Consecuencia P0 de seguridad: si un handler carga una relación con `include: [{ association: 'user' }]`, `formatRecord` itera sólo los fields del schema root. Claves como `result.user.password` nunca pasan por `PasswordTypeHandler.format()` — el hash bcrypt sale al cliente. El mapper legacy ya resolvía esto instanciando `IamUserMapper.mapModelToAggregate(account.user, cQMetadata)` recursivamente; el pipeline nuevo pierde ese comportamiento.

El agujero es simétrico en write: un payload `{ ..., user: { password: 'raw' } }` llega a `sanitizeRecord`, el loop top-level no tiene entry para `user`, y la contraseña se persiste sin hashear. El patrón es raro pero real en la base de código.

Más allá de password, TODO lo que hace cada type handler (timezone en timestamps, trim en varchars, enum validation, UUID v4 check, etc.) debe aplicarse idénticamente en los niveles anidados. De lo contrario, el pipeline sustituye al mapper sólo parcialmente y el modelo de "punto único de validación" queda roto.

## What Changes

- Extender `FieldSchema` con una variante de entry `type: 'relation'` que declara cardinalidad (`'one'` | `'many'`) y un thunk `target: () => FieldSchema[]` al schema de la entidad relacionada. Los type handlers actuales quedan intactos; esta entry NO tiene handler — dispara recursión.
- Modificar `formatRecord` para recorrer las entries del schema: cuando encuentra `type: 'relation'`, si la key existe en `result`, recurre aplicando el schema target (una vez para `cardinality: 'one'`, una por elemento para `'many'`). Propaga `timezone` en todos los niveles.
- Modificar `sanitizeRecord` (y su fase de `validate`) idénticamente: recurre en entries de tipo relation cuando la key existe en el payload. Los errores de validación en niveles anidados SHALL llevar path completo con notación de puntos (`user.password: must be at least 8 characters`).
- Acumulador de errores único a través de la recursión: todos los mensajes del árbol se juntan en una sola `BadRequestException` al terminar, para que el cliente reciba TODOS los errores de una petición en una sola respuesta (no uno a uno).
- Sin cambios en la superficie de decoradores: `@Sanitize`, `@Format`, `@ApplySchema` mantienen firmas y documentación; sólo cambia lo que `sanitizeRecord` y `formatRecord` hacen internamente.
- Backward compat: un `FieldSchema` sin entries de tipo `relation` se comporta **byte a byte idéntico** al pipeline actual. La única diferencia observable es la aparición de entries nuevas en schemas generados por catalyst-cli tras su propio cambio.
- Fuera de scope: columnas extra del pivot en relaciones many-to-many. La recursión aplica sobre el aggregate target (e.g. cada `IamRole` en `account.roles`), no sobre las propiedades del pivot (`IamRoleAccount.assignedAt` etc.). Documentado.
- Fuera de scope: `WeakSet` defensivo contra ciclos. Por construcción `JSON.parse(JSON.stringify(record))` al entrar a `formatRecord` rompe cualquier ciclo de referencia, y los payloads HTTP entran a `sanitizeRecord` ya aplanados.
- Documentar el contrato nuevo en `TYPE-HANDLERS.md` (sección "Nested schemas via relation entries").
- Publicar como **minor bump** de `@aurorajs.dev/core-back` (backward compatible).

## Capabilities

### New Capabilities

- `schema-pipeline`: Contrato declarativo del pipeline validate / sanitize / format para aggregates de dominio. Define el shape de `FieldSchema` (incluyendo la variante `type: 'relation'`), la semántica de los decoradores `@Sanitize` / `@Format` / `@ApplySchema`, la recursión simétrica en input y output, el formato path-aware de errores de validación anidada, la acumulación de errores en una sola excepción, la propagación de `timezone` a todos los niveles, y el comportamiento de backward compat para schemas sin relaciones.

## Impact

- **Código afectado**:
  - `src/modules/type-handlers/shared/type-handler.types.ts` — extender `FieldSchema` con el variant `relation`. Tipos discriminados con `type` como discriminant.
  - `src/modules/type-handlers/functions/format-record.functions.ts` — branch para `field.type === 'relation'`, recursión cardinality-aware.
  - `src/modules/type-handlers/functions/sanitize-record.function.ts` — branch idéntico; acumulación de errores con prefijo de path; refactor del acumulador para aceptar un `pathPrefix` opcional.
  - `src/modules/type-handlers/decorators/{format,sanitize,apply-schema}.decorator.ts` — sin cambios de firma; sólo delegan al pipeline nuevo.
  - `src/modules/type-handlers/TYPE-HANDLERS.md` — documentación de la sección "Nested schemas via relation entries".
- **Semver**: minor bump. Ningún consumer existente rompe porque no hay entries `relation` en schemas autorizados por el tipo antiguo.
- **Consumers upstream**: `@aurorajs.dev/core-back` es consumido por aurora-catalyst (vía schemas generados por catalyst-cli). El change de catalyst-cli (`emit-relation-field-schema-entries`) depende explícitamente de esta versión.
- **Riesgos**:
  - Schemas con FK escalares de tipo `id` que también aparecen como object cargado bajo otra key (`clientId` + `client`) — el generador de catalyst debe emitir AMBAS entries; responsabilidad del change en catalyst-cli. Core-back sólo reacciona a entries declaradas.
  - Errores anidados con path roto si el usuario compone `FieldSchema` a mano y olvida el target — cae como "entry sin handler", se ignora silenciosamente. Mitigación: sección de TYPE-HANDLERS.md documenta la forma canónica.
  - Consumidores que ya tienen su propio mecanismo de mapping paralelo al schema (p. ej. proyectos en transición) no se ven afectados: el pipeline sigue siendo opt-in vía decorador.
- **Rollback**: minor bump — revertir a la versión anterior es seguro. Schemas que hayan empezado a incluir `type: 'relation'` pasarían a ser "entries sin handler" → ignoradas. Pérdida del fix pero no error.
