---
id: T-436
title: Métricas del canal de voz y batería comparativa en español
status: To Do
assignee: []
created_date: '2026-11-22T08:28:00Z'
updated_date: '2026-12-28T11:41:14Z'
field_updated_at:
  labels: '2026-12-28T11:41:14.849Z'
labels:
  - tier:medium
  - path:sdd
  - mode:supervised
  - bc:tools
milestone: m-34
dependencies:
  - T-433.2
references:
  - T-433
priority: medium
type: feature
ordinal: 310001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el canal de voz (T-433) no mide latencia ni consumo. Sin medidas no se puede comparar el perfil local con el perfil servicio ni estimar el coste de un piloto.

Alcance: latencia por etapa (STT, modelo, TTS), minutos de audio, caracteres sintetizados, y la batería comparativa de audio en español entre perfiles. Se propone una vez verificado el sistema (decisión del usuario, 2026-11-22).

Restricción: DEBE estar hecha antes del piloto con usuarios reales.

Test command: pnpm --filter aurora-back test src/@app/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Latencia por etapa, minutos de audio y caracteres sintetizados medidos en los dos perfiles
- [ ] #2 Batería comparativa de audio en español ejecutada sobre los dos perfiles
- [ ] #3 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #4 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #5 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
