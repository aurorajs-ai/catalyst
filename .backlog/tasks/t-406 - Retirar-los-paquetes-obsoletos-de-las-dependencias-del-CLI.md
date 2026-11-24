---
id: T-406
title: Retirar los paquetes obsoletos de las dependencias del CLI
status: Done
assignee: []
created_date: '2026-11-15T11:47:00Z'
updated_date: '2026-11-15T16:11:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
dependencies: []
references:
  - T-405
priority: low
type: chore
ordinal: 278001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la instalación del CLI trae paquetes obsoletos (deprecated): pnpm avisa de glob@7, inflight, glob@10 y rimraf@5.
Evidencia (lockfile de origin/main, medido 2026-11-15):
- glob@7 + inflight ← shelljs@0.8.5 ← shx@0.3.4. shx 0.4.0 usa shelljs ^0.9.2, que usa fast-glob.
- glob@10 ← mocha@11.7.6. mocha 12.0.3 usa glob ^13.
- glob@10 ← rimraf@5.0.10 ← gaxios@7.1.3 (googleapis 171, google-auth-library 10.5, googleapis-common 8). googleapis 190 + google-auth-library 11.3.4 usan gaxios 8, sin rimraf.
- node-domexception ← fetch-blob ← node-fetch 3.3.2 (última versión) ← gaxios: no tiene arreglo aquí; depende del proyecto de origen.
Hecho cuando: el lockfile del CLI no tiene glob@7, inflight, glob@10 ni rimraf@5, y pnpm cli:test pasa.

Test command: pnpm cli:test

Files to touch:
- packages/cli/package.json
- packages/cli/pnpm-lock.yaml
- packages/cli/src/sheets/ (solo si la API de googleapis 190 o google-auth-library 11 lo exige)
- packages/cli/test/ (solo si mocha 12 lo exige)
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 shx 0.4.0 instalado; el lockfile no tiene glob@7 ni inflight
- [x] #2 mocha 12 instalado; mocha ya no trae glob@10
- [x] #3 googleapis 190 y google-auth-library 11 instalados; el lockfile no tiene rimraf@5 ni glob@10
- [x] #4 node-domexception queda anotado en la tarea como dependencia obsoleta sin arreglo propio (node-fetch 3.3.2 es la última versión)
- [x] #5 pnpm cli:test pasa y su posttest ejecuta oxlint con 0 errores
- [x] #6 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #7 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
## Cierre T-406 (2026-11-15)

- AC 1: shx 0.4.0 (pnpm-lock.yaml:1711) usa shelljs 0.9.2 con fast-glob; el lockfile no tiene glob@7 ni inflight.
- AC 2: mocha 12.0.3 (pnpm-lock.yaml:1380) usa glob 13.0.7.
- AC 3: googleapis 190.0.0 y google-auth-library 11.3.4 sobre gaxios 8.3.3; el lockfile no tiene rimraf ni glob@10.
- AC 4: node-domexception@1.0.0 es la única entrada deprecated. Cadena: gaxios 8.3.3 → node-fetch 3.3.2 (última versión) → fetch-blob 3.2.0 → node-domexception. Sin arreglo en este repositorio.
- AC 5: pnpm cli:test → 5172 passing; oxlint 0 errores; pnpm cli:build correcto; test:peer-singleton 34/34 y test:bump-version 36/36.
- AC 6: el README, CLAUDE.md y el sitio de docs no nombran versiones de estos paquetes. Entrada añadida en CHANGELOG.md [Unreleased] > Changed (subida de googleapis/google-auth-library y el rechazo de credenciales que no son service_account, que entró con T-405 sin entrada).
- AC 7: sin cambios. No existe blueprint/cli/ ni reglas BR-CLI en el índice.
- Revisión: juez ciego sin hallazgos y con los 4 criterios técnicos presentes. /code-review medium: 6 hallazgos; 1 válido (CHANGELOG), corregido; 5 descartados sin incidente (versión exacta de google-auth-library heredada, engines de mocha 12 solo en desarrollo, @types/mocha 10, dependencias antiguas no obsoletas de shelljs 0.9, claves antiguas en .mocharc.json).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #721
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-15T16:11:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
