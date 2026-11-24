## Why

Hoy extender un agregado con un dato nuevo exige tocar el YAML, regenerar y desplegar (DDL + redeploy). No hay forma de que un administrador añada un campo a una entidad **en runtime**. Necesitamos una capacidad de **campos personalizados** (custom fields) reutilizable que extienda agregados sin crear columnas reales ni pasar por el ciclo de generación, respetando el invariante del framework: el Query DSL es un whitelist default-deny **sin SQL crudo ni operador de path JSONB**, así que cualquier valor añadido debe seguir siendo filtrable con la gramática existente (EXISTS sobre relación, `eq`/`in`/`contains`/`overlap`). Se ubica como **4ª capacidad reutilizable del BC `tools`** (subapartado "Custom fields"), junto a key-value, procedures y migrations.

## What Changes

- **Modelo EAV con columnas de valor TIPADAS** (no JSONB): una fila de valor por (entidad, definición) con las columnas `value_text` / `value_number` (numeric + `scale`, redondeo antes de persistir) / `value_date` / `value_boolean` / `value_option_id` (select único) / `value_option_ids` `uuid[]` (multiselect). El multiselect es filtrable de forma nativa con `contains`/`overlap` del DSL; el select por `eq`/`in`.
- **Metadatos globales en `tools`** (tablas nuevas): `custom_field_group` (sección visual del formulario + unidad de reutilización), `custom_field_definition` (pertenece a UN grupo; `key` máquina estable + `label_i18n` + `type` + `scale` + `required` + flags `searchable`/`filterable`), `custom_field_option` (catálogo para select/multiselect: `code` máquina + `label_i18n` + `search_text`) y el M2M `custom_field_group_entity` (grupo ↔ N entidades).
- **Una tabla de valores POR ENTIDAD**, generada por un **flag opt-in en el YAML del agregado**, con FK real `uuid` al padre y una relación `customFieldValues` **de primera clase** para que el filtrado EXISTS del DSL la consuma. (Descartada la tabla polimórfica compartida: pelea con `relations.ts`, sin FK y mala localidad con UUID v4.)
- **Convención de i18n de datos** para agregados traducibles: `label_i18n` (mapa jsonb por locale, solo display), `search_text` (texto plano concatenando todos los idiomas, para búsqueda general vía `iLike`; NO es un mapa, no lleva sufijo `_i18n`), `translated_locales` (locales presentes). Separación explícita `key` (máquina, estable, no traducible) vs `label` (humano, traducible) en group/definition/option.
- **Permiso GLOBAL nuevo `customField.manage`** (rol admin) para gestionar definiciones/grupos/opciones. Los **valores heredan los permisos de la entidad padre** (sin ACL por campo): esto elimina la fuga en búsqueda. (Dispara `/security-review`.)
- **Extensión de los builders del frontend** (`buildSearchWhere` / `buildFilterWhere`) para **columnas sintéticas** de campo personalizado, fusionadas en runtime con las columnas estáticas generadas y **permission-aware**: el `where` compuesto se expresa sobre la relación (`customFieldValues: { and: [{ definitionId eq }, { value_* op }] }`). Búsqueda general de un select = join a `option.search_text` (`iLike`); búsqueda por columna de un select = por `value_option_id` (`eq`/`in`).
- **No BREAKING**: la capacidad es opt-in por flag; los agregados que no lo activen no cambian. Sin cambios en la gramática del Query DSL (se consume tal cual).

## Capabilities

### New Capabilities

- **`custom-fields`** — La capacidad de administración en el BC `tools`: agregados `custom_field_group` / `custom_field_definition` / `custom_field_option` y el M2M `custom_field_group_entity`, el modelo EAV con columnas de valor tipadas, el permiso global `customField.manage`, y la convención de i18n de datos (`label_i18n` / `search_text` / `translated_locales`, separación `key` vs `label`).
- **`custom-field-value-generation`** — El flag opt-in en el YAML del agregado y lo que emite el generador `aurora-catalyst-cli`: la tabla `<entidad>_custom_field_value` con FK real al padre, la relación `customFieldValues` de primera clase, las columnas de valor tipadas, la herencia de permisos desde la entidad padre y la resolución de la referencia cross-BC `definition_id → tools.custom_field_definition`.
- **`custom-field-search`** — La semántica de búsqueda/filtrado de campos personalizados: la fusión en runtime de columnas estáticas (generadas) + dinámicas (definiciones activas), permission-aware; el `where` compuesto EXISTS sobre `customFieldValues`; la búsqueda general de select vía `option.search_text` (`iLike`) y el filtro por columna vía `value_option_id` (`eq`/`in`); multiselect vía `contains`/`overlap`.

### Modified Capabilities

- **`frontend-query-dsl-builders`** — Se **extiende** el contrato de `buildSearchWhere` / `buildFilterWhere` con un punto de extensión para columnas sintéticas de campo personalizado (fragmento `where` anidado sobre la relación `customFieldValues`, permission-aware). El comportamiento actual para columnas planas y de relación no cambia; la semántica específica de campos personalizados vive en la capability nueva `custom-field-search`. El delta exacto de requisitos lo fija `design.md`.

## Business rules affected

El BC `tools` no tiene reglas de negocio en el catálogo hoy, y el cambio no toca invariantes de reglas existentes en `iam` ni en agregados consumidores (el permiso `customField.manage` se suma al catálogo de permisos; su asignación a rol sigue siendo manual, sin invariante afectado). **Reglas existentes afectadas: None.**

