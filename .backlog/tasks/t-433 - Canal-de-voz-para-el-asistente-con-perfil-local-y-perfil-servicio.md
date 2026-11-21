---
id: T-433
title: Canal de voz para el asistente con perfil local y perfil servicio
status: In Progress
assignee: []
created_date: '2026-11-21T23:13:00Z'
updated_date: '2026-11-21T23:19:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
milestone: m-34
dependencies: []
references:
  - T-408
documentation:
  - >-
    .backlog/docs/doc-16 -
    PRD-—-Canal-de-voz-del-asistente-perfil-local-y-perfil-servicio.md
priority: medium
type: feature
ordinal: 305001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el asistente de tools solo funciona por texto. Se quiere un canal de voz con puertos y adaptadores, elegible por configuración y por pieza: perfil local (sin internet) y perfil servicio (ElevenLabs + Claude).

Evidencia: requisitos completos en el PRD (doc-16). Choques medidos con el código el 2026-11-22: el repo no tiene NATS ni microservicios (un único backend NestJS); el frontend es Angular 22, no 21; los componentes son Spartan, no `au-*`. Se resuelven con el usuario en `/openspec-explore`.

Hecho cuando: el change de OpenSpec está diseñado con el plan por fases aprobado, y las fases están creadas como subtareas de esta tarea.

Test command: pnpm --filter aurora-back test src/@app/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Plan por fases aprobado por el usuario en /openspec-explore, con ficheros, dependencias nuevas y su licencia, riesgos y forma de prueba de cada fase
- [ ] #2 APIs, SDKs, modelos y licencias de ElevenLabs, Anthropic, vad-web, openWakeWord, whisper.cpp/mlx-whisper, SpeechBrain y sherpa-onnx verificados en su documentación actual
- [ ] #3 Choques del PRD con el código (NATS, Angular 21, componentes au-*) decididos por el usuario y registrados en el design.md
- [ ] #4 Cada fase creada como subtarea de esta tarea, en el hito m-34
- [ ] #5 Ninguna operación con efectos se ejecuta por voz sin la confirmación programática existente
- [ ] #6 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #7 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #9 La sesión de voz se abre y se cierra manualmente desde el asistente, replicando el modelo de Claude Desktop para Mac (verificado en su documentación actual), además de con la palabra de activación
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
