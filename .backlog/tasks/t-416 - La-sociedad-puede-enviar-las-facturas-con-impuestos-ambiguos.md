---
id: T-416
title: La sociedad puede enviar las facturas con impuestos ambiguos
status: Done
assignee: []
created_date: '2026-11-17T11:02:00Z'
updated_date: '2026-11-17T13:58:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
references:
  - T-211
priority: medium
type: feature
ordinal: 288001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una factura con un impuesto ambiguo (dos o más candidatos del catálogo para su porcentaje) va siempre a revisión, aunque la sociedad tenga activa «Enviar con impuestos sin casar». Esa opción solo cubre cero candidatos, y el usuario no ve la diferencia en el formulario.

Evidencia: factura 2026/000005 (6e3de46b-3653-4e72-8e12-ae46016ccef6), sociedad con send_with_unmatched_taxes = true; trazas TAX_AMBIGUOUS al 0 % con 5 candidatos (ES_VAT_INTRACOM_P, ES_VAT_REVCHARGE_P, ES_VAT_IMPSERV_P, ES_PASSTHROUGH_PASSTHROUGH_P, ES_VAT_EXEMPT_P). Regla: BR-BPP-PURCHASE-INVOICE-HEADER-045 (una fila ambigua va siempre a revisión); código: business-partner-portal-purchase-invoice-tax-rules.function.ts.

Hecho cuando: la sociedad tiene una opción «Enviar con impuestos ambiguos» que deja seguir la factura con un impuesto ambiguo, y las dos opciones explican en una «i» qué cubre cada una.

Experimento T-351: sigue doc-14.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- blueprint/business-partner-portal/
- blueprint/business-rules-index.json
- backend/src/@app/business-partner-portal/
- backend/src/@api/business-partner-portal/
- backend/src/@api/graphql.ts
- backend/src/@config/
- frontend/src/app/domains/admin/apps/business-partner-portal/
- frontend/src/app/aurora.types.ts
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La sociedad tiene la opción sendWithAmbiguousTaxes («Enviar con impuestos ambiguos», por defecto false) en su formulario, junto a sendWithUnmatchedTaxes
- [x] #2 Con sendWithAmbiguousTaxes desactivada, una fila ambigua manda la factura a revisión como hoy, y la traza registra sent: false — documentado en BR-BPP-PURCHASE-INVOICE-HEADER-077
- [x] #3 TAX_AMOUNT_MISMATCH y TOTAL_AMOUNT_MISMATCH siguen mandando la factura a revisión con cualquier valor de las dos opciones
- [x] #4 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #5 Manual de business-partner-portal revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #6 Con sendWithAmbiguousTaxes activa, una fila de impuesto con dos o más candidatos no manda la factura a revisión y su traza TAX_AMBIGUOUS registra sent: true — documentado en BR-BPP-PURCHASE-INVOICE-HEADER-077, que deroga y sustituye a -045
- [x] #7 Una fila ambigua enviada llega al ERP sin código de impuesto, igual que una fila sin casar — documentado en BR-BPP-PURCHASE-INVOICE-HEADER-078, que extiende -074
- [x] #8 Las dos opciones muestran una «i» que dice qué cubre cada una: cero candidatos frente a dos o más (texto corto decidido por el propietario el 2026-11-17; la aritmética la explica el manual)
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
Experimento T-351: sigue doc-14.

### 1. Consulta de catálogos

Reglas de negocio:
- BR-BPP-PURCHASE-INVOICE-HEADER-045 (activa, blocking): la fila ambigua va siempre a revisión (casos 5, 12, 18, 20). El cambio la contradice: se deroga y se crea -077 (convención 7). Contradicción resuelta por el propietario (2026-11-17).
- -010 ya está derogada (cadena -010 → -019 → -045).
- -074 (sumas): una fila sin impuesto del catálogo suma su cuota leída. No cambia; ninguna regla activa enuncia el payload de envío → nueva -078 que la extiende.
- Se mantienen: -011, -074, -057, BR-BPP-LEGAL-ENTITY-001…004. Ids libres: -077, -078.

