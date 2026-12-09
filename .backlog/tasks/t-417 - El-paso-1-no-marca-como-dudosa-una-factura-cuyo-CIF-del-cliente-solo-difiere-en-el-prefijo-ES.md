---
id: T-417
title: >-
  El paso 1 no marca como dudosa una factura cuyo CIF del cliente solo difiere
  en el prefijo ES
status: Done
assignee: []
created_date: '2026-11-17T15:05:00Z'
updated_date: '2026-11-17T16:58:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
priority: medium
type: bug
ordinal: 289001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Incidente medido el 2026-11-17 en ACME development (dev): la factura 2026/000017 (id 4442ed56-4b46-4aab-a0f8-11a8763d0685, factura del proveedor I00000000000001) va a IN_REVIEW con DOUBTFUL_DOCUMENT. El modelo del paso 1 (claude-haiku-5-5, step-one-v6) leyó el CIF del cliente impreso como ESA70000021, lo comparó con el de la sociedad I001 (A70000021) y devolvió MODEL_NEEDS_REVIEW: «confirma cuál es el correcto». El paso 2 concilió la duda (reconciled: true), pero por -044/-053 un documento dudoso va siempre a revisión hasta que una persona la acepta.

El mismo PDF en local (2026/000007), con el mismo modelo, el mismo prompt y la misma sociedad, no levantó ninguna duda: el modelo no es determinista, y el prompt no le dice que ES + CIF es el mismo identificador (formato NIF-IVA intracomunitario).

El prompt del paso 1 dice hoy «The tax id of our company is <tin>: it is the customer, never the supplier» (business-partner-portal-anthropic-build-step-one-request.function.ts:83) sin decir que un prefijo de país no es una discrepancia. Ya existe una normalización de equivalencias de CIF (businessPartnerPortalTinKeys) que el paso 1 no usa.

Cambiar el prompt obliga a subir BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION (BR-BPP-PURCHASE-INVOICE-HEADER-069).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/

Files to touch:
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts
- blueprint/business-partner-portal/business-rules/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Con el CIF de la sociedad A70000021, el CIF del cliente leído como ESA70000021 no es por sí solo un motivo de duda del paso 1
- [x] #2 Una diferencia real del CIF del cliente (otro número) sigue siendo un motivo de duda
- [x] #3 La versión del prompt del paso 1 sube (step-one-v7) y las lecturas nuevas la registran en extractedData.readings
- [x] #4 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #5 Manual de business-partner-portal revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
Experimento T-351: sigue doc-14 (vía directa con plan).

1. Catálogos consultados
- Reglas de negocio: BR-BPP-SUPPLIER-DOCUMENT-027 (caso 4: needsReview = true da MODEL_NEEDS_REVIEW), BR-BPP-PURCHASE-INVOICE-HEADER-069 (la versión del prompt va en readings; subirla al cambiar el prompt), BR-BPP-PURCHASE-INVOICE-HEADER-003 (equivalencia de CIF por claves), -059 (el resolver asigna la sociedad por CIF de cliente) y -005 (el veredicto manda a revisión un CIF de cliente sin sociedad). Sin contradicción.
- Reglas del harness por byPath del fichero: HR-BARRELS-001..005, HR-MODES-001, HR-CODEGEN-001, HR-PERSISTENCE-001, HR-FLOWS-001, HR-ACL-001. El cambio solo toca el texto del prompt y una constante: ninguna aplica.

2. Declaraciones
- Procesos afectados: None (el flujo de extracción no cambia de pasos; se revisa con /processes:check).
- Reglas de negocio: Nueva BR-BPP-SUPPLIER-DOCUMENT-0NN que extiende -027: el prompt del paso 1 dice al modelo que una diferencia del CIF del cliente con el de nuestra sociedad no es motivo de needsReview, porque esa comparación la hace el código (-059 asigna por CIF; -005 manda a revisión un CIF de cliente sin sociedad). mantiene -069 (sube a step-one-v7).
- Reglas del harness: None.

