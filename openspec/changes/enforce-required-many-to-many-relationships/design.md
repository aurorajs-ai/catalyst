# Design: enforce-required-many-to-many-relationships

## Context

`nullable: false` sobre una relación many-to-many es una regla de negocio ("no puede quedar vacía"). Hoy solo el formulario la aplica; el backend no valida el mínimo y el SDL generado marca mal la navegación como non-null. Grounding verificado con file:line contra el worktree:

- **SDL template** (`src/templates/codegen/backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta`): la rama MANY_TO_MANY emite el campo de navegación como `[<Target>]<%= !prop.nullable ? '!' : '' %>`; la rama ONE_TO_MANY tiene forma idéntica. El input de escritura emite `<singular>Ids: [ID!]<%= !prop.nullable ? '!' : '' %>`. En la rama m2m del TYPE existe además un campo de lectura denormalizado `<singular>Ids: [GraphQLString!]<%= !prop.nullable ? '!' : '' %>` GATEADO por `prop.relationship.isDenormalized`.
- **FieldSchema mapper** (`src/generator/domain/property-mappers.ts`): la unión `FieldSchemaEntry` distingue `kind: 'relation' | 'scalar'`; la variante scalar tipa `rules?: { minLength: number }`. `buildFieldSchemaEntries` emite shape-2 (`type: 'relationship'`) como UNA entry `relation` y hace `continue` (no emite scalar). Precedente de `rules.minLength`: para `STRING_TYPES_REQUIRING_MIN_LENGTH` con `nullable === false` fija `entry.rules = { minLength: 1 }`.
- **FieldSchema template** (`…field-schema.ts.eta`): la salida usa `type: '<entry.type>'` para scalars y `type: 'relation'` para relaciones; el render de `rules` (líneas 35-37) hoy emite solo `rules: { minLength: <n> }`.
- **i18n seeding** (`src/generator/engine/code-writer/code-writer.ts::generateFrontTranslations`): patrón idempotente if-undefined para `No<Plural>Found`; los valores editados a mano sobreviven a la regeneración.
- **core-back runtime** (`aurora-core-back`): `ArrayTypeHandler.validate` solo comprueba `isArray`. `TypeHandlerOptions.rules?: Record<string, unknown>` YA se propaga a los handlers desde `sanitizeRecord`. El `errorSink` es `string[]`; cada handler lanza `Error`, se captura y se hace `errorSink.push(error.message)`; en la raíz `throw new BadRequestException(errorSink)`. No existe `array.type-handler.spec.ts` (sí `sanitize-record.function.spec.ts`).

## Goals / Non-Goals

**Goals:**

- Que el SDL generado no rompa create/update de relaciones m2m/o2m: la navegación (lista de objetos) se emite SIEMPRE como lista nullable.
- Que `nullable: false` en una relación m2m se traduzca en una regla `minLength: 1` declarativa en el `FieldSchema`, validada en runtime, con mensaje i18n.
- Sembrar la clave i18n del mensaje de error, idempotente (no pisa ediciones manuales).

**Non-Goals:**

- Semántica "required" para one-to-many a nivel de escritura (el widget grid-elements-manager está deshabilitado en codegen — invariante presente).
- Hardening más allá de `minLength` (`maxItems`, unicidad, etc.).
- Migrar/limpiar los guards manuales interinos de equipment en aurora-catalyst y regenerarlo — follow-up post-archive (archive-memo).
- Tocar el spec frontend (los validators m2m ya están especificados).

## Decisions

### D1. El fix del SDL solo desacopla el marcador de LISTA de la navegación

En las ramas MANY_TO_MANY y ONE_TO_MANY del TYPE, el campo de navegación pasa de `[<Target>]<%= !prop.nullable ? '!' : '' %>` a `[<Target>]` fijo. Razón: la navegación se hidrata solo cuando el constraint incluye la relación; create/update re-leen con constraint vacío → `null` → `Cannot return null for non-nullable field`. El marcador de ELEMENTO (gobernado por "Array SDL fields emit non-null elements") no se toca; el input de escritura `<singular>Ids: [ID!]<%= ... %>` no se toca (su `!` de lista refleja correctamente si la relación es obligatoria en el PAYLOAD de entrada). Alternativa descartada: dejar el SDL como está y "no re-leer con constraint vacío" en los handlers — eso mueve el arreglo a cada handler generado y a los hand-written, frágil y no declarativo.

