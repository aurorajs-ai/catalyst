---
id: T-441
title: >-
  El asistente conoce cómo se llega a cada pantalla por los menús de la
  aplicación
status: In Progress
assignee: []
created_date: '2026-11-23T09:47:00Z'
updated_date: '2026-11-23T23:15:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
milestone: m-34
dependencies: []
references:
  - T-433.2
priority: medium
type: feature
ordinal: 315001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el asistente sabe en qué pantalla está una respuesta (`screen`, `route`), pero no cómo llegar a ella. A «¿cómo creo una cuenta de servicio?» contesta «en Cuentas» sin decir que está en el navbar › IAM › Cuentas. Y la navegación no es un solo menú: navbar (con sus apartados proyecto y plataforma), menú del perfil, selector de idioma y menús propios de pantallas no estandarizadas.

Evidencia: T-433.2, 12.2 (2026-11-23), pregunta por voz al asistente. El capítulo `cliter/iam/manual/es/account.md` dice «Abre **Accounts** en el menú **IAM**» solo en la sección «Consultar las cuentas»; el buscador envía la sección «Crear una cuenta», y `tools-assistant-build-model-messages.function.ts:51-55` no pasa ningún dato de navegación. Además el manual nombra «Accounts» donde el menú en español muestra «Cuentas» (por comprobar).

Hecho cuando: cualquier sección enviada al modelo lleva el camino para llegar a su pantalla, con un mecanismo flexible que cubra los menús estandarizados y los propios de una pantalla, y el asistente lo usa en su respuesta. El diseño (dónde se declara o de dónde se lee ese contexto) se decide en SDD.

Test command: pnpm --filter aurora-back test src/@app/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada sección del manual enviada al modelo lleva el camino de navegación de su pantalla, aunque la sección no lo mencione en su texto
- [ ] #2 El mecanismo cubre los menús estandarizados (navbar con proyecto y plataforma, menú del perfil, selector de idioma) y permite aportar el contexto de menús propios de pantallas no estandarizadas
- [ ] #3 Los nombres del camino coinciden con lo que el usuario ve en el idioma de la pregunta
- [ ] #4 Ante «¿cómo creo una cuenta de servicio?» el asistente indica el camino hasta Cuentas además de los pasos
- [ ] #5 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #6 Manual de tools revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #7 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Manual de tools revisado (catalyst-user-manual): actualizado tools — retiradas las líneas de menú escritas a mano de los 14 capítulos (es y en); el camino lo escribe la compilación.

Procesos y reglas de tools revisados: /processes:check — sin cambios (solo capítulos del manual en cliter/, ningún marcador process:/video: retirado; processes:validate y manual:compile en verde). /business-rules:check — sin cambios (BR-TOOLS-ASSISTANT-USAGE-001..009 coinciden por ruta; ninguna fija los atributos de una sección; navPath sale del manual compilado, no del cliente; br:validate 0 errores, 0 warnings).
<!-- SECTION:NOTES:END -->
