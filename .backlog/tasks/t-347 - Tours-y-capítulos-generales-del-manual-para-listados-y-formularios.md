---
id: T-347
title: Tours y capítulos generales del manual para listados y formularios
status: Done
assignee: []
created_date: '2026-10-31T15:08:00Z'
updated_date: '2026-11-01T10:45:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:manual
milestone: m-30
dependencies: []
priority: medium
type: feature
ordinal: 217001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cada capítulo y cada tour del manual repite cómo se usa un listado y un formulario (buscar, filtrar, columnas, exportar, crear, editar, eliminar). Con un manual por módulo, el usuario ve lo mismo en cada pantalla.

Evidencia: blueprint/tools/manual/es/tours/key-value.yaml — sus cinco pasos son genéricos; key-value.md dedica cuatro de seis secciones a acciones comunes.

Hecho cuando: lo común se explica una vez (capítulo, tours y vídeo generales en docs/manual del scaffold) y cada pantalla documenta solo lo suyo.

Test command: pnpm test:manual

Files to touch:
- openspec/changes/add-general-manual-tours/
- scripts/manual/
- frontend/src/@aurora/modules/manual/
- docs/manual/
- blueprint/tools/manual/
- .claude/skills/catalyst-user-manual/SKILL.md
- .claude/commands/manual/
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un tour general de listados sale una vez, en el primer listado que abre el usuario, y localiza los elementos por su papel
- [x] #2 Un tour general de formularios sale una vez, en el primer formulario que abre el usuario
- [x] #3 El panel de ayuda ofrece un desplegable con los tours disponibles en la pantalla (general y propio)
- [x] #4 El compilador acepta tours y vídeos en los capítulos generales de docs/manual
- [x] #5 Existe el capítulo general de listados y formularios con su vídeo, y Key Values queda sin contenido genérico
- [x] #6 El skill catalyst-user-manual y /manual:write mandan lo genérico al capítulo general
- [x] #7 Las plantillas del CLI reflejan el mecanismo y el contenido general del scaffold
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
## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #604
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-01T09:49:00Z

---

Evidencia de los criterios (rama task/T-347):

- #1 `docs/manual/es/tours/02-listados.yaml` (screen: list, objetivos por papel). `manual-tour-runner.service.ts` (`SCREEN_IS`, `roleSelector`) y el registro de vistos en la cuenta (`addMetaItems`, key `tours`). Tests en `manual-tour-runner.service.spec.ts`.
- #2 `docs/manual/es/tours/03-formularios.yaml` (screen: form). Un formulario es una pantalla con `save`. El formulario de cuentas lleva `iam.account.header` e `iam.account.save`.
- #3 Cambio de diseño aprobado por el usuario durante la implementación: en lugar de un desplegable, el panel de ayuda muestra un botón por cada tour («Repetir el recorrido: <título>»). Así el bundle inicial vuelve a 1,62 MB, que es la línea base. El criterio se cumple con esa forma: el panel ofrece cada tour de la pantalla (el general y el propio). `manual-help-panel.component.ts` y sus specs.
- #4 `scripts/manual/compile.ts` acepta tours y vídeos en `docs/manual` (`collectTourIds`, `GENERAL_VIDEO_FOLDER`, `GENERAL_MEDIA_DIR`). `pnpm test:manual` 77/77. `pnpm manual:compile` OK.
- #5 `docs/manual/es/02-listados.md`, `03-formularios.md`, `videos/crear-editar-eliminar.yaml` y `docs/manual/media/crear-editar-eliminar.mp4`. `blueprint/tools/manual/es/key-value.md` solo tiene lo propio y enlaza a los capítulos generales.
- #6 `.claude/skills/catalyst-user-manual/SKILL.md` y `.claude/commands/manual/write.md` (paso 3: enlazar los capítulos generales, sin repetirlos).
- #7 Espejo del packager en `packages/cli/src/templates/`. `pnpm test:packager` 449/449.

DoD: tests del frontend del manual 105/105. Prettier OK en el diff (commit b895635a3). `hr:lint-barrels` sin violaciones en los ficheros del diff; los 32 avisos del repo están fuera del diff.

---

created: 2026-11-01T09:51:00Z

---

PR abierto: https://github.com/avvale/aurora-catalyst/pull/604

---

created: 2026-11-01T10:45:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
