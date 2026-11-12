---
id: T-392
title: >-
  Extraer las facturas de proveedor con Claude en dos pasos (Haiku lee, Sonnet
  concilia) y retirar Azure Document Intelligence
status: In Progress
assignee: []
created_date: '2026-11-12T01:02:00Z'
updated_date: '2026-11-12T01:02:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
documentation:
  - >-
    .backlog/docs/doc-15 -
    PRD-—-Extracción-de-facturas-con-Claude-Haiku-lee-y-Sonnet-concilia-portal-de-proveedores.md
priority: high
type: feature
ordinal: 264001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Experimento A/B: brazo SDD.

Problema: Azure Document Intelligence lee mal las facturas de proveedor de ACME: no detecta descuentos, el plan F0 lee solo 2 páginas y su confianza por campo no separa lecturas buenas de malas.
Evidencia: doc-15 (27 facturas reales): Azure 141/234 campos correctos, Claude Haiku 5.5 222/234; descuentos 0/5 frente a 5/5.
Hecho cuando: Haiku lee cada factura, el código marca las dudosas, Sonnet las concilia en una sola llamada con los campos del perfil, toda dudosa termina en revisión humana con los valores corregidos, y Azure ya no existe en el código ni en las dependencias.

Cambio OpenSpec: openspec/changes/replace-azure-di-with-claude-invoice-extraction
Supervisada: quita una dependencia de backend/package.json.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/
- backend/src/@api/business-partner-portal/
- backend/src/@config/business-partner-portal/
- backend/src/database/migrations/drizzle/
- backend/test/acceptance/business-partner-portal/
- backend/test/load/business-partner-portal/
- backend/package.json
- pnpm-lock.yaml
- cliter/business-partner-portal/
- cliter/packages/business-partner-portal.yaml
- frontend/src/app/domains/admin/apps/business-partner-portal/
- frontend/public/i18n/business-partner-portal/
- openspec/changes/replace-azure-di-with-claude-invoice-extraction/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El paso 1 lee cada factura con Claude Haiku 5.5 y devuelve la estructura del portal y la clasificación { isInvoice, needsReview, reviewReason }, sin confianza por campo
- [ ] #2 El código marca dudosa una factura si el modelo pide revisión, si falta número, fecha o total, o si |base + cuota − total| > 0,01
- [ ] #3 El paso 2 llama una sola vez a Claude Sonnet 5.5 con los campos del perfil; para una dudosa concilia las cifras, cada acción lleva evidencia literal, operación y explicación, y queda en el historial
- [ ] #4 El código comprueba la aritmética de cada operación declarada por el paso 2
- [ ] #5 Toda factura dudosa termina en revisión humana con los valores corregidos ya rellenados, los motivos de la duda y las acciones del paso 2
- [ ] #6 Aceptar revisión guarda que una persona resolvió la duda; después ninguna vuelta al flujo pide la conciliación ni devuelve la factura a revisión por duda
- [ ] #7 Reprocesar repite los controles y el motor de reglas y solo llama al modelo si hay algo nuevo que leer; la conciliación se repite solo si falló (EXTENDING_FAILED)
- [ ] #8 Cada lectura guarda el modelo y la versión del prompt
- [ ] #9 Azure desaparece: submódulo, SDK de backend/package.json, variables de entorno y el respaldo del CIF desde el texto
- [ ] #10 Se eliminan ocrConfidenceScore, los tres umbrales de confianza y el discountAmount de la cabecera, con su migración probada sobre una copia _sdd de la base de datos
- [ ] #11 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
