---
id: T-129
title: Ampliar legal-entity como sociedad receptora de facturas
status: Done
assignee: []
created_date: '2026-09-18 20:30'
updated_date: '2026-09-22 08:54'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-14
dependencies:
  - T-177
  - T-180
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: enhancement
ordinal: 7001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F13) configura cada sociedad del holding con su código de sociedad en SAP y su buzón de recepción. legal-entity tiene CIF, código y país, pero no tiene buzón. Además el módulo nunca se generó: solo existe el YAML. El SFTP de archivado no entra aquí: el archivado es código de IAG7, no producto, y su configuración vive con él (decisión del propietario del 2026-09-18).
Evidencia: blueprint/business-partner-portal/legal-entity.aurora.yaml, 21 propiedades, sin buzón. No existen backend/src/@app/business-partner-portal/legal-entity/ ni su carpeta de frontend (medido el 2026-09-21). PRD sección 1.2 y F13.
Decisiones del propietario (2026-09-21): el código de sociedad SAP es externalId, igual que en business-partner, y no se crea un campo nuevo. Todos los datos viven en la tabla legal_entity; key-value no interviene. Las credenciales del buzón son una columna de tipo encrypted (T-177).
Hecho cuando: el módulo está generado, la ficha de la sociedad guarda esos datos y las credenciales del buzón quedan cifradas en la tabla, nunca en claro.

Test command: pnpm --filter aurora-back test -- business-partner-portal/legal-entity

Files to touch:
- blueprint/business-partner-portal/legal-entity.aurora.yaml
- backend/src/@app/business-partner-portal/legal-entity/
- backend/src/@api/business-partner-portal/legal-entity/
- backend/src/@app/business-partner-portal/business-partner-portal.relations.ts
- backend/src/@app/business-partner-portal/business-partner-portal.seed.ts
- backend/src/@app/business-partner-portal/index.ts
- backend/src/@api/business-partner-portal/business-partner-portal.module.ts
- backend/src/@api/business-partner-portal/business-partner-portal.seeder.ts
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La sociedad tiene un indicador de configuración incompleta visible en el listado y en la ficha
- [x] #2 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
- [x] #3 Los ficheros .origin están conciliados, la migración está generada y pnpm db:check pasa
- [x] #4 El código de sociedad SAP es externalId y la sociedad tiene la dirección del buzón de recepción; la descripción de code deja de reclamar el papel de company code; ningún campo de SFTP entra en legal-entity
- [x] #5 Las credenciales del buzón son una columna de tipo encrypted en legal_entity: se guardan cifradas y ninguna lectura de la API las devuelve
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
Parada el 2026-09-21 en espera de T-180 por decisión del propietario. Rama task/T-129 con 5 commits, sin subir, worktree limpio. Hecho: módulo generado en backend y frontend, cálculo de isConfigurationComplete con TDD, mailboxCredentials cifrada, migración, reglas BR-BPP-LEGAL-ENTITY-001 y 002. Puertas pasadas: security-review sin hallazgos altos ni medios, judgment-day con dos jueces APPROVED tras una ronda de arreglo. Pendiente al retomar: 1) rebasar sobre main con T-180 fusionada y devolver al YAML las relaciones y el widget select de administrativeAreaLevel1Id, 2Id y 3Id, que se quitaron porque su destino no estaba generado, y regenerar. 2) Hallazgo de code-review medium verificado en el esquema: la columna country.name del listado apunta a una columna que no existe en common_country, porque el nombre vive en la tabla de traducciones common_country_i18n; la celda sale vacía y ordenar o buscar por ella puede romper la consulta. Falta medirlo en ejecución y decidir el arreglo. 3) Marcar criterios, abrir la PR y escribir el Registro de ejecución.

Evidencia de los criterios (rama task/T-129, 2026-09-22). 1: columna isConfigurationComplete en legal-entity.columns.ts y aviso destructivo en legal-entity-detail.component.ts en modo edición; el backend lo calcula en los handlers create y update-by-id (BR-BPP-LEGAL-ENTITY-001, specs con TDD). 2: security-review en contexto fresco sin hallazgos altos ni medios; dos notas bajas del framework sin código en esta rama (clave RSA de OAuth reutilizada por encrypted; auditoría inerte hoy). 3: .origin conciliados sin restos; migración 20260922080224_add-business-partner-portal-legal-entity encadenada tras la de T-180, solo la tabla y 9 índices; db:check sin drift; arranque completo en verde. 4: externalId es el código de sociedad SAP; code ya no reclama ese papel; mailboxAddress presente; ningún campo SFTP. 5: mailboxCredentials es type encrypted, columna text cifrada; test con claves RSA reales que descifra lo guardado; todas las lecturas lo enmascaran y el guard de propiedades enmascaradas lo cubre. Puertas: judgment-day con dos jueces APPROVED, más un juez sobre el cambio posterior al rebase; code-review medium. Ajustes durante la sesión: relaciones con common/administrative-area-level-1, 2 y 3 restauradas tras T-180; la columna País lee country.iso3166Alpha2 porque name vive en common_country_i18n. Incidente: la base de datos de desarrollo tenía la migración con el nombre de carpeta anterior al rebase; el propietario borró la tabla vacía y su fila del registro.

## Registro de ejecución

- **Modo:** supervisada — tarea del PRD IAG7 trabajada en sesión interactiva; esperó a T-180 por relaciones sin destino generado
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** red
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #277
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-22 08:54
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
