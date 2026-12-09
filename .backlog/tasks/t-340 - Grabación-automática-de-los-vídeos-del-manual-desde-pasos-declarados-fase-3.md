---
id: T-340
title: Grabación automática de los vídeos del manual desde pasos declarados (fase 3)
status: Done
assignee: []
created_date: '2026-10-29T21:15:00Z'
updated_date: '2026-10-29T23:12:00Z'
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
Evidencia: blueprint/tools/manual/es/key-value.md:33 solo tiene el marcador <!-- video: crear-una-clave-valor --> y nunca tuvo vídeo.
Hecho cuando: un script graba cada vídeo desde su fichero de pasos contra una base vacía, el compile sustituye el marcador por el vídeo y /manual:write y /manual:release lo ejecutan.

Cambio OpenSpec: openspec/changes/add-in-app-user-manual (grupo 11 de tasks.md, diseño D12). Consentimiento de artefactos ya dado: dependencia playwright con Chromium, ffmpeg en la máquina que graba, scripts/manual/record.ts y pnpm manual:record, formato del fichero de pasos y cambio de contrato de compile.

Test command: pnpm test:manual

Files to touch:
- package.json
- pnpm-lock.yaml
- .gitignore
- scripts/manual/
- blueprint/tools/manual/
- .claude/skills/catalyst-user-manual/SKILL.md
- .claude/commands/manual/
- .claude/skills/REGISTRY.md
- openspec/changes/add-in-app-user-manual/tasks.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El fichero de pasos blueprint/<bc>/manual/<lang>/videos/<slug>.yaml declara route, setup y steps (click, fill, select, expect por rol y etiqueta visible); un tipo de paso desconocido falla y nombra el fichero
- [x] #2 pnpm manual:record <bc> [<lang>] graba cada vídeo en MP4 H.264 en blueprint/<bc>/manual/media/<slug>.mp4, con una base vacía y un backend propio por vídeo y el setup fuera del vídeo
- [x] #3 Un paso que falla detiene la grabación y nombra el vídeo y el paso
- [x] #4 El compile cambia cada marcador por su <video autoplay muted loop playsinline>, copia el MP4 a frontend/public/manual/<bc>/ (en git-ignore) y falla si falta el MP4 o si un fichero de pasos no tiene marcador
- [x] #5 El vídeo crear-una-clave-valor muestra solo datos de demostración y se reproduce en el panel de ayuda de /tools/key-value
- [x] #6 La skill catalyst-user-manual, /manual:write, /manual:release y scripts/manual/README.md describen el ciclo de grabación; REGISTRY.md y el espejo del packager están al día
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
Evidencia de los criterios (rama task/T-340, commits 0bf3a6d05, 8a00801a8, 353add969, 8f98e1e9b):
- #1 scripts/manual/record.ts parseVideoSteps: route, setup y steps; click/fill/select/expect por role+name o label; un tipo o una propiedad desconocida falla y nombra el fichero y steps[i]. record.test.ts (17 tests).
- #2 pnpm manual:record tools es grabó blueprint/tools/manual/media/crear-una-clave-valor.mp4 (H.264, yuv420p, 1280x720, 7,16 s) con una base aurora_manual_* vacía y un backend propio; el setup corre en un contexto sin vídeo. Puerto fijo 9480 reutilizado en serie (el frontend fija el puerto en el build). Redis propio (REDIS_DB=15) desde 353add969; grabación repetida con éxito.
- #3 runSteps envuelve cada paso con stepFailureMessage (vídeo + paso); test en record.test.ts.
- #4 compile.ts: marcador -> <video ... autoplay muted loop playsinline>, copia a frontend/public/manual/<bc>/ (en .gitignore), falla sin MP4 o con fichero de pasos sin marcador. 4 tests en compile.test.ts.
- #5 Fotogramas revisados: solo el valor inventado demo.mensaje.bienvenida más las filas por defecto que siembra cualquier instalación nueva (aceptado). En el panel de ayuda de /tools/key-value el <video> llega a readyState 4 y currentTime avanza.
- #6 Skill catalyst-user-manual, /manual:write, /manual:release y scripts/manual/README.md describen el ciclo; REGISTRY.md sin cambios (descripción igual); espejo del packager regenerado, pnpm test:packager 380/380.
Pruebas: pnpm test:manual 42/42. Revisión de seguridad sin hallazgos; judgment-day APPROVED (1 hallazgo verificado y arreglado: base temporal huérfana); /code-review high: Redis compartido arreglado, rebuild de backend/dist documentado como requisito.
Pendiente sin código (sin incidente): vídeos de otros idiomas — el frontend ignora el locale del navegador y el MP4 no lleva idioma en la ruta; se resuelve con el primer manual en otro idioma.

PR: https://github.com/avvale/aurora-catalyst/pull/582

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised; Complex por SDD y la grabación necesita Postgres, Redis, Chromium y ffmpeg locales
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day, code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #582
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-29T23:12:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
