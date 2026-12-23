---
id: T-351
title: >-
  Experimento: vía directa con plan para las tareas de solución, frente a SDD y
  a la vía directa sin plan
status: Done
assignee:
  - '@carlos'
created_date: '2026-11-02T09:19:00Z'
updated_date: '2026-12-23T08:05:14Z'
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
- [x] #2 Las 10 tareas de solución del experimento siguen doc-14 y están medidas con el mismo método
- [x] #3 En cada Complex del experimento, la comprobación de cobertura dice dónde quedó cada requisito de dominio (regla, proceso, CONTEXT.md o ninguno); framework y operación del desarrollador quedan fuera
- [x] #4 En cada tarea del experimento, el juez de conformidad verificó que cada criterio de dominio tiene su regla o su sección de CONTEXT.md en el PR
- [x] #5 doc-10 tiene una sección nueva con fecha que compara las tres vías y recomienda: mantener SDD, adoptar la vía nueva para soluciones o ampliar la medición
- [x] #6 Si la recomendación es la vía nueva, existe una tarea de seguimiento que cambia la tabla de triaje de CLAUDE.md y la skill catalyst-backlog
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
Criterio 1 (línea base): doc-10, sección «Medición del 2026-11-02 — calidad por vía», commit en task/T-351, PR #611 en borrador. Script en doc-10 § Método «Calidad por vía (T-351)». Cifra a igualar o batir: solución Complex por SDD 0,32 arreglos por 1.000 líneas escritas a mano; solución Medium directa 0,61. El PR #611 se fusiona solo al final: al fusionarlo, el reconciliador pasa T-351 a Done.

## Comparación A/B: T-391 (doc-14, PR #695) frente a T-392 (SDD, PR #696) — 2026-11-12

Mismo trabajo (doc-15: extracción de facturas con Claude en dos pasos y retirada de Azure) hecho por las dos vías desde la misma base (`41000d803`). Juicio ciego: un paquete anónimo por brazo, cuatro jueces (dos por brazo, modelo opus), cada juez ve un solo brazo; cada hallazgo grave verificado contra el código.

| Medida | T-391 (doc-14) | T-392 (SDD) |
| --- | --- | --- |
| CI | 8/8 | 8/8 |
| Ficheros revisables | 137 | 123 |
| Señales de complejidad en funciones tocadas | 12 (8 nuevas o peores) | 7 (2 nuevas o peores) |
| Sesión activa / reloj | ~2,24 h / 7,09 h | ~2,21 h / 7,79 h |
| Coste estimado (API equivalente) | 82–92 $ (sin el plan) | 88–97 $ |
| Preguntas al propietario | 3 | 2 |
| Rondas de judgment-day | 3 (+ `/code-review high` y `/security-review`) | 3 |
| Conformidad con doc-15 (16 puntos) | 13 presentes, 3 parciales | 15 presentes, 1 parcial |
| Documentación | catálogo de reglas actualizado en la PR | cambio OpenSpec de 1.645 líneas; 9 reglas pendientes de promote |

**Hallazgos graves verificados de T-392:** el paso 2 solo corrige los totales de cabecera y un guardado los vuelve a derivar de las líneas, así que la corrección no llega a SAP sin editar las líneas a mano; una factura dudosa cuyo paso 2 falla no se puede aceptar; un test e2e de «Aceptar revisión» no comprueba la llegada a `PROCESSING`.

**Hallazgos graves verificados de T-391:** la comprobación aritmética no ataba el valor escrito al resultado de la operación; Reprocesar volvía a pedir al modelo todo el perfil; la pantalla de revisión no mostraba la operación de cada acción.

**Decisión del propietario:** se fusiona #695 (los defectos de T-392 rompen el flujo; los de T-391 se corrigen dentro de su diseño). #695 corrigió sus tres huecos antes del merge, con tres rondas más de juez y un hallazgo de la revisión de seguridad automática (un campo repetido en la revisión). #696 se cerró sin fusionar; su rama `task/T-392` sigue en el remoto y T-392 sigue en `In Progress`.

**Límites:** la calidad de los tests no se comparó en profundidad; los hallazgos se verificaron leyendo código, no ejecutándolo; el coste de T-391 no incluye su plan ni la ronda de corrección posterior a la comparación.