Reglas **nuevas candidatas** (a cristalizar tras `/opsx:archive` vía `/business-rules:promote`; enunciados y casos exhaustivos requieren redacción manual):

- **BR-TOOLS-CUSTOM-FIELD-001 (candidata)** — Una `custom_field_definition` pertenece a exactamente un `custom_field_group`; su `key` máquina es estable e inmutable tras la creación (renombrar el `label_i18n` no altera la `key` ni los valores ya persistidos).
- **BR-TOOLS-CUSTOM-FIELD-002 (candidata)** — El valor se persiste en la columna tipada que corresponde al `type` de la definición; un valor numérico se redondea al `scale` de la definición **antes** de persistir (evita el fallo de precisión del decimal handler).
- **BR-TOOLS-CUSTOM-FIELD-003 (candidata)** — Los valores de campo personalizado heredan los permisos de la entidad padre; no existe ACL por campo (para permisos finos se crea una columna real ad-hoc).

## Harness rules applicable

- **HR-BRIDGES-001 (blocking) — COMPLY**: el acceso cross-BC desde el agregado consumidor a `tools.custom_field_definition` (y la lectura de metadatos para la fusión de columnas) se materializa vía puerto/adaptador en `backend/src/@bridges/**`; ningún `@app` importa otro `@app`. (La forma exacta —soft reference vs bridge de lectura— la fija `design.md`; ambas honran la regla.)
- **HR-PORTS-001 (blocking) — COMPLY**: los builders extendidos viven en `frontend/src/@aurora/**` y NO importan de `@app`; los datos permission-aware entran por `input()`/puerto, no por dependencia cross-layer invertida.
- **HR-CODEGEN-001 (blocking) — COMPLY**: se editan directamente los ficheros generados del BC `tools` y de los agregados consumidores; la reconciliación la maneja `.origin`. Sin módulos paralelos.
- **HR-MODULES-001 (blocking) — COMPLY**: la superficie de administración de custom fields se registra en el `tools.module.ts` generado por barrel-and-spread, sin shadow module.
- **HR-FLOWS-001 (blocking) — COMPLY**: cualquier flujo hand-written que se añada (más allá del CRUD estándar generado) sigue barrel-and-spread + composite handler.
- **HR-ACL-001 (blocking, content-blocked) — COMPLY**: la referencia cross-BC a la definición y el tipado de valores usan tipos canónicos de `@api/graphql` o validación runtime real; sin `as unknown as`.
- **HR-BARRELS-001 (informational) / HR-BARRELS-002 (blocking) — COMPLY**: imports por barrel; los adapters cross-BC en su sub-barrel de `@bridges`.
- **HR-MODES-001 (informational) — COMPLY**: el cambio corre en **Framework mode** (capacidad reutilizable); la generalización es intencional y apropiada, no un loop defensivo de Solution mode.

Ninguna regla se VIOLA ni se DEROGA; no hay HALT por regla `blocking`.

## Impact

- **BC `tools`** (nuevos agregados + admin): `blueprint/tools/custom-field-group.aurora.yaml`, `custom-field-definition.aurora.yaml`, `custom-field-option.aurora.yaml`, `custom-field-group-entity.aurora.yaml` (M2M); código generado y hand-written bajo `backend/src/@app/tools/**` y `backend/src/@api/tools/**`; subapartado "Custom fields" en el frontend de administración de `tools`.
- **Generador `aurora-catalyst-cli`** (repo aparte, `/Users/carlos/Projects/aurora/aurora-catalyst-cli`): nuevo flag en el schema del agregado y emisión de la tabla `<entidad>_custom_field_value` + relación `customFieldValues` de primera clase con FK real. Coste asumido en el generador.
- **Capa `@aurora` frontend**: extensión de `buildSearchWhere` / `buildFilterWhere` y de la fusión de columnas estáticas + dinámicas (`frontend/src/@aurora/components/data-table/lib/**`), permission-aware.
- **IAM**: alta del permiso global `customField.manage` (seeder de permisos); asignación a rol manual vía panel IAM.
- **`@bridges`**: puerto/adaptador de lectura cross-BC hacia `tools` para la resolución de definiciones desde los agregados consumidores.
- **Agregados consumidores**: opt-in por flag YAML; sin cambios para los que no lo activen.
- **Sin migración de datos** inicial (capacidad nueva). Sin cambios en la gramática del Query DSL.
- **Tier**: Complex, Framework mode. Gates: TDD activo, `judgment-day` (dual review) y `/security-review` (fresh, por el permiso nuevo y la herencia de permisos en búsqueda).

### Open questions (a resolver en `design.md` — NO en este proposal)

1. Materialización exacta de la referencia cross-BC `<entidad>_custom_field_value.definition_id → tools.custom_field_definition`: soft reference (uuid sin FK física cross-schema) vs bridge de lectura.
2. Forma exacta del flag en el YAML del agregado y qué emite el generador `aurora-catalyst-cli` (nombre de tabla, relación, columnas de valor, índices).
3. Fuente de verdad de los locales soportados por el producto (para `label_i18n` / `translated_locales`).

### Out of scope (v1)

- Opción B: campo tipo **referencia a otro agregado** (acoplable después).
- **Ordenar** por campo personalizado (el `order` dot-path del DSL es to-one; la relación de valores es to-many, que el backend rechaza por duplicar filas del padre).
- **ACL por campo** (los valores heredan del padre; permisos finos → columna real ad-hoc).
