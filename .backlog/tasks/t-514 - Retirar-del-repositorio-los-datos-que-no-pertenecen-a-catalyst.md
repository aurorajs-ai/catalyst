---
id: T-514
title: Retirar del repositorio los datos que no pertenecen a catalyst
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-20T09:55:24Z'
updated_date: '2026-12-20T19:21:25Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:harness
dependencies: []
priority: high
type: chore
ordinal: 386001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el árbol versionado contiene documentos, nombres y valores de proyectos que consumen catalyst. No son necesarios para el framework y el repositorio es público.

Hecho cuando: el árbol no contiene documentos ni identificadores de esos proyectos, y los tests usan datos ficticios.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- .backlog/
- .github/workflows/
- backend/src/@app/
- blueprint/
- frontend/src/
- openspec/
- packages/cli/
- scripts/packager/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El árbol versionado no contiene documentos ni nombres de proyectos consumidores
- [x] #2 Los tests usan identificadores fiscales y nombres ficticios y pasan
- [x] #3 Ningún workflow apunta a un entorno de otro proyecto
- [x] #4 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia (2026-12-20). #2: fixtures con identificadores ficticios y digito de control valido; CLI 5798 y packager 617 en verde; backend y frontend en verde salvo 1 y 3 tests que fallan igual en main (reporting-delete-reports-favorites, account-list). #3: zap-baseline.yml retirado; ningun otro workflow llama a un entorno externo. #1 sigue abierto: queda por decidir un bounded context completo de otro proyecto. Publicado sin PR: el historico se reescribio y el repositorio se sustituyo; las PR anteriores estan en el archivo privado aurorajs-ai/catalyst-archive.

Segunda pasada (2026-12-20): retirado tambien el bounded context pendiente, del arbol y del historico, con subida forzada autorizada por el propietario. Evidencia #1: 0 coincidencias en ficheros, rutas y mensajes de un clon anonimo. Migraciones aplicadas desde cero en PostgreSQL 18: el esquema solo pierde esa tabla; db:check sin drift. El criterio 4 queda abierto: el repositorio docs conserva una mencion en http-communication-monitoring (en y es).

Cierre (2026-12-20). #4: documentacion actualizada en https://github.com/aurorajs-ai/docs/pull/58, fusionada. DoD 1: 2812 tests del comando acotado en verde. DoD 2: Prettier en verde salvo backend/src/@api/graphql.ts, generado y ya sin formatear antes del cambio; lint de barrels con los mismos 99 avisos informativos antes y despues. DoD 4 sin marcar: se publico con subida forzada y sin PR en catalyst, por decision del propietario. Por eso el paso a Done es manual.

## Registro de ejecución

- **Modo:** supervisada — reescritura del histórico y subida forzada a un repositorio público
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 5 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** sin evidencia
<!-- SECTION:NOTES:END -->