3. Diseño
- A (elegido, acordado en las notas): el prompt excluye el CIF del cliente de los motivos de needsReview y nombra que lo comprueba el código. Pro: un solo dueño determinista de la comparación (businessPartnerPortalTinsMatch); el modelo no decide equivalencias. Contra: depende de que el modelo obedezca la instrucción; se acepta, igual que el resto del prompt.
- B (descartado): enseñar al modelo que ES + CIF es el mismo identificador. Duplica en lenguaje natural la regla -003 y deja otras diferencias (puntuación, otros prefijos) a su criterio.
- C (descartado): filtrar en el mapeo los reviewReason que hablan del CIF. reviewReason es texto libre: un filtro por texto es frágil y ocultaría dudas reales.
- AC #2 queda cubierto por el código: un CIF de cliente de otro número coincide con otra sociedad (se reasigna, -059) o con ninguna (CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY, revisión, -005), además del aviso LEGAL_ENTITY_TIN_MISMATCH de la previsualización.
- Test: spec existente business-partner-portal-anthropic-build-step-one-request.function.spec.ts. Runner: pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/

4. Pasos (TDD)
1. Test rojo: con legalEntityTin, el texto de la petición dice que una diferencia del CIF del cliente no es motivo de needsReview y que lo comprueba el código; la versión es step-one-v7. Sin legalEntityTin, la frase no aparece.
2. Implementación: frase en userText (o en SYSTEM_PROMPT si se decide fijar el prefijo cacheable; preferir userText para no repetir la condición), versión step-one-v7, @rule de la regla nueva en el JSDoc de la constante.
3. Regla nueva en blueprint/business-partner-portal/business-rules/supplier-document.md con catalyst-business-rules-guard (sin promote), índice regenerado y br:validate sin avisos.
4. AC #4 y #5: /processes:check, /business-rules:check y revisión del manual con catalyst-user-manual.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Medido el 2026-11-17: el código ya compara el CIF del cliente con el de la sociedad usando businessPartnerPortalTinsMatch (business-partner-portal-tin-keys.function.ts), que quita el prefijo de país; lo usa la derivación de la revisión (derive-purchase-invoice-review.function.ts:417). La duda nace en el modelo (needsReview de texto libre), no en el código. Dirección acordada: el prompt del paso 1 dice que una diferencia en el CIF del cliente no es motivo de needsReview, porque esa comparación la hace el código de forma determinista. No se enseña al modelo la regla del prefijo.

Evidencia de los criterios (PR #739):
- AC #1: frase en userText dentro del bloque legalEntityTin (build-step-one-request.function.ts:86); regla BR-BPP-SUPPLIER-DOCUMENT-032 caso 1; tests en el spec :120.
- AC #2: lo cubre el código, no el modelo: resolveLegalEntity (resolve.service.ts:360-409) y el veredicto (CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY → revisión, BR-...-HEADER-005); otra sociedad única → reasignación (-059, confirmada como correcta por el propietario el 2026-11-17). Documentado en -032 casos 1-3.
- AC #3: step-one-v7 (function.ts:19), registrado en extractedData.readings (anthropic-invoice-ocr.service.ts:70, map-invoice-ocr-result-to-purchase-invoice.function.ts:290-295); test 'pins the prompt version recorded in every reading'.
- AC #4: procesos sin cambios (processes:validate OK, el diff no cambia pasos); reglas actualizadas BR-BPP-SUPPLIER-DOCUMENT-032 (nueva), -030 (solo punteros Implementa/Tests).
- AC #5: manual sin cambios (supplier-document.md habla de «la lectura pide revisión» en general).
- DoD: 200 tests pasan; Prettier y hr:lint-barrels limpios; br:validate 0 avisos; PR #739.

Experimento T-351 (doc-14), hallazgos graves verificados por ronda:
- Ronda 1 (judgment-day 1 juez + /code-review medium): 4 graves verificados (espejo del CLI sin regenerar; puntero de test roto en -030; versión v6 en -030 Implementa y en CONTEXT.md) + 1 sugerencia aplicada (casos de -032 incompletos). 4 descartados por YAGNI.
- Ronda 2 (rejuicio acotado): 0.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised; tarea de solución del experimento T-351 en sesión
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #739
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-17T16:58:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
