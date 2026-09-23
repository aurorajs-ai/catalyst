---
id: T-179
title: Añadir el tipo ENCRYPTED a los campos personalizados
status: In Progress
assignee: []
created_date: '2026-09-21 17:23'
updated_date: '2026-09-23 16:50'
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
Problema: los tipos de custom-field-definition son TEXT, NUMBER, DATE, BOOLEAN, SELECT y MULTISELECT. Un campo personalizado no puede guardar una credencial: iría en claro en la tabla de valores y saldría por la API en customFieldValues. IAG7 guarda la configuración SFTP de cada sociedad como campos personalizados de legal-entity (decisión del propietario del 2026-09-21, T-168), y esa configuración incluye una contraseña.
Evidencia: cliter/tools/custom-field-definition.aurora.yaml, enum type; el tipo de propiedad encrypted ya existe en core-back y en el CLI (T-177).
Hecho cuando: una definición ENCRYPTED guarda su valor cifrado en la tabla satélite, ninguna lectura de la API lo devuelve, el formulario de captura lo pide como campo de solo escritura, y el código de servidor lo descifra por repositorio.

Modo framework: toca el contexto tools y las plantillas de packages/cli que generan la tabla satélite de hasCustomFields.

Test command: pnpm cli:test

Files to touch:
- cliter/tools/custom-field-definition.aurora.yaml
- backend/src/@app/tools/
- backend/src/@bridges/tools/custom-field/
- packages/cli/src/templates/
- packages/cli/src/generator/
- frontend/src/app/domains/admin/apps/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 ENCRYPTED es un tipo válido de custom-field-definition y su valor se guarda con el tipo encrypted: cifrado en reposo y recuperable en servidor
- [ ] #2 Ninguna lectura de la API devuelve el valor de un campo ENCRYPTED, tampoco customFieldValues, y el guard rechaza filtrar u ordenar por él
- [ ] #3 El formulario de captura de campos personalizados pide un campo ENCRYPTED como input de solo escritura, y vacío al editar conserva el valor guardado
- [ ] #4 Un test escribe un valor ENCRYPTED, lo lee por repositorio, comprueba que no es el texto original y lo recupera con Crypt.decryptWithAuroraPrivateKey
- [ ] #5 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
