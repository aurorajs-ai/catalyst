---
id: T-335
title: Traducir «Key Values» al español
status: Done
assignee: []
created_date: '2026-10-29T10:57:00Z'
updated_date: '2026-10-29T11:51:00Z'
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
- [x] #1 El título de la pantalla en tools/es.json vale «Valores de configuración»
- [x] #2 Los ficheros en inglés no cambian
- [x] #3 navigation.KeyValues en es.json vale «Clave-Valor»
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

- **Modo:** supervisada — el despachador headless no arrancó por un fallo de entorno y el usuario pidió terminarla en sesión
- **Resultado del intento 1:** Blocked (LM Studio sin el modelo qwen/qwen3.8-27b cargado)
- **Rondas de corrección:** 2 — revisor: humano
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: respuesta a Blocked
- **Fallos de entorno:** LM Studio
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #571
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-29T11:16:00Z

---

Bloqueado: servidor local sin el modelo qwen/qwen3.8-27b cargado en http://localhost:1234. Cárgalo en LM Studio y vuelve a poner la tarea en Queued.

---

created: 2026-10-29T11:29:00Z

---

Resuelto: el bloqueo era del entorno (modelo de LM Studio sin cargar), no de la tarea. Se trabaja en una sesión interactiva en lugar de reencolar.

---

created: 2026-10-29T11:30:00Z

---

Evidencia: navigation/es.json:70 y tools/es.json:92 valen «Valores de configuración»; en.json sin cambios (git diff --stat: 2 ficheros es.json). Tests del sidebar: 44/44 en verde. Prettier sin cambios. PR #571.

---

created: 2026-10-29T11:31:00Z

---

Cambio pedido por el usuario: navigation.KeyValues vale «Clave-Valor» en lugar de «Valores de configuración». El título de la pantalla (tools/es.json) sigue en «Valores de configuración». Commit empujado a la PR #571.

---

created: 2026-10-29T11:51:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