Medición final (2026-11-24, T-426): la carpeta de declaraciones pasó a llamarse blueprint/ antes de cerrar las ventanas de 4 semanas. Los ficheros movidos a blueprint/ (reglas, procesos, *.module.yaml, CONTEXT.md, .locks) cambiaron de ruta: cuenta sus commits fix con la ruta anterior y con la nueva, o con git log --follow. El commit de la reescritura es refactor y no cuenta como arreglo; la cabecera @source de los generados no cambia rutas.

Criterio 2 (2026-12-09): doc-10, sección «Medición del 2026-12-09 — tareas del experimento», commit ba736cf59 en task/T-351 (PR #611). Las 10 con ventana cerrada: Medium 2,56 y Complex 0,78 arreglos por 1.000 líneas (línea base 0,61 y 0,32); muestra de 4 arreglos por grupo, no concluye. Control del mismo BC y periodo (informe fuera del repo): el histórico de business-partner-portal (0,64 Medium, 0,43 Complex SDD) iguala la línea base global, así que el BC no explica la diferencia; en noviembre todas las vías Medium salen altas (1,65 a 2,08), con celdas de 1 a 4 tareas. Pendiente para el criterio 5: repetir la comparación por BC, tier y vía después del 2026-12-22, cuando cierre la ventana de las 22 tareas posteriores que siguieron doc-14.

2026-12-21: tras sustituir el repositorio (T-517), la PR #7 del repositorio nuevo fusionó en main la rama task/T-351 (los 4 commits de doc-10: la línea base del criterio #1) y GitHub borró la rama. El propietario aceptó esa fusión. La PR #611 del repositorio archivado ya no aplica.

Aviso para quien la retome: el reconciliador pasa a Done una tarea In Progress si gh pr view task/T-351 devuelve una PR fusionada (maintenance.ts, paso 3; dispatch.ts isPrMerged). Sin una PR abierta desde task/T-351, esa consulta devuelve la #7 fusionada. Antes de pasar T-351 a In Progress, crea task/T-351 desde main y abre su PR en borrador.

Criterios 3 a 5 (2026-12-23): doc-10, sección «Medición del 2026-12-23 — comparación de las tres vías», PR #15 en borrador (rama task/T-351 creada de nuevo desde main).
- Criterio 3: comprobación de cobertura de las 5 Complex: 61 de 68 requisitos de dominio en una regla o en CONTEXT.md, 7 en ninguno (5 de T-367, 1 de T-368, 1 de T-369).
- Criterio 4: 35 de 36 criterios de dominio de las 10 tareas tienen sitio. Sin sitio: criterio 4 de T-367 (orden de la lista de facturas por el orden del estado). La verificación es posterior a los merges (tres jueces en contexto nuevo): antes del merge casi no se registró.
- Criterio 5: recomendación de doc-10: mantener SDD para las Complex de solución y la vía directa para las Medium, sin exigir el plan de doc-14.
Criterio 6: pendiente de que el propietario acepte la recomendación.

Criterio 6 (2026-12-23): no aplica, la recomendación no es la vía nueva. Decisión del propietario: la tabla de triaje no cambia. Medium: SDD recomendado y el propietario elige; la otra opción es la vía directa, sin plan. Si una Medium necesita un plan, eso justifica SDD. doc-14 deja de usarse.
Definition of Done: los puntos 1 y 2 no aplican; la tarea no declara comando de test y el diff solo toca doc-10 (Markdown del tablero). El documento no pasó una revisión independiente.

## Registro de ejecución

- **Modo:** supervisada — experimento de medición con decisión final del propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #15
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

created: 2026-12-09T08:43:07Z

---

In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-351/, y con updated_date de hace 24.0h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.

---

created: 2026-12-09T22:15:41Z

---

Pausa (2026-12-09): retomar después del 2026-12-22, cuando cierre la ventana de 28 días de las 22 tareas posteriores que siguieron doc-14. Entonces: repetir la medición con los scripts de doc-10 § Método («Tareas del experimento» y «Grupo de control del experimento»), comparar por BC, tier y vía, y escribir la sección del criterio 5. Worktree .claude/worktrees/T-351 y PR #611 en borrador se conservan.

---

created: 2026-12-23T08:05:14Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
