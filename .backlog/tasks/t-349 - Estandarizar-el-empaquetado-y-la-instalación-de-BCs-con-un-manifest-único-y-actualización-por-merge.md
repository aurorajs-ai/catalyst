---
id: T-349
title: >-
  Estandarizar el empaquetado y la instalación de BCs con un manifest único y
  actualización por merge
status: In Progress
assignee: []
created_date: '2026-11-01T01:24:00Z'
updated_date: '2026-11-02T12:17:00Z'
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
- cliter/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada BC distribuido tiene un manifest único que declara rutas, requires, dependencias npm, widgets, queues, bridges y bindings
- [ ] #2 El empaquetador es un pipeline genérico que lee el manifest; no quedan listas de copia escritas a mano por BC
- [ ] #3 El instalador no tiene código propio por BC: copia ficheros y genera enteros los ficheros de composición desde los manifests instalados
- [ ] #4 La rama aurora/scaffold contiene el scaffold y los BCs registrados en el fichero de bloqueo; add, la actualización de BCs y upgrade fusionan esa rama
- [ ] #5 add instala las dependencias declaradas en requires, incluidas las transitivas, y enseña el plan antes de aplicarlo
- [ ] #6 Ejecutar add dos veces sin cambios no produce ningún cambio en el proyecto
- [ ] #7 tradichem-pp-aurora queda adoptado a mano en el modelo nuevo
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Coordinación con T-350 (#608): T-350 amplía writeManualSidecar (scripts/packager/lib/manual-sidecar.mjs) e installPackageManual (packages/cli/src/generator/handlers/add-package.handler.ts) para distribuir también cliter/<bc>/processes.yaml y cliter/<bc>/CONTEXT.md. El sidecar queda templates/backend/manual/<bc>/{<lang>/,media/,processes.yaml,CONTEXT.md}; los dos ficheros raíz se instalan en cliter/<bc>/. Al integrar main, el render de 5.7 debe conservar ese reparto.

Caso de prueba para el merge (hallazgo de judgment-day en T-350): con el add actual, reinstalar un paquete en un proyecto que ya tiene sus capítulos salta el capítulo existente (sin marcador <!-- process: -->) pero copia el processes.yaml nuevo; manual:compile falla con 'active but has no marker'. El merge desde aurora/scaffold debe traer capítulo y catálogo juntos.

Verificación del manual en el merge (pedido por el propietario el 2026-11-02, cubierto por 5.7 «sidecars»): catalyst upgrade debe fusionar desde aurora/scaffold los capítulos del manual, processes.yaml y CONTEXT.md de cada BC instalado; un capítulo personalizado en el proyecto conserva su cambio. /manual:release se retira: la actualización del manual de un paquete llega solo por este merge.
<!-- SECTION:NOTES:END -->
