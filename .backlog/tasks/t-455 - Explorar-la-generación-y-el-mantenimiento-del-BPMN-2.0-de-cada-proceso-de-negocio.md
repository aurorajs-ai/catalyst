---
id: T-455
title: >-
  Explorar la generación y el mantenimiento del BPMN 2.0 de cada proceso de
  negocio
status: To Do
assignee: []
created_date: '2026-11-27T17:23:27Z'
updated_date: '2026-12-28T11:41:15Z'
field_updated_at:
  labels: '2026-12-28T11:41:15.056Z'
labels:
  - tier:complex
  - path:sdd
  - mode:supervised
  - bc:harness
dependencies: []
references:
  - (proyecto instalado) (tarea T-4)
priority: low
type: spike
ordinal: 329001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el cliente de acme quiere el BPMN 2.0 de cada proceso de negocio para validarlo con negocio y usarlo como plano antes de implementar procesos nuevos. Hoy no hay forma repetible de producirlo ni de mantenerlo al día, como sí la hay para el manual (skill + comando + criterio al cerrar cada tarea con bc:). La capacidad debe vivir en el framework para llegar a todas las aplicaciones, igual que catalyst-user-manual.

Evidencia (acme, T-4 del proyecto acme-business-partner-portal, medido 2026-11-27): un sub-agente generó a mano el BPMN de business-partner-portal.review-supplier-invoice desde 129 reglas en ~12 min y ~227.000 tokens (110 nodos, 113 flujos, 51 reglas citadas). El diagrama destapó 10 huecos o contradicciones del catálogo (p. ej. CONTEXT.md permite una transición que una regla activa rechaza con 409; una acción ofrecida no tiene efecto definido). processes.yaml declara pantallas e ids de reglas, no transiciones: el flujo solo existe en la prosa de las reglas, así que hoy no cabe un generador determinista. Una IA que regenera el diagrama lo produce distinto cada vez y el diff no se lee: drift entre BPMN y reglas.

Hecho cuando: la exploración responde las cinco preguntas de los criterios y el responsable aprueba o rechaza la recomendación presentada con los cinco pasos del Architectural Artifact Gate. Solo exploración; no se construye nada en esta tarea.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Fuente de verdad del flujo decidida (prosa de reglas, processes.yaml ampliado con transiciones, el propio .bpmn u otra), con pros y contras de cada opción
- [ ] #2 Modelo de generación decidido (IA bajo demanda, generador determinista o edición manual verificada contra las reglas) y mecanismo concreto que evita el drift entre BPMN y reglas
- [ ] #3 Herramientas del mundo SAP que ejecutan BPMN y permiten pruebas sobre los nodos del diagrama evaluadas: qué ofrecen, encaje con NestJS y PostgreSQL y coste; cada nombre verificado en una fuente, ninguno dado por bueno sin comprobarlo
- [ ] #4 Medido si /business-rules:audit detecta los 10 huecos que destapó el BPMN de acme; si no, propuesta de cómo cubrirlo
- [ ] #5 Recomendación presentada con los cinco pasos del Architectural Artifact Gate y aprobada o rechazada por el responsable
- [ ] #6 Procesos y reglas de negocio de `harness` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #7 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
