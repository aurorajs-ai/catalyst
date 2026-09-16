---
id: T-27
title: Llevar al esquema Aurora el concepto de campo editable solo en creacion
status: Done
assignee: []
created_date: '2026-09-09 13:18'
updated_date: '2026-09-14 11:30'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:cli'
  - 'kind:architecture'
  - 'needs:human-consent'
milestone: m-2
dependencies: []
references:
  - 'https://github.com/avvale/aurora-catalyst/pull/191'
priority: low
type: enhancement
ordinal: 68500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
ATENCION: ESTA TAREA NO SE PUEDE EMPEZAR SIN CONSENTIMIENTO HUMANO EXPLICITO.

Cambia el contrato de generacion y la forma de las plantillas de `packages/cli/`, asi que es un
ARTEFACTO ARQUITECTONICO segun la puerta CUARTA del CLAUDE.md raiz. Quien la trabaje debe presentar
primero los cinco pasos de esa puerta (razon con evidencia, conflicto con artefactos existentes,
impacto en el resto de la arquitectura, documentacion de uso futuro) y PARAR a esperar respuesta.
Una recomendacion de un revisor, de una skill o de esta propia tarea NO es consentimiento.

## El hueco

El esquema Aurora tiene `readonly: true`, pero significa "NUNCA editable": el codegen excluye la
propiedad de las tres pasadas del formulario (render, modelo, validadores), el `*.field-schema.ts`
emite `readonly: true`, y el runtime devuelve 400 si la clave llega.

Eso NO sirve para un campo que se elige al crear y despues queda congelado. Marcarlo `readonly`
romperia la creacion, porque el handler de create comparte el mismo `FieldSchema`.

Al esquema le falta un tercer estado: EDITABLE SOLO EN CREACION.

## Por que importa

Ese hueco es la razon de que la guarda de T-18 este escrita a mano, en dos handlers, mas el bloqueo
del formulario, mas la regla de negocio. El siguiente campo con la misma necesidad — y los habra:
codigos, referencias externas, cualquier discriminador de naturaleza — repetira el mismo codigo a
mano. Es deuda que se multiplica por campo, no por proyecto.

## Lo que habria que evaluar antes de construir nada

- Si el mecanismo correcto es una propiedad nueva del YAML, o una variante de `readonly`, o algo que
  ya existe y no se esta usando bien. Este es el filtro anti-proliferacion: la mayoria de las
  necesidades de "artefacto nuevo" son un artefacto existente mal usado.
- Que emitiria el codegen: bloqueo en el formulario en modo edicion, exclusion del input de update,
  y guarda en el handler de update. Los tres, o solo algunos.
- Que pasa con los modulos ya generados que hoy llevan la guarda a mano (iam/account). Convivencia o
  migracion.
- Que constrine a futuro y que cuesta retirarlo.

## Precedente medido

