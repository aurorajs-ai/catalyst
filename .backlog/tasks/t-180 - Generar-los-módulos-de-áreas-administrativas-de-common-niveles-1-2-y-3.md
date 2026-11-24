---
id: T-180
title: 'Generar los módulos de áreas administrativas de common (niveles 1, 2 y 3)'
status: Done
assignee: []
created_date: '2026-09-21 21:01'
updated_date: '2026-09-22 07:44'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:common'
milestone: m-14
dependencies: []
references:
  - T-129
priority: high
type: feature
ordinal: 57001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: legal-entity y partner-address declaran relaciones hacia common/administrative-area-level-1, 2 y 3, pero esos tres módulos nunca se generaron: solo existe su YAML. El generador emite la relación igualmente y el tipo GraphQL no existe, así que pnpm back:graphql:types falla para todo el backend.
Evidencia: backend/src/@app/common/ solo contiene country y lang; blueprint/common/.locks/back/ solo tiene country.lock.json y lang.lock.json (medido el 2026-09-21 en la rama task/T-129). En T-129 el fallo fue Unknown type CommonAdministrativeAreaLevel1 y obligó a quitar las tres relaciones de legal-entity.
Hecho cuando: los tres módulos están generados en backend y frontend, sus tablas existen por migración, y un módulo de otro contexto puede declarar una relación hacia ellos sin romper la generación de tipos. La carga de datos de provincias y municipios queda fuera.

Test command: pnpm --filter aurora-back test -- common/administrative-area

Files to touch:
- blueprint/common/
- backend/src/@app/common/
- backend/src/@api/common/
- backend/src/@config/drizzle/
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/common/
- frontend/src/app/aurora.types.ts
- frontend/public/i18n/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Los tres módulos están generados en backend y frontend, en orden nivel 1, nivel 2 y nivel 3, con su lock en blueprint/common/.locks
- [x] #2 La migración crea solo las tres tablas nuevas y sus índices, y pnpm db:check pasa
- [x] #3 pnpm back:graphql:types pasa con los tipos CommonAdministrativeAreaLevel1, 2 y 3
- [x] #4 Los ficheros .origin están conciliados y los ficheros de nivel de contexto de common conservan lo escrito a mano, con el seed sin permisos duplicados
- [x] #5 El backend arranca con los tres módulos registrados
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
Evidencia de los criterios (rama task/T-180, 2026-09-22). 1: módulos generados en orden 1, 2 y 3, con blueprint/common/.locks/back y front de los tres niveles. 2: migración 20260921214140_add-common-administrative-area-levels con 3 CREATE TABLE y 15 índices y nada más; prevIds encadena con el snapshot de operation-type de main; db:check sin drift. 3: pnpm back:graphql:types pasa; backend/src/@api/graphql.ts declara CommonAdministrativeAreaLevel1, 2 y 3. 4: ningún .origin; common.module.ts conserva CommonLangSeeder; seed con 31 permisos, sin nombres ni ids duplicados, los 18 nuevos con roleIds vacío. 5: test/app.e2e-spec.ts pasa con arranque completo; el e2e de la relación con país pasa, con control negativo comprobado. Puertas: security-review sin hallazgos altos ni medios; judgment-day con dos jueces APPROVED en tres rondas; code-review medium sin defectos de corrección. Hallazgo medido y aplicado: la columna País del listado lee country.iso3166Alpha2, porque name vive en common_country_i18n y una relación genérica no lo fusiona. Incidente: la base de datos de desarrollo tenía la migración con el nombre de carpeta anterior al rebase; el propietario borró las tres tablas vacías y su fila del registro.

## Registro de ejecución

- **Modo:** supervisada — creada en sesión interactiva a petición del propietario para desbloquear T-129
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #276
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-22 07:44
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
