---
id: T-403
title: Migrar el lint de packages/cli de ESLint a oxlint
status: Done
assignee: []
created_date: '2026-11-15T08:53:00Z'
updated_date: '2026-11-15T10:56:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
dependencies: []
references:
  - T-393
  - T-174
priority: low
type: chore
ordinal: 275001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el CLI es la única pieza con lint en CI que sigue en ESLint, y su versión ya no tiene soporte. Subir a eslint-config-oclif 7 exige ESLint 10 y TypeScript 6 y añade 1535 errores de estilo.
Evidencia: npm marca eslint@9.39.5 como «This version is no longer supported» (medido 2026-11-15). backend y packages/core-back usan oxlint --type-aware desde T-174. Medición de T-393: con eslint-config-oclif 7 y ESLint 10, el lint pasa de 0 a 1535 errores (comentario del 2026-11-14 en T-393).
Hecho cuando: pnpm cli:test ejecuta oxlint en lugar de ESLint, con 0 errores, y ESLint sale de las dependencias del CLI.

Supervisada: cambia packages/cli/package.json y packages/cli/pnpm-lock.yaml, que ningún carril del despachador puede escribir.

Test command: pnpm cli:test

Files to touch:
- packages/cli/package.json
- packages/cli/pnpm-lock.yaml
- packages/cli/eslint.config.mjs
- packages/cli/.oxlintrc.json
- packages/cli/CLAUDE.md
- packages/cli/src/
- packages/cli/test/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Inventario anotado en la tarea: cada regla de eslint-config-oclif 6 activa hoy en el CLI, con su equivalente en oxlint o «sin equivalente», antes de cambiar la configuración
- [x] #2 packages/cli ejecuta oxlint --type-aware con un .oxlintrc.json propio, como backend y packages/core-back
- [x] #3 eslint, eslint-config-oclif, eslint-config-prettier y @eslint/compat salen de devDependencies, y eslint.config.mjs se elimina
- [x] #4 Las excepciones actuales se conservan: ignores del espejo de plantillas (src/templates/{backend,frontend}/{application,packages}, src/templates/monorepo), camelcase en src/deploy/adapters y src/sheets, no-await-in-loop en src/sheets
- [x] #5 pnpm cli:test pasa y su posttest ejecuta oxlint con 0 errores
- [x] #6 packages/cli/CLAUDE.md describe el lint con oxlint
- [x] #7 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #8 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Inventario T-403: eslint-config-oclif 6 → oxlint 1.83

Medido el 2026-11-15 con eslint --print-config sobre src/index.ts y test/deploy/curl-config.test.ts, contra oxlint --rules.
Reglas activas: 353 (315 error, 38 warn; * = warn). Con equivalente en oxlint: 296. Sin equivalente: 57.
Salida actual de pnpm lint: 0 errores, 128 avisos (max-nested-callbacks 70, complexity 24, max-params 20, otros 14).
Excepciones por ruta: src/deploy/adapters apaga camelcase y n/no-unsupported-features/node-builtins; src/sheets apaga además no-await-in-loop; test/ apaga @typescript-eslint/no-unused-expressions.

### @stylistic (2)
- @stylistic/padding-line-between-statements → sin equivalente
- @stylistic/spaced-comment → sin equivalente

### @typescript-eslint (22)
Mismo nombre en oxlint (typescript/<regla>): ban-ts-comment, no-duplicate-enum-values, no-empty-object-type, no-explicit-any, no-extra-non-null-assertion, no-misused-new, no-namespace, no-non-null-asserted-optional-chain, no-require-imports, no-this-alias, no-unnecessary-type-constraint, no-unsafe-declaration-merging, no-unsafe-function-type, no-wrapper-object-types, prefer-as-const, prefer-namespace-keyword, triple-slash-reference
- @typescript-eslint/no-array-constructor → eslint/no-array-constructor
- @typescript-eslint/no-dupe-class-members → eslint/no-dupe-class-members
- @typescript-eslint/no-unused-expressions → eslint/no-unused-expressions
- @typescript-eslint/no-unused-vars → eslint/no-unused-vars
- @typescript-eslint/no-useless-constructor → eslint/no-useless-constructor

