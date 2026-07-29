# Proposal: enforce-required-many-to-many-relationships

## Why

`nullable: false` sobre una property `type: relationship` many-to-many en el YAML expresa una regla de negocio — "la relación no puede quedar vacía" — pero hoy solo la mitad del stack la respeta. El lado de formulario ya la aplica (`Validators.required` + `arrayMinLengthValidator(1)`, ver CLAUDE.md "M2M write contract"); el backend NO valida el mínimo, y peor, el SDL generado marca el campo de navegación como non-null (`[Target]!`), lo que hace petar la query create/update con `Cannot return null for non-nullable field` (la navegación solo se hidrata cuando el constraint incluye la relación; create/update re-leen con constraint vacío → `null`). Este change completa el lado backend y arregla el contrato SDL para que `nullable: false` sea una regla declarativa end-to-end.

## What Changes

- **Fix del SDL (template CLI)**: los campos de NAVEGACIÓN de relación (la lista de objetos `[Target]`) para many-to-many y one-to-many dejan de bindear el marcador de nulabilidad de lista al flag `nullable` de la property; se emiten SIEMPRE sin `!` (lista nullable). El input de escritura `<singular>Ids: [ID!]<%= !prop.nullable ? '!' : '' %>` NO cambia (es correcto: refleja si la relación es obligatoria en el payload de entrada). El campo de lectura denormalizado `<singular>Ids: [GraphQLString!]` (gate `isDenormalized`) tampoco cambia — es una columna almacenada, siempre hidratada.
- **Entry hermana en el FieldSchema (CLI)**: cuando una property es many-to-many `type: relationship` Y `nullable === false`, el `*.field-schema.ts` generado emite, ADEMÁS de la entry `relation` existente, una entry scalar para la clave de escritura: `{ name: '<singular>Ids', type: 'array', nullable: false, rules: { minLength: 1, translationKey: '<bc-kebab>.error.<entity><FieldPascal>Required' } }`.
- **Validación en runtime (aurora-core-back — change compañero)**: `ArrayTypeHandler.validate` (hoy solo comprueba `isArray`) pasa a exigir `rules.minLength` y, al violarse, lanza un error ESTRUCTURADO que transporta la `translationKey` recibida vía `options.rules`. `sanitize-record.function.ts` preserva esos errores estructurados `{ message, translation }` junto a los errores de string plano de los otros handlers en el `BadRequestException` (retrocompatibilidad para strings intacta). aurora-core-back NO tiene openspec: se documenta como edición compañera coordinada (los repos consumidores usan `link:`, así que solo requiere build + restart).
- **Seeding i18n (CLI)**: `generateFrontTranslations` siembra `translationObject.error['<entity><FieldPascal>Required']` (objeto `error` de nivel superior, hermano de las claves de módulo) con defaults por idioma (en / es), con el mismo patrón idempotente "if-undefined" que `NoXxxFound` (los valores editados a mano sobreviven a la regeneración).

No hay cambios **BREAKING**: los aggregates sin many-to-many `nullable: false` no cambian su output. El fix del SDL solo relaja un marcador non-null erróneo (de `[Target]!` a `[Target]`), lo que amplía el conjunto de respuestas válidas — nunca rompe un cliente existente.

## Capabilities

### New Capabilities

<!-- Ninguna. Todos los cambios modifican capacidades existentes o viven fuera de openspec (aurora-core-back). -->

### Modified Capabilities

- `backend-module-generator`: se añade el requisito de que los campos de navegación de relación (lista de objetos m2m / o2m) emiten SIEMPRE lista nullable en el SDL, independientemente del flag `nullable` de la property. El requisito existente "Array SDL fields emit non-null elements" (marcador de ELEMENTO `[ID!]` en los campos de escritura) queda intacto.
- `field-schema-generator`: se añade el requisito de la entry hermana `<singular>Ids` (scalar `array` con `rules: { minLength, translationKey }`) cuando una relación es m2m + `nullable: false`. El contrato de entry `relation` existente para m2m queda intacto (dual emission: relación + array hermana).

## Impact

- **Template SDL**: `src/templates/codegen/backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta` — rama MANY_TO_MANY (campo de navegación, `[Target]<%= !prop.nullable ? '!' : '' %>`) y rama ONE_TO_MANY (idéntica forma); ambas pasan a emitir la lista sin `!`.
- **Mapper del FieldSchema**: `src/generator/domain/property-mappers.ts` — la unión `FieldSchemaEntry` amplía el tipo de `rules` (`{ minLength: number; translationKey?: string }`); `buildFieldSchemaEntries` emite la entry hermana en la rama shape-2 m2m cuando `nullable === false` (precedente: la rama de string `nullable:false` que fija `rules.minLength`).
- **Template FieldSchema**: `src/templates/codegen/backend/@app/__module_name__/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta` — el render de `rules` (hoy solo `minLength`) pasa a emitir también `translationKey` cuando está presente.
- **i18n seeding**: `src/generator/engine/code-writer/code-writer.ts::generateFrontTranslations` — nueva rama que siembra las claves `error.<entity><FieldPascal>Required`.
- **aurora-core-back (change compañero, fuera de openspec)**: `src/modules/type-handlers/handlers/array.type-handler.ts` (exigir `rules.minLength`, lanzar error estructurado con `translation`); `src/modules/type-handlers/functions/sanitize-record.function.ts` (preservar errores estructurados junto a strings). Nuevos specs jest (no existe `array.type-handler.spec.ts` hoy).
- **Fuera de alcance**: semántica "required" para one-to-many (el widget grid-elements-manager está deshabilitado en codegen — invariante de estado presente); hardening más allá de `minLength` (nada de `maxItems`); limpieza de los guards manuales interinos de equipment en aurora-catalyst y su regeneración (follow-up post-archive documentado en el archive-memo, NO tarea de este change).
- **Frontend**: NO se toca el spec `frontend-module-generator` — los validators m2m ya están especificados (cross-reference).
- **Riesgo de coordinación**: los changes activos `add-i18n-embedded-codegen` y `add-i18n-table-codegen` editan los mismos dos templates en RAMAS distintas de los condicionales (ramas i18n, antes de las ramas de relación). Sin conflicto lógico; coordinar el rebase.
