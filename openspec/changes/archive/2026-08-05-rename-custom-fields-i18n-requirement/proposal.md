# Rename: título del requisito de i18n de custom-fields

## Why

El título del requisito de i18n en `openspec/specs/custom-fields/spec.md` sigue nombrando
`search_text`, la columna legacy que el propio cuerpo del requisito prohíbe (su Scenario
"El naming físico no descompone el número" exige que ninguna columna se llame `search_text`;
la columna real es `label_i18n_search_text` desde la migración del change
`2026-08-05-align-custom-field-option-i18n`). El título no se corrigió en ese change a
propósito: el header debía permanecer byte-idéntico para que la fusión del archive emparejara
la op `MODIFIED`. Quedó registrado como follow-up (tasks 10.5 de ese archive) para un change
posterior con op `RENAMED` — este.

## What Changes

- Renombrar el requisito `### Requirement: Convención de i18n de datos para label_i18n,
  search_text y translated_locales` a `### Requirement: Convención de i18n de datos para
  label_i18n, label_i18n_search_text y translated_locales` mediante una op `RENAMED`.
- Sin cambios de código: el cuerpo del requisito, sus Scenarios, el schema físico y el
  generador ya usan `label_i18n_search_text`.

## Impact

- Specs afectadas: `custom-fields` (solo el header de un requisito).
- Código afectado: ninguno.

## Business rules affected

Ninguna — el rename no altera semántica; BR-TOOLS-CUSTOM-FIELD-001/-004/-005 no citan el
título del requisito.

## Harness rules applicable

Ninguna — no se toca código gobernado por el catálogo de harness rules.
