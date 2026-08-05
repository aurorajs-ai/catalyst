## Context

Los tres agregados del dominio de campos personalizados declaran una etiqueta traducible. Dos de
ellos lo hacen bien; el tercero la emula a mano:

```
                        YAML                          columna física        servicio i18n
                        ────────────────────────      ──────────────────    ─────────────────
custom-field-group      label + isI18n: true      →   label_i18n        →   CoreI18nEmbeddedService
custom-field-definition label + isI18n: true      →   label_i18n        →   CoreI18nEmbeddedService
custom-field-option     labelI18n (campo normal)  →   label_i_18_n  ✗   →   ToolsCustomFieldI18nService ✗
                        searchText                →   search_text   ✗
                        translatedLocales         →   translated_locales
```

`custom-field-definition` sufría el mismo defecto y se cerró el 2026-07-22 con la migración
`20260722150640_close-labeli18n-rename-and-tag-index-drift`. La convergencia de handlers al servicio
de framework se hizo el 2026-07-23 (tarea 5.2 de `emit-embedded-i18n-locale-validation`) **solo para
`custom-field-group` y `custom-field-definition`**. `custom-field-option` no entró en ninguno de los
dos barridos.

Restricciones que enmarcan el diseño:

- El generador ya emite el patrón correcto: un regen `--force` del 2026-07-24 pasó por este módulo y
  **no** corrigió nada, porque el codegen es fiel al YAML. La causa está en la declaración, no en el
  CLI. No se toca `packages/cli/`.
- `CoreI18nEmbeddedService` ya está publicado en `@aurorajs.dev/core-back` con los cuatro métodos
  (`assertActiveLocales`, `computeSearchText`, `computeTranslatedLocales`, `resolveLabel`).
- Los índices de `tools_custom_field_option` ya están correctamente prefijados
  (`tools_custom_field_option_row_id`, `..._definition_id_code`), a diferencia del estado que causó
  el crash de `ALTER INDEX` fantasma en julio.
- El update handler actual contiene lógica hand-written que NO se puede perder: el guard de
  inmutabilidad de `code` con su cita `@rule BR-TOOLS-CUSTOM-FIELD-001`.

## Goals / Non-Goals

**Goals:**

- `custom-field-option` indistinguible de sus hermanos: `isI18n` declarativo, columnas conformes al
  contrato de `data-i18n-conventions`, handlers sobre el servicio de framework.
- Etiqueta traducida visible en el listado (hoy se pinta el jsonb crudo) y celda de traducciones
  conforme a `data-i18n-management-ui`.
- `ToolsCustomFieldI18nService` retirado del repo sin perder la validación de locales.
- Cerrar el drift entre `custom-fields` y `data-i18n-conventions` sobre el nombre de la columna
  derivada.

**Non-Goals:**

- **Valores de campo traducibles.** El `valueText` de la tabla satélite de valores sigue siendo texto
  plano y el template del generador fija `isI18n: false` ahí. Hacer traducible el VALOR (no la
  etiqueta) es una característica nueva, de otro tamaño y otro modo (Framework).
- **Generalizar la celda de traducciones a `@aurora`.** Ver Decisión 6: se documenta como deuda
  con cuatro copias, no se resuelve aquí.
- **Tocar el generador.** El CLI ya emite el patrón correcto.
- **Cambiar el contrato de `data-i18n-conventions`.** Es la convención vigente; lo que se corrige es
  el requisito de `custom-fields` que la contradice.

## Decisions

### Decisión 1: la migración va por drizzle-kit, no por la capacidad `migrations` del BC `tools`

El repo tiene dos mecanismos de migración conviviendo en `backend/src/database/migrations/`:
`drizzle/<timestamp>_<nombre>/migration.sql` (drizzle-kit) y ficheros `NNNN_*.sql` declarativos que
aplica la capacidad `migrations` del BC `tools` en boot.

**Se usa drizzle-kit.** El motivo es técnico y no admite preferencia:

```
   schema.ts cambia (regen)
            │
   ┌────────┴─────────┐
   ▼                  ▼
drizzle-kit      SQL declarativo (capacidad tools)
   │                  │
snapshot.json    el snapshot NO se entera
actualizado           │
   │                  ▼
   ▼             db:generate seguiría viendo drift
db:generate      PARA SIEMPRE → schema-drift-check
= "no changes"   de CI en rojo permanente
```

La capacidad `migrations` del BC `tools` tiene precedente legítimo
(`0002_backfill_custom_field_group_entity_types.sql`) pero para **datos**, no para DDL que el
snapshot deba conocer. Un renombrado de columna cambia `schema.ts`, y todo cambio de `schema.ts`
pertenece al ciclo de drizzle-kit.

