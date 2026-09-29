---
id: T-145
title: >-
  Crear el puerto de OCR de facturas con el adaptador de Azure Document
  Intelligence
status: In Progress
assignee: []
created_date: '2026-09-18 20:46'
updated_date: '2026-09-29 16:23'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 23001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F4) lee las facturas con Azure Document Intelligence. El propietario decidió el 2026-09-18 que el OCR es producto y va con puerto y adaptadores: hoy Azure, mañana otro proveedor, sin tocar a los consumidores.
Evidencia: ningún cliente de OCR existe en backend/src ni en packages/; la skill catalyst-provider-composition fija el patrón de proveedor cableado a mano en @config.
Hecho cuando: un consumidor inyecta el puerto, le pasa un fichero y recibe un resultado normalizado sin ningún tipo de Azure.

Va supervisada: añade una dependencia a backend/package.json, que ningún carril puede tocar.
Artefactos nuevos permitidos: el puerto de OCR y su submódulo adaptador, siguiendo catalyst-provider-composition. Su lugar exacto se decide en /opsx:explore con el propietario.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El resultado normalizado lleva clasificación con confianza, cabecera, líneas, impuestos leídos y la respuesta original completa
- [ ] #2 El puerto acepta una lista de campos adicionales a capturar y devuelve solo los que encontró
- [ ] #3 Ningún tipo ni import del SDK de Azure sale del submódulo adaptador ni entra en los barrels públicos
- [ ] #4 El proveedor se cablea a mano en @config, sin conmutador por variable de entorno
- [ ] #5 Las credenciales de Azure se leen como secreto y /security-review está ejecutado
- [ ] #6 El adaptador tiene tests con respuestas que tienen la forma real de Azure, medida con facturas de prueba, y datos ficticios; ningún fichero de datos entra en el repo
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
Guarda de aislamiento del SDK (tarea 3.2): se expuso a proposito el submodulo azure en shared/index.ts y la spec business-partner-portal-azure-sdk-isolation fallo en el test del barrel shared; se restauro y volvio a verde (2 de 2).

Security review (AC5, tarea 11.1, 2026-09-29, contexto limpio sobre dee548470): sin vulnerabilidades confirmadas. Revisado: fuga de clave o endpoint en errores (solo nombres de variable, con tests en ambos sentidos), sin logs nuevos, rawResponse sin cabeceras, fixtures ficticios, solo se envian los bytes y queryFields, dependencia oficial de Microsoft con 3 transitivas con hash. Riesgo aceptado: un endpoint http enviaria la clave en claro, pero el valor solo lo fija el operador en el env cifrado con SOPS.
<!-- SECTION:NOTES:END -->
