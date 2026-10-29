---
id: T-340
title: Grabación automática de los vídeos del manual desde pasos declarados (fase 3)
status: In Progress
assignee: []
created_date: '2026-10-29T21:15:00Z'
updated_date: '2026-10-29T21:17:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:manual
milestone: m-30
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/580
documentation:
  - openspec/changes/add-in-app-user-manual/proposal.md
  - openspec/changes/add-in-app-user-manual/design.md
priority: medium
type: feature
ordinal: 209001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los capítulos del manual declaran vídeos que nadie graba. Grabarlos a mano no escala y se desfasan con cada cambio de pantalla.
Evidencia: cliter/tools/manual/es/key-value.md:33 solo tiene el marcador <!-- video: crear-una-clave-valor --> y nunca tuvo vídeo.
Hecho cuando: un script graba cada vídeo desde su fichero de pasos contra una base vacía, el compile sustituye el marcador por el vídeo y /manual:write y /manual:release lo ejecutan.

Cambio OpenSpec: openspec/changes/add-in-app-user-manual (grupo 11 de tasks.md, diseño D12). Consentimiento de artefactos ya dado: dependencia playwright con Chromium, ffmpeg en la máquina que graba, scripts/manual/record.ts y pnpm manual:record, formato del fichero de pasos y cambio de contrato de compile.

Test command: pnpm test:manual

Files to touch:
- package.json
- pnpm-lock.yaml
- .gitignore
- scripts/manual/
- cliter/tools/manual/
- .claude/skills/catalyst-user-manual/SKILL.md
- .claude/commands/manual/
- .claude/skills/REGISTRY.md
- openspec/changes/add-in-app-user-manual/tasks.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El fichero de pasos cliter/<bc>/manual/<lang>/videos/<slug>.yaml declara route, setup y steps (click, fill, select, expect por rol y etiqueta visible); un tipo de paso desconocido falla y nombra el fichero
- [ ] #2 pnpm manual:record <bc> [<lang>] graba cada vídeo en MP4 H.264 en cliter/<bc>/manual/media/<slug>.mp4, con una base vacía y un backend propio por vídeo y el setup fuera del vídeo
- [ ] #3 Un paso que falla detiene la grabación y nombra el vídeo y el paso
- [ ] #4 El compile cambia cada marcador por su <video autoplay muted loop playsinline>, copia el MP4 a frontend/public/manual/<bc>/ (en git-ignore) y falla si falta el MP4 o si un fichero de pasos no tiene marcador
- [ ] #5 El vídeo crear-una-clave-valor muestra solo datos de demostración y se reproduce en el panel de ayuda de /tools/key-value
- [ ] #6 La skill catalyst-user-manual, /manual:write, /manual:release y scripts/manual/README.md describen el ciclo de grabación; REGISTRY.md y el espejo del packager están al día
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
