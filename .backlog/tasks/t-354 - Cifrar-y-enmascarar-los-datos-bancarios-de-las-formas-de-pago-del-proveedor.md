---
id: T-354
title: Cifrar y enmascarar los datos bancarios de las formas de pago del proveedor
status: Done
assignee: []
created_date: '2026-11-02T23:49:00Z'
updated_date: '2026-11-03T10:56:00Z'
labels:
  - tier:complex
  - lane:frontier
  - mode:supervised
  - bc:business-partner-portal
  - path:direct
milestone: m-25
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/624
priority: high
type: bug
ordinal: 225001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Detectado al documentar business-partner-portal (PR #624). `partner-payment-method` guarda `accountNumber`, `iban`, `routingNumber` y `swiftCode` como varchar en claro, y las lecturas de la API (GraphQL y REST) los devuelven sin enmascarar (`blueprint/business-partner-portal/partner-payment-method.aurora.yaml:73-100`). Cualquier rol con permiso de lectura ve los datos bancarios completos de todos los proveedores.

Complex: cambia el almacenamiento (cifrado en reposo), exige migrar las filas existentes y decidir qué lectura devuelve el dato en claro (por ejemplo, el envío al ERP) y cuál lo enmascara. Hay un precedente en la plataforma: los valores SECRET de tools/key-value se cifran y la API los devuelve enmascarados (BR-TOOLS-KEY-VALUE-001).

Test command: cd backend && npx vitest run --config ./vitest.config.e2e.ts test/acceptance/business-partner-portal/partner-payment-method-bank-data-encryption.e2e-spec.ts

Files to touch:
- blueprint/business-partner-portal/partner-payment-method.aurora.yaml
- backend/src/@app/business-partner-portal/partner-payment-method/
- backend/src/@api/business-partner-portal/partner-payment-method/
- frontend/src/app/domains/admin/apps/business-partner-portal/partner-payment-method/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Los cuatro datos bancarios se guardan cifrados en la base de datos (type: encrypted) — documentado en BR-BPP-PARTNER-PAYMENT-METHOD-001
- [x] #2 Las lecturas de la API devuelven los datos bancarios enmascarados; ningún consumidor del servidor los descifra hoy (medido: ninguno los lee) — documentado en BR-BPP-PARTNER-PAYMENT-METHOD-001
- [x] #3 Las cuatro columnas pasan a text por una migración de Drizzle; sin migración de datos: 0 filas medidas en la base de desarrollo y ninguna instalación con datos (confirmado por el owner, 2026-11-03)
- [x] #4 /security-review ejecutado sobre el diff, sin hallazgos confirmados abiertos
- [x] #5 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Experimento T-351 (doc-14): vía directa con plan, sin SDD.

## 1. Catálogos consultados
- Reglas de negocio: ninguna regla del agregado business-partner-portal/partner-payment-method. Precedentes: BR-TOOLS-KEY-VALUE-001 (otro BC, no se toca), BR-BPP-LEGAL-ENTITY-002 (derogada; documentaba el patrón type: encrypted). Sin contradicciones.
- Reglas del harness (byPath): HR-CODEGEN-001, HR-PERSISTENCE-001, HR-FLOWS-001, HR-ACL-001, HR-BARRELS-001..005, HR-BRIDGES-001..004, HR-MODES-001. Ningún VIOLATE.

## 2. Declaraciones
- Procesos: business-partner-portal.onboard-supplier — revisar con /processes:check (los pasos no cambian; previsión: sin cambios).
- Reglas de negocio: Nueva BR-BPP-PARTNER-PAYMENT-METHOD-001 (datos bancarios cifrados, la API no los devuelve, campo vacío en edición conserva el valor guardado, ningún consumidor los descifra hoy). Se escribe en el mismo PR con business-rules-guard.
- Reglas del harness: HR-CODEGEN-001 COMPLY (cambio en el YAML + regen + conciliación de .origin, sin módulo paralelo); HR-PERSISTENCE-001 COMPLY (el update generado ya usa Obj.diffAtomic); HR-BARRELS-* COMPLY; HR-BRIDGES-* no aplica (sin consumidor cross-BC); HR-MODES-001 COMPLY (YAGNI: sin vía de descifrado).

## 3. Diseño
- A (elegido por el owner): type: encrypted en accountNumber, routingNumber, iban y swiftCode. Cifrado en @ApplySchema, @Format devuelve undefined (REST omite la clave, GraphQL null), guard de propiedades enmascaradas en where/order/aggregation, formulario de solo escritura; vacío en edición omite la clave. Cero código a mano: el YAML lo declara.
- B (descartado): máscara parcial (ES12 **** 1234). Exige columna extra en claro o format propio; ningún requisito lo pide.
- Descifrado server-side: no se construye (YAGNI: ningún consumidor medido).
- Migración: Drizzle cambia las 4 columnas varchar a text (el texto cifrado ocupa ~650 caracteres). Sin migración de datos: 0 filas medidas, ninguna instalación con datos (owner).
- Riesgo medido: las e2e de tenant-scoping (partner-contact-tenant-scoping, supplier-document-tenant-scoping) usan iban como sonda en where y lo insertan en claro por SQL; el guard de enmascaradas puede cambiar el error esperado. Se ajustan.
- Tests: e2e de aceptación en backend/test/acceptance/business-partner-portal/ (create → columna en BD ≠ texto plano y descifra al original; lecturas GraphQL/REST sin el valor; update sin la clave conserva el cifrado; where sobre iban rechazado). Runner: npx vitest run --config ./vitest.config.e2e.ts <spec> desde backend/. La ruta @app no tiene specs y el código generado está exento de TDD: el comando de test de la tarea se cambia a la e2e.

## 4. Pasos
1. RED: escribir la e2e de aceptación; verla fallar (hoy se guarda y se devuelve en claro).
2. YAML: type: encrypted en los cuatro campos (maxLength se mantiene sobre el texto plano).
3. catalyst generate del módulo (back + front); conciliar .origin.
4. pnpm db:generate (varchar → text); revisar migration.sql.
5. GREEN: e2e en verde; ajustar las dos e2e de tenant-scoping.
6. Espejo del packager (packages/cli/src/templates/.../business-partner-portal) sincronizado.
7. Documentación: BR-BPP-PARTNER-PAYMENT-METHOD-001 nueva; CONTEXT.md (líneas 29 y tabla de longitudes); manual es/en (columnas y campos que ya no se muestran).
8. Puertas: /security-review; judgment-day (2 jueces + veredicto de conformidad); comprobación en contexto nuevo de requisitos de dominio; /processes:check y /business-rules:check.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Experimento T-351: sigue doc-14. Experimento: vía directa con plan — no usar SDD (orden explícita del owner, 2026-11-03).

Security review (2026-11-03): 0 hallazgos confirmados. 1 PLAUSIBLE bajo, previo al cambio y fuera de alcance por decisión del owner: los field schemas de customFieldValues no declaran la back-relation al padre, así que REST puede traversar customFieldValues → <padre> → … → partnerPaymentMethods sin @Format y devolver el texto CIFRADO (nunca el plano). Nace en la plantilla del generador (packages/cli) y afecta a todo tipo enmascarado.

Evidencia de los criterios:
- #1: partner-payment-method.aurora.yaml (type: encrypted ×4); e2e persistence: las columnas descifran al valor original.
- #2: e2e reads (GraphQL find/findById/get/paginate, relación partnerPaymentMethods, REST findById/paginate/create/update); grep sin consumidores de descifrado. BR-BPP-PARTNER-PAYMENT-METHOD-001.
- #3: migración 20261103092323_partner-payment-method-bank-data-encrypted (4× ALTER ... TYPE text); db:check sin drift.
- #4: /security-review sin hallazgos confirmados; 1 PLAUSIBLE previo fuera de alcance → T-357.
- #5: procesos de business-partner-portal sin cambios (/processes:check); reglas actualizadas BR-BPP-PARTNER-PAYMENT-METHOD-001 (/business-rules:check).
- DoD: e2e 16/16 (comando de test de la tarea); Prettier y hr:lint-barrels en verde; PR #633.

Experimento T-351 — judgment-day: ronda 1, 2 hallazgos graves verificados (CRITICAL: espejo del packager sin regenerar; WARNING real: contradicción en el manual); ronda 2 (nuevo juicio), 0.

## Registro de ejecución

- **Modo:** supervisada — mode:supervised: cifrado en reposo con decisiones de diseño reservadas al owner
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 6 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #633
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-03T10:56:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