### D2. La entry hermana `<singular>Ids` NO reemplaza a la entry `relation`

Para shape-2 m2m con `nullable === false`, `buildFieldSchemaEntries` emite la entry `relation` (como hoy) Y ADEMÁS una entry scalar `{ name: '<singular>Ids', type: 'array', nullable: false, rules: { minLength: 1, translationKey } }`. Son campos distintos del payload: `roles` (la navegación de lectura) y `roleIds` (la clave de escritura que valida el runtime). La unión `FieldSchemaEntry` amplía `rules` a `{ minLength: number; translationKey?: string }`. El template `field-schema.ts.eta` amplía el render de `rules` para emitir `translationKey` cuando esté presente. Precedente directo: la rama de string `nullable:false` que ya fija `rules.minLength`.

### D3. (DECISIÓN DEL USUARIO, ya tomada) La translationKey viaja DENTRO de `rules`; el error de runtime es estructurado

**Opción elegida (b)**: la clave de traducción viaja dentro de la entry generada (`rules.translationKey`). `ArrayTypeHandler.validate` la lee de `options.rules` y, al violar `minLength` CON un `translationKey` presente, lanza un error ESTRUCTURADO que la transporta (`{ message, translation }`); si `translationKey` está ausente (violación de `minLength` sin traducción — revisado post-Judgment-Day round 1, F4b, user-approved), lanza un `Error` plano idéntico al de cualquier otro handler, en vez de una forma estructurada con `translation: ''` vacío. Se hace un ajuste MÍNIMO en `sanitize-record.function.ts` (bloque catch + throw final) para PRESERVAR esos errores estructurados junto a los errores de string plano que producen los otros handlers: el `errorSink` pasa de `string[]` a `(string | { message: string; translation: string })[]`, y el `BadRequestException` de la raíz los transporta mezclados (retrocompatibilidad para strings intacta — los consumidores que solo leían strings siguen viendo strings de los demás handlers).

**Rationale**: `options.rules` YA se propaga a los handlers (verificado en `sanitize-record.function.ts`), así que la clave llega sin cambiar la firma. El ArrayTypeHandler es el ÚNICO punto que necesita conocer la clave; mantenerla en el schema (dato) y no en código evita hardcodear mensajes por-campo en el handler.

**Alternativa descartada (a)**: reestructurar todo el contrato del `errorSink` a errores estructurados en TODOS los handlers. Blast radius mucho mayor — los 16 type handlers tendrían que emitir la forma estructurada y todos los consumidores del `BadRequestException` adaptarse. La opción (b) es un ajuste localizado que preserva el formato existente para el 15/16 de los handlers.

### D4. El seeding i18n reutiliza el patrón NoXxxFound

`generateFrontTranslations` gana una rama que siembra `translationObject.error['<moduleCamel><FieldPascal>Required']` (objeto `error` de nivel superior, hermano de las claves de módulo) con defaults por idioma: en `The <entity> must have at least one <singular> assigned.`, es `El/La <entity> debe tener al menos un <singular> asignado.`. Mismo `if-undefined` idempotente que `NoXxxFound` (líneas 1017-1026): los valores editados a mano sobreviven. La clave sembrada DEBE coincidir con la `translationKey` del D2 (`<bc-kebab>.error.<moduleCamel><FieldPascal>Required`). No se abre un requisito de spec para el seeding: es implementación análoga a un precedente ya especificado, y el task acota los deltas a backend-module-generator + field-schema-generator (frontend no se toca).