### eslint (146)
Mismo nombre en oxlint (eslint/<regla>): accessor-pairs, array-callback-return, arrow-body-style, block-scoped-var, complexity*, constructor-super, default-case-last, eqeqeq, for-direction, func-name-matching, func-names, getter-return, grouped-accessor-pairs, guard-for-in, max-depth*, max-lines*, max-nested-callbacks*, max-params*, new-cap, no-alert, no-array-constructor, no-async-promise-executor, no-await-in-loop, no-bitwise, no-caller, no-case-declarations, no-class-assign, no-compare-neg-zero, no-cond-assign, no-const-assign, no-constant-binary-expression, no-constant-condition, no-constructor-return, no-control-regex, no-debugger, no-delete-var, no-dupe-else-if, no-dupe-keys, no-duplicate-case, no-else-return, no-empty, no-empty-character-class, no-empty-pattern, no-empty-static-block, no-eq-null, no-eval, no-ex-assign, no-extend-native, no-extra-bind, no-extra-boolean-cast, no-extra-label, no-fallthrough, no-func-assign, no-global-assign, no-implicit-coercion, no-implicit-globals, no-implied-eval, no-import-assign, no-inner-declarations, no-invalid-regexp, no-irregular-whitespace, no-iterator, no-label-var, no-labels, no-lone-blocks, no-lonely-if, no-loss-of-precision, no-misleading-character-class, no-multi-assign, no-multi-str, no-new, no-new-func, no-new-native-nonconstructor, no-new-wrappers, no-nonoctal-decimal-escape, no-obj-calls, no-object-constructor, no-promise-executor-return, no-proto, no-prototype-builtins, no-regex-spaces, no-restricted-globals, no-restricted-imports, no-return-assign, no-script-url, no-self-assign, no-self-compare, no-sequences, no-setter-return, no-shadow-restricted-names, no-sparse-arrays, no-template-curly-in-string, no-this-before-super, no-throw-literal, no-unassigned-vars, no-undef, no-unmodified-loop-condition, no-unneeded-ternary, no-unreachable, no-unreachable-loop, no-unsafe-finally, no-unsafe-negation, no-unsafe-optional-chaining, no-unused-labels, no-unused-private-class-members, no-useless-backreference, no-useless-call, no-useless-catch, no-useless-computed-key, no-useless-concat, no-useless-escape, no-useless-rename, no-useless-return, no-var, no-void, no-warning-comments*, no-with, object-shorthand, one-var, operator-assignment, prefer-arrow-callback, prefer-const, prefer-destructuring, prefer-exponentiation-operator, prefer-numeric-literals, prefer-object-has-own, prefer-object-spread, prefer-promise-reject-errors, prefer-regex-literals, prefer-rest-params, prefer-spread, radix, require-yield, symbol-description, unicode-bom, use-isnan, valid-typeof, yoda
- camelcase → sin equivalente
- dot-notation → typescript/dot-notation (type-aware)
- no-buffer-constructor → unicorn/no-new-buffer
- no-dupe-args → error de sintaxis del parser de oxc (módulos estrictos)
- no-octal → error de sintaxis del parser de oxc (módulos estrictos)
- no-octal-escape → error de sintaxis del parser de oxc (módulos estrictos)
- no-return-await → typescript/return-await (type-aware; regla deprecada en ESLint)
- no-undef-init → unicorn/no-useless-undefined (parcial)

### import (7)
Mismo nombre en oxlint (import/<regla>): default, export, namespace, no-duplicates*, no-named-as-default*, no-named-as-default-member*
- import/no-unresolved → tsc lo cubre en el build (TS2307)

### jsdoc (24)
Mismo nombre en oxlint (jsdoc/<regla>): check-access*, check-property-names*, check-tag-names*, empty-tags*, implements-on-classes*, no-defaults*, require-param-description*, require-param-name*, require-property*, require-property-description*, require-property-name*, require-property-type*, require-returns-description*, require-yields*
- jsdoc/check-alignment* → sin equivalente
- jsdoc/check-param-names* → sin equivalente
- jsdoc/check-types* → sin equivalente
- jsdoc/check-values* → sin equivalente
- jsdoc/multiline-blocks* → sin equivalente
- jsdoc/no-multi-asterisks* → sin equivalente
- jsdoc/no-undefined-types* → sin equivalente
- jsdoc/require-returns-check* → sin equivalente
- jsdoc/require-yields-check* → sin equivalente
- jsdoc/valid-types* → sin equivalente