T-18 (PR #119) implemento el invariante a mano para `IamAccount.type`. Ese codigo es el caso de
prueba: si la propiedad nueva existiese, ese handler no deberia necesitar la guarda escrita a mano.

Test command: pnpm cli:test

Files to touch:
- packages/cli/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Los cinco pasos de la puerta CUARTA estan presentados por escrito y hay consentimiento humano explicito registrado ANTES de tocar codigo
- [x] #2 Esta evaluado y escrito si algun mecanismo existente ya cubre la necesidad, mecanismo por mecanismo
- [x] #3 El esquema Aurora expresa 'editable solo en creacion' de forma declarativa
- [x] #4 Un modulo generado con esa propiedad produce el bloqueo en formulario Y la guarda en el handler de update, sin codigo escrito a mano
- [x] #5 Esta escrito que pasa con iam/account, que hoy lleva la guarda a mano
- [x] #6 Esta documentado donde el proximo lector encuentra que va y que NO va en esa propiedad
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Diagnóstico de la puerta CUARTA (2026-09-13, sesión ecba2b80-596d-4151-ad1f-f0c8a371ce75, claude-opus-5, solo lectura)

**Origen de la autorización:** el usuario delegó el consenso técnico en el supervisor y en Claude en esta sesión. Consenso preliminar del supervisor: `createOnly: true` con semántica A. **El AC #1 NO está marcado**: pide consentimiento humano explícito literal y aquí no hay ninguno registrado.

### 1. Motivo con evidencia
`readonly: true` rechaza la clave en toda escritura de cliente, create incluido (`packages/core-back/src/modules/type-handlers/functions/sanitize-record.function.ts:86`). La misma necesidad está escrita a mano con tres semánticas: hub/app borra `code`/`applicationId` sin avisar (`hub-update-app-by-id.handler.ts:58-59`); tools rechaza el cambio solo en by-id (`tools-update-custom-field-definition-by-id.handler.ts:69`, `tools-update-custom-field-option-by-id.handler.ts:64`); iam/account da 409 al cambiar, en by-id y masiva (T-18).

### 2. Mecanismos existentes, uno a uno
- `readonly`: no, bloquea create.
- `readonly` como enum: no; 7 comprobaciones truthy en el CLI lo tratarían como 'nunca escribible' y rompería create; rompe también la ida y vuelta con sheets (`parseBooleanValue`).
- `nullable`/`defaultValue`/`autoIncrement`/`primaryKey`/`index`: no, dan forma a la columna.
- Claves de `FieldSchema` y opciones de `@ApplySchema`: no, ninguna conoce la operación.
- `widget.*`: no, solo UI; la API seguiría aceptando el cambio.
- `conflictUpdateFields`: parcial, solo upsert y descarte silencioso (contra D14).
- `excludedOperations`: parcial, quita update entero.
- `excludedFiles`, `.origin`, reglas de negocio, harness rules: no.
El change archivado `non-editable-field-codegen` no estudió ni aplazó la variante. Restricciones heredadas: D4, D14, D15, D17 y la medición 10 (REST no filtra el DTO).

### 3. Conflicto, impacto y coste de retirar
**Semántica acordada (A):** la clave está en el input de create y se quita de `UpdateById`/`UpdateMany` (GraphQL y DTO). `sanitizeRecord` rechaza su presencia en update con 400, mediante una opción aditiva de operación en `@ApplySchema` de `core-back`. En modo `edit`, el formulario generado aplica `disabled()` y quita la clave del payload, porque hoy emite el modelo completo (`__module_name__-form.component.ts.eta:499`).
**Upsert:** el CLI falla al generar si hay `createOnly` y upsert no está en `excludedOperations`, hasta que exista soporte.
**createMany:** es create y acepta la clave. **rawData:** solo lectura. **updateAndIncrement:** service interno sin handler.
**Incompatibilidad:** `readonly` y `createOnly` juntos dan error en el loader.
**iam/account:** convivencia como decisión final dentro del AC #5. No hay migración ni tarea nueva. BR-IAM-ACCOUNT-002 y su 409 no cambian.
**Coste de retirar:** bajo. Si se quita la clave y se regenera, vuelven los inputs; el flag de runtime no hace nada si no está. Queda fijada la opción de operación de `@ApplySchema` y la regla upsert/createOnly.

**JSON schema (`/Users/carlos/Projects/aurora/aurora-json-schema/aurora-2.0.json`, remoto `git@github.com:avvale/aurora-json-schema.git`):**
- El CLI no lo carga: `schema-loader.ts` solo valida claves obligatorias, bloque front y tipos, y pasa las claves desconocidas por cast (`:44`).
- En este repo no hay CI, cabecera `yaml-language-server`, `.vscode yaml.schemas` ni script que lo use. `_catalog-runtime/validate.ts` usa ajv para los catálogos BR/HR, no para `*.aurora.yaml`.
- Solo lo consumen los editores, vía el catálogo de SchemaStore (`fileMatch *.aurora.yaml` -> `schemastore.org/aurora-2.0.json`), la validación manual con ajv y los tests propios de ese repo.
- **No es imprescindible** para que la feature funcione ni para que el CLI la valide.
- Si se omite, el AC #3 queda cierto solo para el CLI: la gramática oficial rechazaría `createOnly` (`additionalProperties: false`) y el editor lo marcaría como error.
- Opción mínima compatible: una rama y una PR en aurora-json-schema con la clave boolean y fixtures positivo y negativo. Publicar en SchemaStore es un paso aparte.

### 4. Documentación futura (pendiente de implementar)
- **Dónde:** `.claude/skills/catalyst-schema/types-reference.md`; descripción de la clave en `aurora-2.0.json`; spec hermana de `openspec/specs/readonly-property-semantics`; `packages/core-back/src/modules/type-handlers/TYPE-HANDLERS.md`.
- **Qué va:** un invariante de dominio fijado en create que ningún cliente cambia después.
- **Qué NO va:** un bloqueo solo de UI (`widget`); valores calculados por el sistema (`readonly`); congelación condicionada al estado o máquinas de estados (siguen a mano).

### 5. Base y solapes
- **Base propuesta:** `origin/main` = `222b5ec15` (merge de la PR #172 de T-19). El `main` local `c11ddcd21` solo añade commits de `.backlog`.
- **Por qué no la cabeza de T-21:** T-27 no depende de T-21, y esa base arrastraría a esta PR su regeneración sin mergear.
- **Solape real con T-21 (`0c3296b86`/`3abaa2a01`) y T-22 (sin commits propios después de `0c3296b86`):** solo `packages/cli/src/templates/codegen/backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta`. T-21 cambia hunks desde la línea 212 (bloques Query/Mutation). T-27 cambia los inputs en las líneas 140, 165 y 190. Son hunks distintos, pero el segundo merge debe rebasar.
- Sin solape con `core-back`, `sanitize-record`, las plantillas del formulario ni los handlers de update de iam/account. T-21 toca solo los services find/get/paginate de iam/account.

## Consentimiento humano registrado (2026-09-13, sesión 82542d98-4ecf-4268-b286-53577a0a9398, claude-opus-5)

Los cinco pasos de la puerta CUARTA se presentaron por escrito en el hilo del orquestador. El usuario pidió primero la casuística ('¿cuándo necesitas crear un campo por API que es readonly?') y la aceptó tras ver los tres casos medidos en código (`IamAccount.type`, `ToolsCustomFieldDefinition.key`, `HubApp.code`).

**Citas literales del usuario:**
1. «si, pero createonly, para que se mantenga la estructura rexpecto a readonly, o cambiamo readonly a readOnly?» — acepta la casuística y abre la cuestión del nombre.
2. «ok! pues hay que renombrar los readonly a readOnly de los yaml, json schame y logica del campo para que acepte readOnly» — consentimiento explícito al rename, respondiendo a la pregunta «¿Entra el rename en T-27, con ventana de compatibilidad en el loader?».
3. «automático» — modo de ejecución SDD.

**Qué autoriza:** (A) la clave nueva `createOnly` con la semántica A ya diagnosticada; (B) el rename `readonly` → `readOnly` en YAML, gramática JSON Schema y lógica, con ventana de compatibilidad.

### Hallazgo nuevo de esta sesión: la ventana de compatibilidad va en DOS sitios

La ventana solo en el loader del CLI NO basta. La clave viaja más lejos que el YAML: el CLI emite `readonly: true` dentro de cada `*.field-schema.ts`, y el runtime de `core-back` lee `field.readonly` (`sanitize-record.function.ts:86`). Si `core-back` leyera solo `readOnly`, todo proyecto sin regenerar conserva `readonly: true` en sus ficheros y la guarda deja de dispararse SIN ERROR: el campo se vuelve escribible en silencio. Por eso la ventana debe existir en el loader del CLI Y en el runtime de `core-back`. En este repo son 7 `*.field-schema.ts` generados; fuera, todos.

### Superficie medida del rename

| Superficie | Ocurrencias |
| --- | --- |
| CLI, accesos a la propiedad (`.readonly`) | 9 |
| core-back, runtime (`field.readonly`) | 1 |
| YAMLs de este repo | 33 |
| `*.field-schema.ts` ya generados en backend | 7 |

Ruido de búsqueda que justifica el rename: 705 declaraciones del modificador `readonly` de TypeScript en el CLI contra 9 accesos reales a la propiedad.

### Razones del rename a `readOnly`

1. `aurora-2.0.json` es un JSON Schema, y JSON Schema define la palabra clave como `readOnly` (igual que OpenAPI y el DOM). La grafía actual es la excepción contra el estándar.
2. Toda clave multipalabra de la gramática es camelCase: `maxLength`, `autoIncrement`, `defaultValue`, `primaryKey`.
3. Higiene de búsqueda (ver ruido arriba).

## Evidencia de los criterios de aceptacion (2026-09-14, rama task/T-27)

- **AC #2 (mecanismos existentes, uno a uno):** tabla mecanismo por mecanismo en `openspec/changes/add-create-only-property-semantics/design.md` D1 (linea 76; tabla en la 81). Ningun mecanismo existente cubre la necesidad.
- **AC #3 (esquema declarativo):** propiedad `createOnly` en `packages/cli/src/generator/domain/model.ts:213`; validacion de carga en `validateAndNormalizePropertyFlags` (`schema-loader.ts:217`), siete reglas con recursion a pivots; spec `specs/create-only-property-semantics/spec.md`. Gramatica oficial: PR avvale/aurora-json-schema#3.
- **AC #4 (bloqueo en formulario Y guarda en update, sin codigo a mano):** el handler de update generado declara `@ApplySchema({ schema, operation: "update" })` (`update-by-id.handler.ts.eta:60`); el runtime rechaza con 400 (`sanitize-record.function.ts:238`); el formulario generado deshabilita el control y quita la clave del payload en transporte de update (`__module_name__-form.component.ts.eta:490` y `:543`). Tests: `test/codegen/backend/create-only-update-handler-decorator.test.ts`, `test/codegen/frontend/create-only-field-form.test.ts`, `sanitize-record.function.spec.ts`.
- **AC #5 (iam/account):** convivencia, sin migracion: `design.md` D9 (linea 235) y la tabla de convivencia en `.claude/skills/catalyst-schema/types-reference.md:145`.
- **AC #6 (que va y que NO va):** seccion Property flags en `types-reference.md:87`, con Que NO va en `createOnly` en la linea 128; contrato de runtime en `packages/core-back/src/modules/type-handlers/TYPE-HANDLERS.md`.

**Definition of Done:** `pnpm cli:test` 2728 en verde y `pnpm core:test` 933 en verde sobre el arbol fusionado con main; Prettier y `pnpm hr:lint-barrels` limpios sobre el diff. Queda el DoD #4 (PR).

**Version publicada:** `@aurorajs.dev/core-back@2.4.0` ya se publico desde main (commit `1ff0c7be5`) sin esta funcionalidad, y npm no permite republicar. La funcionalidad sale como `core-back@2.5.0`; publicarla es un paso de release del usuario.

PR abierta: avvale/aurora-catalyst#191 (rama task/T-27). La tarea queda en In Progress hasta el merge: el barrido de PRs mergeadas del reconciliador la cierra por el nombre de la rama. No marcar Done a mano.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #191
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 11:30
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