**Revisión post-Judgment-Day round 1 (F3, decisión de usuario aprobada)**: el segmento `<Entity>` original (derivado de `aggregateName`, p. ej. `IamUser`) se reemplaza por `<moduleCamel>` (derivado de `moduleName` en camelCase, p. ej. `user`) — coincide con el precedente hand-written de producción y evita duplicar el bounded context, que ya está presente en `<bc-kebab>`. Ejemplo actualizado: `iam.error.userRolesRequired` (antes `iam.error.IamUserRolesRequired`); `production-planning.error.equipmentProcessesRequired` para un BC hyphenated. Ver spec delta `field-schema-generator` para el texto normativo actualizado.

### D5. Estrategia de tests (TDD)

Runner CLI: `pnpm exec mocha "test/**/*.test.ts"` (acotable por fichero). Runner core-back: `jest` (nuevo `array.type-handler.spec.ts`).

- **SDL fix**: clonar el precedente `test/codegen/backend/array-element-non-null-graphql.test.ts` — render del SDL desde un schema con relación m2m/o2m `nullable:false` y aserción de que la navegación es `[Target]` (sin `!`) y de que el input de escritura sigue siendo `[ID!]!`.
- **Entry hermana**: nuevo test de render del `field-schema.ts` — m2m `nullable:false` → emite la entry `relation` + la entry `array` con `rules.minLength` y `rules.translationKey`; m2m `nullable:true` → solo la entry `relation`.
- **Runtime core-back**: nuevo `array.type-handler.spec.ts` — array vacío con `rules.minLength:1` lanza error estructurado con la `translation`; array con elementos pasa; `nullable:true` + `null` pasa. Extender `sanitize-record.function.spec.ts` para el caso mixto (error estructurado del array + string plano de otro handler en el mismo `BadRequestException`).

## Risks / Trade-offs

- [Los changes activos `add-i18n-embedded-codegen` y `add-i18n-table-codegen` editan los MISMOS dos templates] → Editan ramas DISTINTAS de los condicionales (ramas i18n, antes de las ramas de relación). Sin conflicto lógico; coordinar el rebase y verificar el output combinado tras mergear.
- [Cambiar `errorSink` de `string[]` a tipo unión puede romper consumidores del `BadRequestException`] → El cambio es aditivo: los otros 15 handlers siguen empujando strings; solo el ArrayTypeHandler empuja la forma estructurada. Los consumidores que iteran el array y esperan strings siguen viendo strings de los demás handlers. Mitigación: test explícito del caso mixto.
- [El fix del SDL relaja un marcador non-null] → Ampliar el conjunto de respuestas válidas (`[Target]!` → `[Target]`) nunca rompe un cliente que ya toleraba la lista; solo evita el crash. Sin BREAKING.
- [aurora-core-back sin openspec: la edición compañera puede quedar desincronizada del CLI] → Los consumidores usan `link:`, así que el CLI y core-back se resuelven al mismo checkout local; la tarea explícita en tasks.md ancla la edición y sus specs jest. La entry `translationKey` es inerte hasta que core-back la lee (fail-safe: sin el runtime nuevo, el array vacío simplemente no se valida — el estado actual).

## Migration Plan

1. Fix del SDL en el `.graphql.eta` (D1) + test clonado del precedente.
2. Ampliar la unión `FieldSchemaEntry` y `buildFieldSchemaEntries` (D2) + test de render del field-schema.
3. Ampliar el render de `rules` en `field-schema.ts.eta` (D2).
4. Seeding i18n en `generateFrontTranslations` (D4).
5. core-back: `ArrayTypeHandler.validate` + `sanitize-record.function.ts` (D3) + specs jest.
6. Build CLI (`pnpm build`) y build/restart core-back; smoke de un módulo m2m `nullable:false` (regeneración en el consumidor diferida como follow-up).

**Rollback**: el fix del SDL y la entry hermana son puramente generativos — revertir los templates/mapper y regenerar. La entry `translationKey` es inerte sin el runtime core-back nuevo; revertir core-back deja el array sin validar (estado actual), sin corrupción.

## Open Questions

- Ninguna bloqueante. El emplazamiento exacto del tipo estructurado del error (interface exportada en core-back vs inline) se decide al implementar D3; preferencia por una interface pequeña reutilizable en `type-handler.types.ts`.
