---
id: T-450
title: Publicar el CLI 5.0.0 y migrar los proyectos a blueprint/
status: Done
assignee: []
created_date: '2026-11-24T21:42:00Z'
updated_date: '2026-11-24T22:58:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:cli
milestone: m-33
dependencies:
  - T-426
priority: low
ordinal: 324001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: T-426 deja catalyst con la carpeta blueprint/, pero el CLI 5.0.0 no está publicado, el esquema de SchemaStore sigue con el patrón anterior, e iag7 y tradichem no están migrados. Sin esto, esos proyectos no pueden actualizar al CLI nuevo.
Evidencia: grupo 6 y cierre del cambio OpenSpec `adopt-blueprint-folder` (openspec/changes/adopt-blueprint-folder/tasks.md). Se separó de T-426 porque el mantenimiento del tablero mueve a Done la tarea al fusionar su PR (2026-11-24).
Hecho cuando: CLI 5.0.0 publicado, SchemaStore con el patrón nuevo, iag7 y tradichem migrados, y el cambio archivado.

Pasos: 6.1 `pnpm release:cli` (4.1.1 → 5.0.0); 6.2 PR del esquema; 6.3 preparar la PR de SchemaStore/schemastore, que abre el propietario; 6.4 migrar iag7 y comprobar su `catalyst upgrade`; 6.5 migrar tradichem (puede pararse en `production-planning`, sin manifiesto); archivar el cambio.

Test command: pnpm cli:test

Files to touch:
- openspec/changes/adopt-blueprint-folder/
- openspec/specs/
- packages/cli/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 iag7 y tradichem migrados a blueprint/ con un script desechable (renombrado de la carpeta, reescritura de rutas y recálculo de .locks solo cuando el hash coincidía); el script no se commitea
- [x] #2 SchemaStore (aurorajs-ai/schema): fileMatch es solo ["**/blueprint/*/*.module.yaml"]
- [x] #3 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #4 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
6.1 (2026-11-24): CLI 5.0.0 publicado en npm (latest=5.0.0 a las 22:19 UTC), commit 1d768f4bd y etiqueta catalyst-cli-v5.0.0; etiqueta 5.0.0 en aurorajs-ai/business-partner-portal (6d5426b). 6.2: aurorajs-ai/schema#17 fusionada (af38589), fileMatch = ["**/blueprint/*/*.module.yaml"], npm test sin fallos. 6.3: PR SchemaStore/schemastore#6722 abierta a petición del propietario, diff solo en src/api/json/catalog.json (+1 −5).

6.4 iag7 (2026-11-24): PR avvale/iag7-business-partner-portal#15. Migración e1487ac2 (4.152 reescritos, 199 renombrados, sin .locks; hooks de reglas sin errores). catalyst upgrade 4.1.1 → 5.0.0 (a69920ee): 2 conflictos solo por la redacción del nombre anterior del CLI en ficheros que iag7 nunca cambió (architecture-checkpoint.ts y la skill catalyst-project-structure); se toma la versión del scaffold. Ningún conflicto por rutas renombradas, así que no hizo falta la alternativa D8. Después: cero coincidencias del nombre anterior, ningún .origin, install/graphql/br:generate y tsc del backend sin errores. Sin módulos propios que regenerar. aurora/scaffold con push.

6.5 tradichem (2026-11-24): PR syscover/tradichem-pp-aurora#12. Migración 16025e3: 2.385 ficheros reescritos; .locks recalculados en 181 entradas (20 ficheros), 464 entradas de ficheros ya modificados conservadas; cero coincidencias del nombre anterior; hooks de reglas sin errores (1 aviso previo, BR-PROD-EVENT-004). Con el CLI 5.0.0, catalyst generate se niega y no escribe nada: production-planning está en el lockfile (CLI 3.1.4) sin manifiesto. Parada prevista en 6.5, comunicada al propietario.

AC #3 (2026-11-24): procesos sin cambios — processes:validate (9 ficheros) y manual:compile (2 idiomas, 726 secciones) sin errores; los 9 processes.yaml y los capítulos del manual son renombrados R100 en la PR #780. Reglas sin cambios — br:validate 42 ficheros, 0 errores, 0 avisos; br:check --pr 780 sin reglas impactadas, pero gh solo devuelve los 100 primeros ficheros de la PR: el resto del diff es sustitución de rutas línea a línea (16.600+/16.600−), sin cambio de comportamiento.

Archivado (2026-11-24): openspec/changes/archive/2026-11-24-adopt-blueprint-folder; specs principales module-generation-cli y cli-scaffold-upgrade sincronizadas y válidas. /business-rules:promote: sin cambios (la propuesta declara «Business rules affected: None»).

AC #4 (2026-11-24): documentación actualizada en aurorajs-ai/docs#19 (55 ficheros en/es): 53 con rutas reescritas; module-scaffolding, installable-packages, install-and-upgrade-packages y reference/module-yaml corregidos (sin la migración de upgrade, carpeta ausente, patrón de SchemaStore); referencia del CLI regenerada con pnpm sync (upgrade.md sin el paso de migración). rg -i del nombre anterior: cero; pnpm build y check:links sin errores.

PR: https://github.com/aurorajs-ai/catalyst/pull/781

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #781
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-24T22:58:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
