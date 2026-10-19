---
id: T-294
title: >-
  El carril local compacta el contexto con unos 17 000 tokens y no puede cerrar
  una tarea
status: Done
assignee: []
created_date: '2026-10-19 10:38'
updated_date: '2026-10-19 18:57'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-292
  - T-61
priority: medium
type: bug
ordinal: 165001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un trabajador del carril local compacta el contexto mucho antes del límite declarado. En una tarea de un solo fichero el contexto se llena en menos de 3 turnos después de cada compactación, y Claude Code termina la sesión antes del informe final.
Evidencia: `.backlog/.dispatch/T-292/intento-2` (2026-10-19): 4 compactaciones con `pre_tokens` entre 15 908 y 22 230, y el mensaje `Autocompact is thrashing`. El carril declara `CLAUDE_CODE_MAX_CONTEXT_TOKENS: 48896` (T-61: 80 896 cargados menos 32 000 de `max_tokens`). Hipótesis sin medir: Claude Code resta otra vez la reserva de salida y su margen. LM Studio carga ahora el modelo con 262 144 tokens.
Hecho cuando: el umbral real de compactación del carril está medido y el valor declarado deja trabajar a un intento de un solo fichero sin compactaciones en cadena.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/lanes/local.settings.json
- scripts/backlog/launch.test.ts
- packages/cli/src/templates/monorepo/scripts/backlog/lanes/local.settings.json
- packages/cli/src/templates/monorepo/scripts/backlog/launch.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Está medido cómo Claude Code calcula el umbral de compactación a partir de CLAUDE_CODE_MAX_CONTEXT_TOKENS, con la evidencia anotada en la tarea
- [x] #2 El valor declarado en local.settings.json sale de esa medida y del contexto que LM Studio carga, con la derivación anotada
- [x] #3 launch.test.ts fija el valor nuevo y pnpm test:backlog pasa
- [x] #4 La copia de la plantilla del CLI es igual que el fichero del repositorio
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
## Medida del umbral (CA #1)

Fuente: binario de Claude Code 2.1.303 (`~/.local/share/claude/versions/2.1.303`, leído con `strings`).

- `_U(model)`: para un modelo desconocido, la ventana W es `CLAUDE_CODE_MAX_CONTEXT_TOKENS`.
- `cY()`: ventana efectiva = W − min(maxOutputTokens, 20000) (`Ehr=20000`).
- `Z8()`: umbral = ventana efectiva − 13000.
- `xqe()`: bloqueo del prompt en (W − 20000) − 3000.
- Umbral total: W − 33000. Con W = 48896 → 15896. Evidencia de T-292/intento-2: `pre_tokens` 22230, 18453, 21116, 15908; el mínimo coincide con 15896.
- Tope: si `longContext1mCreditsBlocked()` es verdadero y W > 200000 (`cz`), la ventana de compactación baja a 200000 (umbral 167000). En los dos casos, el umbral es seguro.

## Derivación del valor (CA #2)

- Medida 2026-10-19: con la carga JIT de LM Studio, `lms ps` da CONTEXT 8192 (PARALLEL 4). La configuración de carga no está guardada en LM Studio para este modelo.
- Decisión del humano: el contrato del carril es L = 262144, fijado en la configuración del modelo en LM Studio.
- Restricción: prompt máximo (W − 23000) + `max_tokens` (32000, medido en T-61) ≤ L → W ≤ L − 9000.
- W = 262144 − 9000 = 253144. Umbral de compactación: 220144.

## Verificación

- `pnpm test:backlog`: rojo con 48896 (1 fallo), verde con 253144 (1562 pass, 0 fail).
- `diff` de los dos ficheros contra la plantilla del CLI: iguales.
- Prettier `--check` sobre los 4 ficheros: exit 0. `pnpm hr:lint-barrels`: exit 2 por avisos previos en `backend/`; 0 avisos en el diff.

PR: https://github.com/avvale/aurora-catalyst/pull/483 (rama `task/T-294`, commit 279469608).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #483
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-19 18:57
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
