## Why

`tools/custom-field-option` es el único de los tres agregados de campos personalizados que **emula**
el patrón i18n embedded en lugar de declararlo: su YAML lista a mano `labelI18n`, `searchText` y
`translatedLocales` como campos normales en vez de declarar `isI18n: true` sobre un campo `label`.
Sus hermanos (`custom-field-group`, `custom-field-definition`) convergieron el 2026-07-23; este
quedó fuera de aquel barrido.

De esa única declaración incorrecta cuelgan cuatro consecuencias, todas hoy en `main`:

- La columna física es **`label_i_18_n`** — exactamente el bug que `data-i18n-conventions` nombra
  como prohibido ("nunca derivado con `snakeCase()` de lodash, que produce `label_i_18_n`"), porque
  el generador trata el campo como uno normal y no aplica el contrato de naming.
- El SDL y el frontend exponen `labelI18N` (N mayúscula), desalineado con sus hermanos. Un regen
  `--force` del 2026-07-24 **no lo corrigió**: el codegen es fiel al YAML, y el YAML es el problema.
- La celda del listado renderiza el jsonb crudo en lugar de resolverlo al idioma activo — es el
  único de los tres sin `resolveI18nValue` ni componente `*-list-translations-cell`, así que la
  pantalla muestra el objeto en vez de la etiqueta traducida.
- Sigue siendo el **único consumidor** de `ToolsCustomFieldI18nService`, el servicio hand-written que
  `CoreI18nEmbeddedService` ya generaliza en el framework. El design de
  `2026-07-23-add-core-i18n-embedded-service` declara literalmente su migración como *"a later
  follow-up in that consumer"*: este change ES ese follow-up.

Además, al investigarlo aparece un **drift entre dos specs vigentes** que hay que cerrar aquí:
`custom-fields` afirma que los tres recursos exponen `search_text` (sin sufijo), mientras
`data-i18n-conventions` fija `<campo>_i18n_search_text`. La segunda es la vigente — `definition` y
`group` ya usan `label_i18n_search_text` en producción desde el 2026-07-22 — así que el requisito de
`custom-fields` describe un estado que ya no existe.

## What Changes

- **YAML** (`blueprint/tools/custom-field-option.aurora.yaml`): sustituir los tres campos i18n
  escritos a mano por un único campo `label` con `isI18n: true`, `type: varchar`, `maxLength: 128`
  (simetría exacta con `custom-field-definition`). Las columnas técnicas las deriva el generador.
- **Regeneración** back + front con `--force`, reconciliando los `.origin`. Emite el SDL con
  `labelI18n`, los handlers inyectando `CoreI18nEmbeddedService`, y las columnas del listado con
  resolución por locale.
- **Migración de esquema** — **BREAKING** a nivel de base de datos, no de API: dos renombrados de
  columna (`label_i_18_n` → `label_i18n`, `search_text` → `label_i18n_search_text`) más el cast de
  `translated_locales` a `varchar(10)[]`. Réplica literal de la migración
  `20260722150640_close-labeli18n-rename-and-tag-index-drift`, que hizo lo mismo sobre
  `custom-field-definition`.
- **Celda de traducciones** en el listado, copiando el componente que ya tienen `country`,
  `custom-field-group` y `custom-field-definition`, conforme al contrato UX ya especificado en
  `data-i18n-management-ui` (dropdown por `environment.lang.langs`, Editar/Nuevo por idioma, icono
  destacado si falta alguna).
- **Retirada de `ToolsCustomFieldI18nService`**: el servicio, su spec, la entrada del barrel
  `@app/tools/shared/services` y su provider en `tools.module.ts`. La validación de locales contra el
  catálogo activo no se pierde: `CoreI18nEmbeddedService.assertActiveLocales(map, fieldName?)` la
  hace vía el mismo puerto `CoreGetLangsService`.
- **Corrección de spec**: alinear el requisito de i18n de `custom-fields` con
  `data-i18n-conventions` (`label_i18n_search_text`, no `search_text`) y con el hecho de que los tres
  agregados lo declaran vía `isI18n`, no a mano.

No hay cambio de API pública observable: el campo GraphQL pasa de `labelI18N` a `labelI18n`, que es
un **BREAKING** para cualquier consumidor externo que lo consultara por el nombre viejo. No se conoce
ninguno fuera de este repo.

## Capabilities

### New Capabilities

