---
id: T-351
title: >-
  Experimento: vía directa con plan para las tareas de solución, frente a SDD y
  a la vía directa sin plan
status: To Do
assignee: []
created_date: '2026-11-02T09:19:00Z'
updated_date: '2026-11-11T12:14:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:harness
dependencies: []
documentation:
  - >-
    .backlog/docs/doc-14 -
    Protocolo-del-experimento-vía-directa-con-plan-para-soluciones.md
  - .backlog/docs/doc-10 - Línea-base-de-estadísticas-del-harness.md
priority: medium
type: spike
ordinal: 222001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: SDD cuesta ~10 veces más lectura que la vía directa y no hay datos de que mejore la calidad. Ninguna Complex se ha hecho sin SDD, así que falta el grupo de control.
Evidencia: doc-10 (~770 frente a ~8.900 palabras por unidad de trabajo); arreglos tras el merge 2 % SDD frente a 4,5 % directa, con tiers distintos. En tools, reglas y CONTEXT.md cubren 33 de 39 requisitos de dominio de sus specs; 17 de los 19 huecos son reglas sin escribir (medición del 2026-11-02).
Hecho cuando: doc-10 tiene la comparación de las tres vías con una recomendación. Las tareas del experimento siguen doc-14; el framework y el harness siguen con SDD.

Files to touch: .backlog/docs/doc-10 - Línea-base-de-estadísticas-del-harness.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Medición base del histórico con el método de doc-14 (arreglos tras el merge contados a posteriori, rondas de judgment-day, hallazgos graves, tiempo de ciclo), por tier y por vía
- [ ] #2 Las 10 tareas de solución del experimento siguen doc-14 y están medidas con el mismo método
- [ ] #3 En cada Complex del experimento, la comprobación de cobertura dice dónde quedó cada requisito de dominio (regla, proceso, CONTEXT.md o ninguno); framework y operación del desarrollador quedan fuera
- [ ] #4 En cada tarea del experimento, el juez de conformidad verificó que cada criterio de dominio tiene su regla o su sección de CONTEXT.md en el PR
- [ ] #5 doc-10 tiene una sección nueva con fecha que compara las tres vías y recomienda: mantener SDD, adoptar la vía nueva para soluciones o ampliar la medición
- [ ] #6 Si la recomendación es la vía nueva, existe una tarea de seguimiento que cambia la tabla de triaje de CLAUDE.md y la skill catalyst-backlog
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
Criterio 1 (línea base): doc-10, sección «Medición del 2026-11-02 — calidad por vía», commit en task/T-351, PR #611 en borrador. Script en doc-10 § Método «Calidad por vía (T-351)». Cifra a igualar o batir: solución Complex por SDD 0,32 arreglos por 1.000 líneas escritas a mano; solución Medium directa 0,61. El PR #611 se fusiona solo al final: al fusionarlo, el reconciliador pasa T-351 a Done.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-03T09:51:00Z

---

In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-351/, y con updated_date de hace 24.2h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.

---

created: 2026-11-11T12:14:00Z

---

Desbloqueo (2026-11-11): el bloqueo era un In Progress huérfano, no un problema del experimento. Las 10 tareas de solución ya están hechas (T-353 a T-374), pero la ventana de 4 semanas de arreglos tras el merge cierra hacia el 2026-12-08 (último merge de las 10: T-369, 2026-11-10). Retomar en esa fecha. Al medir, recuperar del PR la comprobación de cobertura y los hallazgos graves por ronda de T-374 y T-375, que no están anotados en la tarea.

---
<!-- COMMENTS:END -->
