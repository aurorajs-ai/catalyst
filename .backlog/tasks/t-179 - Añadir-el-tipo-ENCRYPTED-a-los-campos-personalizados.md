---
id: T-179
title: Añadir el tipo ENCRYPTED a los campos personalizados
status: Done
assignee: []
created_date: '2026-09-21 17:23'
updated_date: '2026-09-24 06:03'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:tools'
milestone: m-23
dependencies:
  - T-163
  - T-184
references:
  - T-177
  - T-168
priority: high
type: feature
ordinal: 56001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los tipos de custom-field-definition son TEXT, NUMBER, DATE, BOOLEAN, SELECT y MULTISELECT. Un campo personalizado no puede guardar una credencial: iría en claro en la tabla de valores y saldría por la API en customFieldValues. ACME guarda la configuración SFTP de cada sociedad como campos personalizados de legal-entity (decisión del propietario del 2026-09-21, T-168), y esa configuración incluye una contraseña.
Evidencia: blueprint/tools/custom-field-definition.aurora.yaml, enum type; el tipo de propiedad encrypted ya existe en core-back y en el CLI (T-177).
Hecho cuando: una definición ENCRYPTED guarda su valor cifrado en la tabla satélite, ninguna lectura de la API lo devuelve, el formulario de captura lo pide como campo de solo escritura, y el código de servidor lo descifra por repositorio.

Modo framework: toca el contexto tools y las plantillas de packages/cli que generan la tabla satélite de hasCustomFields.

Test command: pnpm cli:test

Files to touch:
- blueprint/tools/custom-field-definition.aurora.yaml
- backend/src/@app/tools/
- backend/src/@bridges/tools/custom-field/
- packages/cli/src/templates/
- packages/cli/src/generator/
- frontend/src/app/domains/admin/apps/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 ENCRYPTED es un tipo válido de custom-field-definition y su valor se guarda con el tipo encrypted: cifrado en reposo y recuperable en servidor
- [x] #2 Ninguna lectura de la API devuelve el valor de un campo ENCRYPTED, tampoco customFieldValues, y el guard rechaza filtrar u ordenar por él
- [x] #3 El formulario de captura de campos personalizados pide un campo ENCRYPTED como input de solo escritura, y vacío al editar conserva el valor guardado
- [x] #4 Un test escribe un valor ENCRYPTED, lo lee por repositorio, comprueba que no es el texto original y lo recupera con Crypt.decryptWithAuroraPrivateKey
- [x] #5 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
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
Evidencia de los criterios (rama task/T-179, cambio OpenSpec add-encrypted-custom-field-type):
- AC1: ENCRYPTED en el enum de blueprint/tools/custom-field-definition.aurora.yaml; columna valueEncrypted de tipo encrypted en getCustomFieldValueProperties (packages/cli/src/generator/domain/custom-field-value.ts); routeValue cifra una vez con Crypt.encryptWithAuroraPublicKey. Migración 20260923203342_add-custom-field-value-encrypted. Tests: custom-field-value-properties.test.ts, custom-field-value-service-template.test.ts y el e2e de ida y vuelta.
- AC2: el FieldSchema de la tabla satélite tipa valueEncrypted como encrypted: @Format lo enmascara en GraphQL y REST (find, find-by-id, get, paginate) del padre y del hijo, y el guard rechaza where, order y aggregation sobre customFieldValues.valueEncrypted (403). El fragment nunca lo selecciona. e2e custom-field-capability.e2e-spec.ts, con pruebas por mutación del FieldSchema del padre y del hijo.
- AC3: aurora-password-input sin semilla y con aria-required; vacío o solo espacios al editar no se envía y conserva el valor; un obligatorio ENCRYPTED se da por cumplido con la fila guardada (persistedDefinitionIds). Specs de build-custom-field-submission, custom-field-capture-entry-schema y el componente.
- AC4: e2e escribe 's3cr3t-Pa55', lee la fila por repositorio, comprueba que no es el texto original y lo recupera con Crypt.decryptWithAuroraPrivateKey (padre e hijo); la mutación que guarda en claro lo pone en rojo.
- AC5: /security-review en contexto limpio, sin hallazgos HIGH ni MEDIUM.
Decisiones del propietario durante la verificación: type de custom-field-definition pasa a createOnly (inmutable tras la creación; regla nueva en la propuesta; e2e GraphQL y REST, el REST con prueba por mutación); ENCRYPTED sin columna en el listado.
Verificación: conformidad con la spec en contexto limpio, dos jueces ciegos, /code-review high y dos rejuicios (APPROVED). pnpm cli:test 3374 passing; frontend verde; ng build limpio; e2e del fixture 65/65; packager 264/264.
Hallazgo fuera de alcance, medido: en el listado del hijo del fixture, ordenar por parent.name genera SQL roto (order by vacío) y buscar por parent.name da Unknown relational filter field "name". Viene de T-183, no de este cambio.

PR abierto: https://github.com/avvale/aurora-catalyst/pull/297

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised; superficie de seguridad (cifrado y datos enmascarados) y decisiones del propietario durante la verificación
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day, code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 5 — tipo: otra (orden frente a T-184, borrado de datos T184 en la base compartida, autorización de la migración, obligatorio por fila guardada, inmutabilidad de type)
- **Fallos de entorno:** cuota
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #297
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-24 06:03
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