Reglas del harness (byPath): HR-CODEGEN-001, HR-FLOWS-001, HR-PERSISTENCE-001, HR-ACL-001, HR-BARRELS-002/005, HR-BRIDGES-004, HR-ARTIFACTS-001 (informational). Ningún VIOLATE.

### 2. Declaraciones

- Procesos afectados: None.
- Reglas de negocio:
  - deroga -045.
  - Nueva -077 (sustituye a -045): fila sin casar exige revisión salvo sendWithUnmatchedTaxes = true; fila ambigua salvo sendWithAmbiguousTaxes = true; los hallazgos aritméticos exigen revisión siempre. Conserva los criterios de casado de -045. Casos 5/12/18/20 desdoblados por el flag nuevo; caso de independencia entre flags; caso 23 con ambos flags true → TAX_ERROR.
  - Nueva -078 (extiende -074): en el envío cada fila lleva porcentaje, cuota e isWithholding, nunca código; una fila sin impuesto del catálogo (sin casar, o ambigua enviada) es retención solo si su cuota tiene el signo contrario al de su base.
  - Citas @rule: -045 → -077 en tax-rules.function.ts (l.86, l.195) y tax-validation.service.ts (l.39); añadir -077 en derive-purchase-invoice-review.function.ts; añadir -078 en send-payload.service.ts.
- Reglas del harness: todas COMPLY (regen con --force y conciliación de .origin trozo a trozo; sin handler nuevo; sin relación cross-BC; espejo con su script).

### 3. Diseño

a) Un único punto de decisión: regla 1 de businessPartnerPortalValidatePurchaseInvoiceTaxes. Rama ambigua: detail { ...row, candidateCodes, sent: sendWithAmbiguousTaxes } y requiresReview ||= !sendWithAmbiguousTaxes. Reglas 2 y 3 sin cambios (criterio aritmético sin código nuevo).
b) Consumidores medidos: requiresReview solo lo lee TaxValidationService.main (pone/quita TAX_ERROR), último control de PROCESSING; reprocesar hereda. El guardado no escribe issues (-057). La revisión (preview/save) solo usa traces → warnings. Nadie lee `sent`. El payload ya trata taxId null igual (sin código nuevo).
c) Tipo del legalEntity de la derivación: reutilizar BusinessPartnerPortalPurchaseInvoiceTaxRulesInput['legalEntity'] (elimina el literal duplicado) frente a añadir el campo en los dos tipos. Elegido el primero.
d) «i»: widget.hint en los dos campos (front-presentation.md:266; precedente sap-pull-source.module.yaml:45).
e) Maquetación del grupo configuration: renumerar detailSort — mailboxId 15/6, archiveFileStorageId 16/6; sendWithUnmatchedTaxes 17/6, sendWithAmbiguousTaxes 18/6; rowAmountTolerance 19/4, totalAmountTolerance 20/4, isActive 21/4. Los dos interruptores quedan juntos (criterio #1).
f) Tests: TDD en backend; ficheros generados exentos. Vitest scoped; frontend con --include y --watch=false.

### 4. Pasos

