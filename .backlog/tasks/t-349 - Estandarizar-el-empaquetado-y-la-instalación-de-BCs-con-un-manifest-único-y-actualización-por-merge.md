---
id: T-349
title: >-
  Estandarizar el empaquetado y la instalación de BCs con un manifest único y
  actualización por merge
status: Done
assignee: []
created_date: '2026-11-01T01:24:00Z'
updated_date: '2026-11-03T01:46:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:cli
milestone: m-31
dependencies: []
references:
  - openspec/changes/standardize-bc-packaging-and-install
priority: medium
type: feature
ordinal: 219001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cada BC tiene un script de empaquetado y otro de instalación escritos a mano. No hay dependencias entre BCs, ni versión, ni registro de lo instalado. Actualizar un BC exige catalyst add --force, que machaca las personalizaciones, y catalyst upgrade choca con los ficheros que editan los instaladores.

Evidencia: scripts/packager/backend/*.mjs y packages/cli/src/generator/packages/installers/*.ts; la dependencia solo existe en el banner (installers/dashboard.ts:97-101); upgrade no incluye paquetes (packages/cli/src/commands/upgrade/index.ts:23).

Hecho cuando: un manifest por BC gobierna el empaquetador y el instalador, y add, la actualización de BCs y upgrade funcionan con merge desde aurora/scaffold.

Test command: pnpm cli:test

Files to touch:
- openspec/changes/standardize-bc-packaging-and-install/
- packages/cli/
- scripts/packager/
- blueprint/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cada BC distribuido tiene un manifest único que declara rutas, requires, dependencias npm, widgets, queues, bridges y bindings
- [x] #2 El empaquetador es un pipeline genérico que lee el manifest; no quedan listas de copia escritas a mano por BC
- [x] #3 El instalador no tiene código propio por BC: copia ficheros y genera enteros los ficheros de composición desde los manifests instalados
- [x] #4 La rama aurora/scaffold contiene el scaffold y los BCs registrados en el fichero de bloqueo; add, la actualización de BCs y upgrade fusionan esa rama
- [x] #5 add instala las dependencias declaradas en requires, incluidas las transitivas, y enseña el plan antes de aplicarlo
- [x] #6 Ejecutar add dos veces sin cambios no produce ningún cambio en el proyecto
- [x] #7 tradichem-pp-aurora queda adoptado a mano en el modelo nuevo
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
Coordinación con T-350 (#608): T-350 amplía writeManualSidecar (scripts/packager/lib/manual-sidecar.mjs) e installPackageManual (packages/cli/src/generator/handlers/add-package.handler.ts) para distribuir también blueprint/<bc>/processes.yaml y blueprint/<bc>/CONTEXT.md. El sidecar queda templates/backend/manual/<bc>/{<lang>/,media/,processes.yaml,CONTEXT.md}; los dos ficheros raíz se instalan en blueprint/<bc>/. Al integrar main, el render de 5.7 debe conservar ese reparto.

Caso de prueba para el merge (hallazgo de judgment-day en T-350): con el add actual, reinstalar un paquete en un proyecto que ya tiene sus capítulos salta el capítulo existente (sin marcador <!-- process: -->) pero copia el processes.yaml nuevo; manual:compile falla con 'active but has no marker'. El merge desde aurora/scaffold debe traer capítulo y catálogo juntos.

Verificación del manual en el merge (pedido por el propietario el 2026-11-02, cubierto por 5.7 «sidecars»): catalyst upgrade debe fusionar desde aurora/scaffold los capítulos del manual, processes.yaml y CONTEXT.md de cada BC instalado; un capítulo personalizado en el proyecto conserva su cambio. /manual:release se retira: la actualización del manual de un paquete llega solo por este merge.

Evidencia de los criterios de aceptación (rama task/T-349, HEAD 25c8a56be):
- #1: un manifest por paquete en `blueprint/packages/*.yaml` (14 paquetes, hub incluido en 807f27551); spec bc-package-manifest.
- #2: pipeline genérico del empaquetador en `scripts/packager/` que lee el manifest (test:packager 496 en verde); sidecars CONTEXT.md/processes.yaml en d7c76e1ef.
- #3: instaladores por BC borrados (20b021761); la composición se genera desde los manifests instalados; D17 por propietario del BC (ed3e548d8…eecebbba7).
- #4: add, la actualización de paquetes y upgrade fusionan aurora/scaffold; upgrade con renderAndMergeProject (8860a96d8).
- #5: add resuelve requires transitivos y enseña el plan antes de aplicarlo; spec package-installer-cli.
- #6: idempotencia de add cubierta por tests del CLI (5283 passing, 0 failing).
- #7: tradichem-production-planning adoptado en la rama local chore/adopt-aurora-lockfile (marca 7b1265fbb; backend arranca). iag7 adoptado también (8c48c5a2c).
- Verificación: 8.1 conformidad (06004e269, eac87ba68), 8.2 security review sin hallazgos, 8.3 judgment-day APPROVED en la ronda 3 (25c8a56be). Lint del CLI: 0 errores, 128 warnings.

PR #626 abierta a main: https://github.com/avvale/aurora-catalyst/pull/626. Merge de origin/main en cd747448f: se conserva el reparto del sidecar del manual de T-350 (processes.yaml y CONTEXT.md en templates/backend/manual/<bc>/, el render los copia a blueprint/<bc>/); se retira bc-file-sidecars. Revisión con contexto nuevo de la resolución: sin defectos.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #626
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-03T01:46:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