### mocha (13)
- mocha/consistent-spacing-between-blocks → sin equivalente
- mocha/handle-done-callback → sin equivalente
- mocha/max-top-level-suites → sin equivalente
- mocha/no-empty-description → sin equivalente
- mocha/no-exclusive-tests* → sin equivalente en oxlint; lo cubre mocha --forbid-only en el script test
- mocha/no-exports → sin equivalente
- mocha/no-global-tests → sin equivalente
- mocha/no-nested-tests → sin equivalente
- mocha/no-pending-tests* → sin equivalente
- mocha/no-return-and-callback → sin equivalente
- mocha/no-sibling-hooks → sin equivalente
- mocha/no-skipped-tests* → sin equivalente
- mocha/no-top-level-hooks* → sin equivalente

### n (12)
Mismo nombre en oxlint (node/<regla>): no-exports-assign
- n/no-deprecated-api → typescript/no-deprecated (type-aware, más amplia)
- n/no-extraneous-import → sin equivalente
- n/no-extraneous-require → sin equivalente
- n/no-missing-require → tsc lo cubre en el build (TS2307)
- n/no-process-exit → unicorn/no-process-exit
- n/no-unpublished-bin → sin equivalente
- n/no-unpublished-import → sin equivalente
- n/no-unpublished-require → sin equivalente
- n/no-unsupported-features/es-builtins → sin equivalente
- n/no-unsupported-features/node-builtins → sin equivalente
- n/process-exit-as-throw → sin equivalente

### perfectionist (19)
- perfectionist/sort-array-includes → sin equivalente
- perfectionist/sort-classes → sin equivalente
- perfectionist/sort-decorators → sin equivalente
- perfectionist/sort-enums → sin equivalente
- perfectionist/sort-exports → sin equivalente
- perfectionist/sort-heritage-clauses → sin equivalente
- perfectionist/sort-imports → sin equivalente
- perfectionist/sort-interfaces → sin equivalente
- perfectionist/sort-intersection-types → sin equivalente
- perfectionist/sort-jsx-props → sin equivalente
- perfectionist/sort-maps → sin equivalente
- perfectionist/sort-named-exports → sin equivalente
- perfectionist/sort-named-imports → sin equivalente
- perfectionist/sort-object-types → sin equivalente
- perfectionist/sort-objects → sin equivalente
- perfectionist/sort-sets → sin equivalente
- perfectionist/sort-switch-case → sin equivalente
- perfectionist/sort-union-types → sin equivalente
- perfectionist/sort-variable-declarations → sin equivalente

### unicorn (108)
Mismo nombre en oxlint (unicorn/<regla>): catch-error-name, consistent-empty-array-spread, consistent-existence-index-check, consistent-function-scoping, error-message, escape-case, explicit-length-check, filename-case, import-style, new-for-builtins, no-abusive-eslint-disable, no-anonymous-default-export, no-array-callback-reference, no-array-for-each, no-array-method-this-argument, no-array-reduce, no-await-in-promise-methods, no-console-spaces, no-document-cookie, no-empty-file, no-hex-escape, no-instanceof-array, no-invalid-fetch-options, no-invalid-remove-event-listener, no-length-as-slice-end, no-lonely-if, no-magic-array-flat-depth, no-negated-condition, no-negation-in-equality-check, no-new-array, no-new-buffer, no-object-as-default-parameter, no-process-exit, no-single-promise-in-promise-methods, no-static-only-class, no-thenable, no-this-assignment, no-typeof-undefined, no-unnecessary-await, no-unreadable-array-destructuring, no-unreadable-iife, no-useless-fallback-in-spread, no-useless-length-check, no-useless-promise-resolve-reject, no-useless-spread, no-useless-switch-case, no-useless-undefined, no-zero-fractions, numeric-separators-style, prefer-add-event-listener, prefer-array-find, prefer-array-flat, prefer-array-flat-map, prefer-array-index-of, prefer-array-some, prefer-at, prefer-blob-reading-methods, prefer-code-point, prefer-date-now, prefer-default-parameters, prefer-dom-node-append, prefer-dom-node-dataset, prefer-dom-node-remove, prefer-dom-node-text-content, prefer-event-target, prefer-export-from, prefer-global-this, prefer-includes, prefer-keyboard-event-key, prefer-logical-operator-over-ternary, prefer-math-min-max, prefer-math-trunc, prefer-modern-dom-apis, prefer-modern-math-apis, prefer-module*, prefer-native-coercion-functions, prefer-negative-index, prefer-node-protocol, prefer-number-properties, prefer-object-from-entries, prefer-optional-catch-binding, prefer-prototype-methods, prefer-query-selector, prefer-reflect-apply, prefer-regexp-test, prefer-set-has, prefer-set-size, prefer-spread, prefer-string-raw, prefer-string-replace-all, prefer-string-slice, prefer-string-starts-ends-with, prefer-string-trim-start-end, prefer-structured-clone, prefer-ternary, prefer-top-level-await, prefer-type-error, relative-url-style, require-array-join-separator, require-number-to-fixed-digits-argument, switch-case-braces, text-encoding-identifier-case, throw-new-error
- unicorn/expiring-todo-comments → sin equivalente
- unicorn/no-array-push-push → sin equivalente
- unicorn/no-for-loop → sin equivalente
- unicorn/no-unnecessary-polyfills → sin equivalente
- unicorn/prefer-switch → sin equivalente