*Alternativa descartada:* SQL declarativo del BC `tools`. Sería dogfooding de una herramienta propia,
pero a cambio de drift permanente en el snapshot. No merece la pena.

### Decisión 2: la migración se genera con `--hints`, obligatoriamente

drizzle v8 exige declarar rename-vs-create por columna. **Sin `--hints`, drizzle emite `drop` +
`create` en lugar de `RENAME`, y eso destruye los datos de las tres columnas.** El comando lleva los
hints explícitos y el SQL generado se revisa a mano antes de aplicarlo.

Réplica del precedente, que produjo exactamente:

```sql
ALTER TABLE "tools_custom_field_definition" RENAME COLUMN "label_i_18_n" TO "label_i18n";
ALTER TABLE "tools_custom_field_definition" RENAME COLUMN "search_text" TO "label_i18n_search_text";
ALTER TABLE "tools_custom_field_definition" ALTER COLUMN "translated_locales"
  SET DATA TYPE varchar(10)[] USING "translated_locales"::varchar(10)[];
```

El tercer statement (el cast) no era obvio al plantear el change y viene del precedente: el
generador declara `translated_locales` como `varchar(10)[]` y la columna actual no lo es.

### Decisión 3: `maxLength: 128`, por simetría

`custom-field-definition` declara `label` como `varchar` de 128 con `isI18n: true`. Se copia el
mismo valor para las opciones. Son etiquetas de un desplegable, más cortas que las de una definición,
así que 128 sobra; la simetría entre los tres agregados vale más que afinar el número. El
`type: jsonb` que hoy tiene el YAML desaparece: lo deriva `isI18n`.

### Decisión 4: orden de operaciones — YAML → regen → generate → migrate

```
1. YAML          label + isI18n: true
2. regen back    schema.ts pasa a esperar label_i18n / label_i18n_search_text
3. db:generate   compara schema.ts (nuevo) vs snapshot (viejo) → emite los RENAME
4. revisar SQL   borrar cualquier ALTER INDEX fantasma antes de aplicar
5. db:migrate    aplica
6. regen front   SDL ya correcto → data-access, columns, form
```

El regen del backend precede a `db:generate` **porque drizzle diffea el `schema.ts` contra el
snapshot**: sin el paso 2 no hay nada que detectar. Entre el paso 2 y el 5 el código espera columnas
que la base todavía no tiene; en desarrollo la ventana la cierra el paso 5 acto seguido, y en
despliegue `DATABASE_MIGRATE_ON_BOOT` aplica antes de servir tráfico.

### Decisión 5: reconciliación de `.origin` — aceptar los create, mergear el update a mano

El precedente lo dejó documentado: los create handlers se aceptan tal cual (su lógica es
íntegramente la del patrón i18n), y los update handlers se reconcilian **a mano** porque llevan
lógica de negocio propia. Aquí es igual:

| Handler | Acción | Motivo |
| --- | --- | --- |
| `create` | aceptar `.origin` | solo lógica i18n |
| `create-many` | aceptar `.origin` | solo lógica i18n — y **mejora**: pasa de validar el catálogo una vez por elemento (`Promise.all(payload.map(...))`) a una sola vez sobre la unión de los mapas |
| `update-by-id` | **merge manual** | conserva el guard de inmutabilidad de `code` y su cita `@rule BR-TOOLS-CUSTOM-FIELD-001` |

Aceptar el `.origin` del update a ciegas borraría el guard de `code`. Es el riesgo de reconciliación
más concreto de este change.

### Decisión 6: la celda de traducciones se copia; generalizarla queda como deuda declarada

`country`, `custom-field-group` y `custom-field-definition` tienen cada uno su propio
`*-list-translations-cell.component.ts`, los tres consumiendo `langFlagIcons` de
`@aurora/modules/lang`. Este change añade la **cuarta** copia.

El design de `2026-07-17-centralize-langs` (D7) preveía que estas piezas "se diseñarán como
componentes de `@aurora` en ese change posterior". Ese change posterior no ha ocurrido, y ahora hay
cuatro copias. Generalizarlo pertenece a Framework mode y toca el generador (es el CLI quien emite
estos componentes), así que **no se hace aquí**: se copia el patrón para no dejar el módulo a medias,
y la generalización se registra como follow-up.

