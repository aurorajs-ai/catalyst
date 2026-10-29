---
id: T-335
title: Traducir «Key Values» al español
status: Blocked
assignee: []
created_date: '2026-10-29T10:57:00Z'
updated_date: '2026-10-29T11:16:00Z'
labels:
  - tier:minor
  - lane:local
  - path:direct
  - mode:headless
  - bc:tools
milestone: m-30
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/567
priority: low
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la pantalla de key-value muestra «Key Values» en inglés en el menú lateral y en la cabecera, aunque la aplicación esté en español.

Evidencia: frontend/public/i18n/navigation/es.json:70 ("KeyValues": "Key Values") y frontend/public/i18n/tools/es.json:92 ("Title": "Key Values"). Se vio en el piloto del manual de T-325. El mensaje de lista vacía ya dice «No se encontraron valores de configuración».

Hecho cuando: el menú y la cabecera dicen «Valores de configuración» con la aplicación en español.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/layout/sidebar/**/*.spec.ts --watch=false

Files to touch:
- frontend/public/i18n/navigation/es.json
- frontend/public/i18n/tools/es.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 navigation.KeyValues en es.json vale «Valores de configuración»
- [ ] #2 El título de la pantalla en tools/es.json vale «Valores de configuración»
- [ ] #3 Los ficheros en inglés no cambian
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-29T11:16:00Z

---

Bloqueado: servidor local sin el modelo qwen/qwen3.8-27b cargado en http://localhost:1234. Cárgalo en LM Studio y vuelve a poner la tarea en Queued.

---
<!-- COMMENTS:END -->
