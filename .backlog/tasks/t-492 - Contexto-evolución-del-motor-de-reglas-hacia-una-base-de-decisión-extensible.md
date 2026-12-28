---
id: T-492
title: 'Contexto: evolución del motor de reglas hacia una base de decisión extensible'
status: To Do
assignee: []
created_date: '2026-12-13T16:50:01Z'
updated_date: '2026-12-28T11:41:15Z'
field_updated_at:
  labels: '2026-12-28T11:41:15.161Z'
labels:
  - tier:complex
  - path:sdd
  - mode:supervised
  - bc:automation
milestone: m-38
dependencies: []
documentation:
  - >-
    .backlog/docs/doc-19 -
    Motor-de-reglas-estado-actual-objetivo-y-piezas-de-evolución.md
  - .backlog/docs/doc-18 - Capa-ontológica-objetos-reglas-acciones-y-procesos.md
priority: low
type: enhancement
ordinal: 365001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el motor de reglas (`automation`) ejecuta las acciones de cada regla antes de evaluar la siguiente (BR-AUTOMATION-RULES-ENGINE-002). Esto impide crecer hacia decisión pura, simulador, conflictos y agentes sin rehacerlo.
Evidencia: mapa completo en doc-19 (estado medido, piezas P1–P4, A–H, dependencias). Medición 2026-12-13: 0 dependencias reales del encadenamiento en acme local y development (dev).
Hecho cuando: cada pieza de doc-19 está fusionada o descartada con motivo.

Tarea de CONTEXTO: no se encola ni se trabaja. De ella salen las tareas de cada pieza (sin -p, cada una con PR a main), solo cuando una necesidad la pida. Al fusionar una pieza: marcar su criterio aquí y actualizar doc-19 §2 y §4.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 P1 — Separar evaluación y efectos (pasos); cambia BR-002: tarea <id> fusionada | descartada <motivo>
- [x] #2 P2 — Registro de decisión con instantánea de hechos y referencia al contenido de la tabla: tarea <id> | descartada
- [ ] #3 P3 — Operadores de comparación y rango para NUMBER: tarea <id> | descartada
- [ ] #4 P4 — Análisis de conflictos al guardar una tabla (depende de P1): tarea <id> | descartada
- [ ] #5 A — Decisión pura con columnas de salida (depende de P1): tarea <id> | descartada
- [ ] #6 B — Lenguaje de expresiones (depende de P3): tarea <id> | descartada
- [ ] #7 C — Composición de decisiones (depende de A): tarea <id> | descartada
- [ ] #8 D — Políticas de acierto: tarea <id> | descartada
- [ ] #9 E — Versiones de las tablas: tarea <id> | descartada
- [ ] #10 F — Simulador y casos de prueba (depende de P1 y A): tarea <id> | descartada
- [ ] #11 G1 — Un agente llama al motor como herramienta (depende de A y de la acción ejecutable de doc-18): tarea <id> | descartada
- [ ] #12 G2 — El motor llama a un agente como paso, con umbral y revisión humana (depende de P2): tarea <id> | descartada
- [ ] #13 H — Vocabulario del motor unido a module.yaml y actions.yaml (doc-18): tarea <id> | descartada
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
2026-12-13: P1 sacada a T-493 (To Do).

P1: T-493 fusionada (PR #852, 2026-12-13).

2026-12-14: P2 sacada a T-494 (To Do).

P2: T-494 fusionada (PR #854, 2026-12-14).
<!-- SECTION:NOTES:END -->