## Decisiones T-403 (2026-11-15)

- Conjunto de reglas: paridad (opción A, decisión del propietario). .oxlintrc.json lista las reglas con equivalente; la categoría correctness queda apagada para que la lista sea el conjunto completo.
- n/no-deprecated-api: sin equivalente (decisión del propietario). typescript/no-deprecated no es equivalente: vigila las APIs obsoletas de todas las librerías, no solo las de Node, y daba 3 errores fuera de alcance (GoogleAuth credentials en src/sheets/domain/auth.ts, sortKeys de js-yaml en src/sheets/sync/sheet-to-yaml.ts).
- unicorn/consistent-function-scoping: apagada en test/. La versión de oxlint marca los helpers declarados dentro de un describe, que la regla de ESLint aceptaba.
- camelcase y n/no-unsupported-features/node-builtins no tienen equivalente en oxlint: sus excepciones de src/deploy/adapters y src/sheets ya no hacen falta. no-await-in-loop sigue apagada en src/sheets.
- pnpm lint usa --disable-nested-config: el espejo src/templates/backend/application/.oxlintrc.json carga jsPlugins que el CLI no instala.
- Prettier: el CLI no lo instala y 429 de 516 ficheros .ts no lo cumplen hoy; solo se formateó el fichero nuevo .oxlintrc.json.

Evidencia: pnpm cli:test → 5164 passing; posttest oxlint --type-aware --disable-nested-config src/ test/ → 0 errores, 144 avisos (ESLint: 0 errores, 128 avisos).

## Cierre T-403 (2026-11-15)

- AC 7: sin cambios. catalyst-docs-from-spec modo B: el lint interno del CLI no cambia lo que ve o hace un desarrollador que usa Catalyst, y el sitio de docs no menciona ESLint del CLI (rg sin resultados en src/content/docs).
- AC 8: sin cambios. No existe blueprint/cli/ (ni processes.yaml ni business-rules) y no hay reglas BR-CLI en blueprint/business-rules-index.json.
- DoD 2: Prettier aplicado al fichero nuevo .oxlintrc.json; el CLI no instala Prettier y 429 de 516 ficheros .ts ya no lo cumplían, así que no se reformatean. pnpm hr:lint-barrels: 38 hallazgos previos, todos en frontend/, 0 en packages/cli.
- Revisión: juez ciego judgment-day + /code-review medium. Verificados y corregidos: lint sobre . (ESLint cubría bin/ y scripts/) y unrs-resolver fuera de allowBuilds. Segunda ronda: aprobado. pnpm cli:test final: 5164 passing, oxlint 0 errores.
- PR: https://github.com/avvale/aurora-catalyst/pull/715

## Registro de ejecución

- **Modo:** supervisada — cambia packages/cli/package.json y packages/cli/pnpm-lock.yaml, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #715
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-15T10:56:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