*Alternativa descartada:* generalizar ahora a `@aurora` y consumir desde los cuatro. Correcto a largo
plazo, pero arrastra el generador a un change cuyo objetivo es alinear un agregado, y la cuarta copia
no cambia el coste de esa refactorización futura.

### Decisión 7: se corrige `custom-fields`, no `data-i18n-conventions`

Las dos specs se contradicen: `custom-fields` dice `search_text`, `data-i18n-conventions` dice
`<campo>_i18n_search_text`. Gana la segunda, por tres razones: es la que fija el contrato de naming
como responsabilidad del generador, es la que nombra `label_i_18_n` como el bug a evitar, y es la que
`definition` y `group` ya implementan en producción desde julio. El requisito de `custom-fields`
describe un estado que dejó de existir.

## Risks / Trade-offs

- **[`db:generate` sin `--hints` → `drop`+`create` → pérdida de datos]** → los hints son obligatorios
  en el comando, y el SQL generado se lee antes de aplicar. Un `drop` en el diff aborta el paso.
- **[`ALTER INDEX` fantasma → crash de boot]** → precedente conocido: drizzle emite renames de índice
  sobre nombres desnudos (`row_id_key`) que no existen en ninguna base real. Mitigación: revisar el
  SQL y borrarlos. Verificado que los índices de este módulo ya están prefijados, así que lo esperable
  es que no aparezcan; la revisión se hace igual.
- **[Aceptar el `.origin` del update-by-id borra el guard de `code`]** → merge manual explícito
  (Decisión 5), y un test que falle si el guard desaparece.
- **[`labelI18N` → `labelI18n` es BREAKING para consumidores externos]** → no se conoce ninguno fuera
  de este repo; el frontend se regenera en el mismo change. Se marca en el proposal.
- **[Ventana entre regen y migrate con código esperando columnas inexistentes]** → los pasos 2–5 son
  consecutivos en la misma sesión; en despliegue, migrate-on-boot precede al tráfico.
- **[La cuarta copia de la celda de traducciones]** → deuda aceptada y declarada (Decisión 6).

## Migration Plan

1. YAML: `label` + `isI18n: true` + `varchar(128)`; fuera `labelI18n`, `searchText`,
   `translatedLocales`.
2. `catalyst generate back module --name=tools/custom-field-option --force`; reconciliar `.origin`
   según la tabla de la Decisión 5.
3. `pnpm db:generate --name align-custom-field-option-i18n --hints '<3 hints>'`.
4. Revisar `migration.sql`: confirmar tres statements esperados, cero `drop`, cero `ALTER INDEX`
   fantasma.
5. `pnpm db:migrate`; verificar con `pnpm db:generate` que reporta "No schema changes" (drift
   cerrado).
6. `catalyst generate front module --name=tools/custom-field-option --force`; añadir la celda de
   traducciones.
7. Retirar `ToolsCustomFieldI18nService` (servicio, spec, barrel, provider) y confirmar que no queda
   ninguna referencia.
8. `node scripts/packager/publish.mjs` y commitear el mirror del scaffold.

**Rollback.** La migración es reversible por diseño: los tres statements tienen inverso exacto
(`RENAME` a la inversa, cast de vuelta a `text[]`). Si hay que revertir después de aplicar, se
escribe la migración inversa; no se edita la ya aplicada, que está registrada por nombre en
`drizzle.__drizzle_migrations`. El código se revierte con el propio revert del PR.

## Open Questions

- **Volumen de datos en `tools_custom_field_option`.** No verificado: no hay `docker-compose` en el
  repo y `backend/.env` está fuera del alcance de herramientas. Los `RENAME` preservan el contenido
  sea cual sea, así que no bloquea; importa para dimensionar el rollback y para decidir si merece
  una verificación post-migración de datos. Se resuelve con
  `select count(*), count(label_i_18_n) from tools_custom_field_option;`.
- **Enforcement server-side del idioma base.** `data-i18n-management-ui` exige que la traducción del
  idioma base sea obligatoria e imborrable, pero el backend no conoce `environment.lang.base` (es un
  artefacto de build del frontend). Es una open question heredada de `centralize-langs` (D7), no se
  resuelve aquí y no bloquea este change.
- **Futuro de `isActive`.** La skill `catalyst-langs` señalaba `ToolsCustomFieldI18nService` como
  único consumidor vivo del flag. Al retirarlo, el consumidor pasa a ser
  `CoreI18nEmbeddedService.assertActiveLocales` (mismo puerto, misma semántica), así que el flag sigue
  teniendo exactamente un consumidor y su open question original (`centralize-langs`, "Open
  Questions") queda como estaba.
