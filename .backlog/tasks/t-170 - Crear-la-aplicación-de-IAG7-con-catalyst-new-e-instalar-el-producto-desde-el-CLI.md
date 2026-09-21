---
id: T-170
title: >-
  Crear la aplicación de IAG7 con catalyst new e instalar el producto desde el
  CLI
status: To Do
assignee: []
created_date: '2026-09-18 21:31'
updated_date: '2026-09-20 20:48'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:infra'
milestone: m-21
dependencies:
  - T-143
  - T-149
  - T-151
  - T-153
  - T-154
  - T-157
  - T-159
  - T-165
  - T-168
  - T-169
  - T-176
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: chore
ordinal: 48001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: IAG7 no se entrega desde este monorepo. La estrategia del propietario (2026-09-18) es crear al final una aplicación nueva con catalyst new, instalar en ella los contextos de producto desde el CLI y pasar a mano el módulo @app/iag7. Es la pieza Setup del proyecto del PRD (16 h), colocada como último paso del desarrollo.
Evidencia: PRD IAG7 sección 5.2, Setup del proyecto (new + provision + IAM base); F17.
Hecho cuando: la aplicación de IAG7 existe en su propio repositorio, arranca con todos los contextos instalados por el CLI, con @app/iag7 copiado, y una factura de prueba recorre el flujo completo.

Test command: pnpm cli:test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El espejo del empaquetador está regenerado y lleva los contextos nuevos de producto: motor de reglas, máquina de estados y los cambios de tools, sap-integration y business-partner-portal
- [ ] #2 El espejo del empaquetador no lleva @app/iag7
- [ ] #3 catalyst new crea la aplicación y catalyst add instala cada contexto de producto, backend y frontend, sin pasos manuales no documentados
- [ ] #4 El módulo @app/iag7 se copia a mano a la aplicación y la lista de pasos queda escrita en su CONTEXT.md
- [ ] #5 La aplicación aprovisiona IAM base, migra la base de datos desde cero y arranca
- [ ] #6 Una factura de prueba recorre ingesta, extracción, reglas, envío simulado y archivado en la aplicación nueva
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-20 20:48
---
Se añade la dependencia de T-176: el criterio 3 de esta tarea exige que catalyst new funcione sin pasos manuales, y hoy un backend creado con catalyst new no compila (158 errores de nest build, medido el 2026-09-20 en T-174).
---
<!-- COMMENTS:END -->