<!-- Ninguna. Este change no introduce capacidad nueva: alinea un agregado con contratos ya
     especificados (`data-i18n-conventions`, `data-i18n-management-ui`, `i18n-embedded-service`) y
     corrige un requisito obsoleto. -->

### Modified Capabilities

- `custom-fields`: el requisito "Convención de i18n de datos para label_i18n, search_text y
  translated_locales" cambia el nombre de la columna derivada de `search_text` a
  `label_i18n_search_text` (alineándose con `data-i18n-conventions`, que es la convención vigente y
  ya implementada en dos de los tres agregados), y pasa a exigir que los tres recursos lo declaren
  mediante `isI18n` en su YAML en lugar de enumerar las columnas técnicas a mano.

## Business rules affected

- `BR-TOOLS-CUSTOM-FIELD-001` — no gobierna este agregado. Su título es "Una definición de campo
  personalizado pertenece a un grupo y su key es inmutable" y su enunciado fija que solo el resto de
  atributos de `custom-field-definition` (label, flags) son editables — gobierna `definition.key`,
  no `custom_field_option.code`. `main` citaba esta regla en el guard de inmutabilidad de `code` del
  update handler de `custom-field-option`; la cita era incorrecta y este change la RETIRA. El
  invariante sigue aplicado en código (el guard no desaparece), ahora documentado en prosa en vez de
  con una cita a una regla que no le corresponde. Documentar una regla propia para la inmutabilidad
  de `option.code` queda como follow-up (ver `tasks.md` 10.3).
- `BR-TOOLS-CUSTOM-FIELD-004` — no gobierna: opera sobre `entity_types` de `custom_field_group`, que
  este change no toca.

### Nuevas

Ninguna.

## Harness rules applicable

- `HR-CODEGEN-001` (blocking) — COMPLY. Se editan y reconcilian los ficheros
  `@aurora-catalyst-generated`; `.origin` hace el three-way merge. No se crea ningún módulo paralelo.
- `HR-PERSISTENCE-001` (blocking) — COMPLY, y es un riesgo de reconciliación explícito: el update
  handler actual computa el delta con `Obj.diffAtomic` (con su cita en el código). El `.origin` del
  regen NO puede revertirlo a `Obj.diff` ni a asignación directa.
- `HR-BARRELS-001` (informational) — COMPLY. La retirada del servicio edita el barrel
  `@app/tools/shared/services`; los consumidores restantes siguen importando por barrel.
- `HR-MODES-001` (informational) — COMPLY. Solution mode: se consume el patrón que el generador ya
  emite. No se toca `packages/cli/`. La generalización de la celda de traducciones a `@aurora`, que
  SÍ sería Framework mode, queda declarada como non-goal.

Ninguna regla `blocking` es VIOLADA — no hay halt.

## Impact

- **Schema fuente**: `blueprint/tools/custom-field-option.aurora.yaml`.
- **Base de datos**: tabla `tools_custom_field_option` — 2 renombrados de columna + 1 cast. Requiere
  una migración drizzle-kit generada con `--hints` (drizzle v8 exige declarar rename-vs-create por
  columna; sin ellos generaría drop+create y perdería datos).
- **Backend regenerado**: `@app/tools/custom-field-option/**` (schema drizzle, field-schema,
  handlers create/create-many/update-by-id) y `@api/tools/custom-field-option/**` (SDL, DTOs,
  resolvers).
- **Backend eliminado**: `@app/tools/shared/services/tools-custom-field-i18n.service.ts` + su spec,
  su export en el barrel y su provider en `@api/tools/tools.module.ts`.
- **Frontend regenerado**: `domains/admin/apps/tools/custom-field-option/**` (data-access GraphQL,
  columns, form) + `app/aurora.types.ts`.
- **Frontend nuevo**: componente de celda de traducciones del listado.
- **CLI scaffold mirror**: el packager copia `frontend/src/@aurora/**` y `backend/**`, así que
  `packages/cli/src/templates/` necesita regenerarse (`node scripts/packager/publish.mjs`) o
  `cli-template-drift-check` falla.
- **Reglas de negocio**: `BR-TOOLS-CUSTOM-FIELD-001` cita en su enunciado *"only label_i18n is
  editable"* y la descripción del campo `code` en el YAML la referencia; ambas hay que revisarlas al
  cambiar la forma del campo.
- **Sin impacto** en `packages/cli/` (el generador ya emite el patrón correcto; aquí solo se
  consume) ni en `@aurorajs.dev/core-back` (el servicio de framework ya está publicado).
