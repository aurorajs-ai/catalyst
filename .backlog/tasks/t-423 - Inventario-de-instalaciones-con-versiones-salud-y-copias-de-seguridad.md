---
id: T-423
title: Inventario de instalaciones con versiones, salud y copias de seguridad
status: To Do
assignee: []
created_date: '2026-11-19T09:50:00Z'
updated_date: '2026-12-28T11:41:14Z'
field_updated_at:
  labels: '2026-12-28T11:41:14.434Z'
labels:
  - tier:complex
  - path:sdd
  - mode:supervised
  - bc:cli
milestone: m-33
dependencies: []
references:
  - T-414
priority: medium
type: spike
ordinal: 295001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: no hay una vista de qué versión del monorepo y de los paquetes corre cada instalación, ni de su salud y sus copias de seguridad. Previsión: unas 10 instalaciones en 12 meses, algunas offline.

Evidencia: fuentes medidas el 2026-11-17 (T-414): `/api/health` devuelve `version`; `aurora.lock.yaml` guarda `cliVersion` y los paquetes. Ya existe `catalyst backup list|run|restore` (Coolify). Fase 1 propuesta por el responsable: registro YAML en un repositorio privado + script que cruza `/api/health` y `aurora.lock.yaml`.

Hecho cuando: el alcance de la plataforma está decidido y el inventario lee las versiones de las instalaciones registradas.

Test command: pnpm --dir packages/cli test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Inventario de instalaciones: registro (online, y offline con alta manual) y lectura de versiones vía /api/health y aurora.lock.yaml (traído del criterio 5 de T-414)
- [ ] #2 Alcance de la plataforma decidido para unas 10 instalaciones: salud del sistema y copias de seguridad (solo online), contrastado con lo que ya dan Coolify y catalyst backup (traído del criterio 6 de T-414)
- [ ] #3 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #4 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
