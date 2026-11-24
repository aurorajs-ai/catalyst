---
id: T-177
title: >-
  Crear el tipo de propiedad encrypted: valor cifrado en la base de datos y
  oculto en la API
status: Done
assignee: []
created_date: '2026-09-21 07:29'
updated_date: '2026-09-21 14:06'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:framework'
milestone: m-14
dependencies: []
references:
  - T-129
priority: high
type: feature
ordinal: 54001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: ningún tipo de propiedad del YAML guarda un valor reversible y cifrado. password aplica un hash y no se recupera; secret oculta el valor en la API pero lo persiste en claro; key-value cifra, pero es configuración global y no datos de un registro. T-129 necesita guardar las credenciales del buzón de cada sociedad en legal_entity, y el PRD ACME (F13) las pide cifradas.
Evidencia: packages/core-back/src/modules/type-handlers/handlers/ tiene 19 tipos y ninguno cifra. secret.type-handler.ts no tiene sanitize (persiste verbatim, BR-IAM-USER-001). Cambiar secret se midió y se descartó el 2026-09-21: OAuth busca los tokens por valor (o-auth-revoke-token.service.ts:43, o-auth-create-token-refresh.service.ts:147) y Crypt.encryptWithAuroraPublicKey no es determinista. Plantilla del trabajo: openspec/changes/archive/2026-07-26-add-secret-property-type.
Hecho cuando: un YAML declara type: encrypted, el valor llega cifrado a la base de datos, ninguna lectura de la API lo devuelve y un flujo interno lo descifra por repositorio.

Modo framework: toca packages/core-back y packages/cli. El repositorio aurora-json-schema (fuera de este) recibe el valor nuevo en la lista de tipos.

Test command: pnpm --filter @aurorajs.dev/core-back test -- type-handlers

Files to touch:
- packages/core-back/src/modules/type-handlers/
- packages/core-back/src/
- packages/cli/src/generator/
- packages/cli/test/
- .claude/skills/catalyst-schema/
- backend/.claude/skills/catalyst-field-schema/
- blueprint/harness-rules/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El tipo encrypted existe en core-back y está registrado en el mapper de tipos: sanitize cifra con Crypt.encryptWithAuroraPublicKey y format devuelve undefined
- [x] #2 Un test escribe un valor, lee la columna por repositorio, comprueba que no es el texto original y lo recupera con Crypt.decryptWithAuroraPrivateKey
- [x] #3 El guard de propiedades enmascaradas rechaza encrypted en where, order y aggregation, igual que secret
- [x] #4 El generador omite encrypted de los fragments GraphQL y de las columnas, y el formulario emite un input de solo escritura, como password
- [x] #5 Un update que no envía el campo deja el valor cifrado byte-idéntico: ni lo borra ni lo cifra dos veces
- [ ] #6 aurora-json-schema admite encrypted en la lista de tipos y la versión que lo lleva está publicada
- [x] #7 El tipo está documentado en la referencia de tipos de catalyst-schema y en catalyst-field-schema, y el registro de skills está regenerado
- [x] #8 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Evidencia de los criterios (rama task/T-177, cambio OpenSpec add-encrypted-property-type)

- #1: packages/core-back/src/modules/type-handlers/handlers/encrypted.type-handler.ts, registrado en shared/type-handler.mapper.ts. Test: handlers/encrypted.type-handler.spec.ts. Suite de core-back: 1042 tests en verde; pnpm core:build compila.
- #2: packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-catalyst.repository.encrypted-round-trip.spec.ts, test de creación: el valor insertado no es el texto original y Crypt.decryptWithAuroraPrivateKey lo recupera. Falla con sanitize anulado (mutación comprobada).
- #3: masked-properties/masked-property-registry.ts (MASKED_PROPERTY_TYPES incluye encrypted). Test: masked-property-query.guard.spec.ts, cinco casos (where, order, aggregation, groupBy y el mismo 403 que secret).
- #4: packages/cli/src/generator/domain/property-predicates.ts (isMaskedReadProperty), partials/fields/encrypted-field.eta. Tests: encrypted-property-omission.test.ts y encrypted-field-form.test.ts. El formulario generado compila con el tsconfig real del frontend (TS4111: 4 errores antes del arreglo, 0 después).
- #5: el mismo spec de ida y vuelta: un update sin el campo no lo lleva en el SET, y un update con un valor nuevo lo cifra exactamente una vez. Ambos fallan con su mutación.
- #6: pendiente. PR de aurora-json-schema abierta; la publicación en SchemaStore sigue al merge.
- #7: .claude/skills/catalyst-schema/types-reference.md y SKILL.md, backend/.claude/skills/catalyst-field-schema/ (referencia y recuento de handlers), REGISTRY.md regenerado, espejo del andamiaje regenerado (pnpm test:packager 257/257).
- #8: /security-review en contexto fresco: sin hallazgos. judgment-day con dos jueces: APROBADO tras una ronda (BLOCKER de compilación TS4111, aviso del asterisco en edición y el payload duplicado, arreglados). /code-review high: sin hallazgos.

Criterio 6: queda sin marcar por decisión del propietario (2026-09-21). La gramática ya admite encrypted (avvale/aurora-json-schema#5, en main); la publicación en SchemaStore pasa a T-178. PR a main: https://github.com/avvale/aurora-catalyst/pull/273

## Registro de ejecución

- **Modo:** supervisada — toca packages/core-back y packages/cli, que el despachador nunca ejecuta
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** red
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #273
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-21 14:06
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