0. worktree-link, pnpm install, pnpm --dir packages/cli install, pnpm cli:build.
1. YAML legal-entity: campo sendWithAmbiguousTaxes (boolean, default false, description, widget.hint); hint y descripción precisada en sendWithUnmatchedTaxes; renumerar detailSort.
2. YAML purchase-invoice-trace: descripciones de TAX_AMBIGUOUS y de detail (sent).
3. Regen back+front de legal-entity y back de purchase-invoice-trace con --force; conciliar .origin fichero a fichero; revertir seed/navigation/icons si aparecen; graphql.ts y aurora.types.ts actualizados.
4. Migración: pnpm db:generate --name add-legal-entity-send-with-ambiguous-taxes; pnpm db:check (un ADD COLUMN boolean default false not null).
5. i18n frontend en/es: SendWithAmbiguousTaxes, SendWithUnmatchedTaxesHint, SendWithAmbiguousTaxesHint. Backend i18n: ninguna clave.
6. Suite de legal-entity en verde (fixture del create handler si el DTO lo exige).
7. TDD regla 1 (tax-rules.function.spec.ts): rojo con sent en ambiguos, describe nuevo (flag on → sin revisión y sent: true; independencia de flags en los dos sentidos; TAX_AMOUNT_MISMATCH y TOTAL_AMOUNT_MISMATCH con ambos flags on → revisión); verde en la función.
8. TDD tax-validation.service: ambiguo con flag on → traza sent: true y clear TAX_ERROR; pasar el flag.
9. TDD review-context.service y derive-purchase-invoice-review: el flag viaja; warning TAX_AMBIGUOUS con sent true.
10. Payload: solo JSDoc y @rule -078 (los tests de 'an unmatched row' ya fijan taxId null).
11. Catálogo de reglas: derogar -045 → -077; escribir -077 y -078; br:generate, br:validate, br:check.
12. Manual es/en: legal-entity.md (tabla Configuración) y purchase-invoice-header.md («Error de impuestos»); pnpm manual:compile.
13. Frontend: specs de legal-entity en verde, build, comprobación visual con pnpm dev desde el worktree.
14. Suite del BC (Test command), Prettier por workspace y lint de barrels.
15. Espejo del packager: node scripts/packager/publish.mjs, commit aparte chore(cli).
16. Cierre: /processes:check, /business-rules:check, criterios #7 y #8; judgment-day (un juez, veredicto doble) + /code-review medium. /security-review no aplica.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios:
- #1 blueprint/business-partner-portal/legal-entity.module.yaml (sendWithAmbiguousTaxes, defaultValue false, detailSort 18 junto a 17); migración 20261117111849_add-legal-entity-send-with-ambiguous-taxes (ADD COLUMN boolean DEFAULT false NOT NULL, aplicada en local); formulario comprobado en el navegador.
- #2 tax-rules.function.spec.ts 'goes to review with sent false when the legal entity does not send ambiguous taxes' y 'is not covered by the unmatched flag: ambiguous still goes to review'; tax-validation.service.spec.ts 'sets TAX_ERROR and traces sent false…'; BR-077 casos 5/12/18/20.
- #3 'still raises TAX_AMOUNT_MISMATCH on an ambiguous row sent anyway' y 'still raises TOTAL_AMOUNT_MISMATCH with both flags on'; BR-077 caso 23.
- #4 /processes:check: business-partner-portal sin cambios. /business-rules:check: actualizados BR-BPP-PURCHASE-INVOICE-HEADER-045 (derogada), -077, -078; br:validate 0 errores 0 avisos.
- #5 actualizado: manual/{es,en}/legal-entity.md (Configuración) y manual/{es,en}/purchase-invoice-header.md (Error de impuestos); manual:compile OK.
- #6 tax-rules.function.ts:252-260 (requiresReview ||= !sendWithAmbiguousTaxes; sent en la traza); 'goes on, with sent true and the candidates…' y 'sets no TAX_ERROR and traces sent true…'; BR-077.
- #7 send-payload.service.ts (sin código de impuesto; isWithholding por signo para taxId null), @rule -078; tests 'an unmatched row'; BR-078.
- #8 widget.hint en los dos campos; SendWithUnmatchedTaxesHint / SendWithAmbiguousTaxesHint en es/en; comprobado en el navegador.

Tests: pnpm --filter aurora-back test src/@app/business-partner-portal/ → 159 ficheros, 2422 tests en verde; specs front de legal-entity 27 en verde; build front OK. e2e no ejecutados (aplican migraciones a la base compartida).

Experimento T-351 (doc-14) — judgment-day:
- Ronda 1 (dos jueces, la diff lleva migración): 0 hallazgos graves verificados. code-review medium: 1 verificado (e2e mailbox-catalog sin el campo obligatorio) + 3 sugerencias verificadas (textos de la «i» por posición, CONTEXT.md, «Sin casar» en -077). Corregidos.
- Ronda 2 (un juez, solo la corrección): 0 hallazgos; las 4 resueltas.
- Después, a petición del propietario: textos de la «i» acortados (criterio #8 ajustado).

## Registro de ejecución

- **Modo:** supervisada — trabajada en sesión interactiva; migración de la base de datos local y comprobación visual
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #738
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-17T12:13:00Z

---

Criterio de la «i» ajustado por el propietario: textos cortos, sin la explicación de la aritmética (el tooltip no admite saltos de línea ni tiene ancho máximo).

---

created: 2026-11-17T13:58:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
