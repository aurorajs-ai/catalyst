# Tasks: add-barrels-lint-guard

## 1. Core del lint (TDD — la matriz de la regla es la suite)

- [x] 1.1 Escribir tests EN ROJO para `unitOf()` y `resolveSpecifier()` (`node --import tsx --test scripts/harness-rules/lint-barrels.test.ts`): unidades backend `@api|@app|@bridges/<bc>/<module>` y `@aurora/modules/<module>`, unidad frontend `bounded-contexts/<bc>/<module>`, targets sin unidad (`@api/graphql`, `x.module.ts`, seeds, `@aurora/services/*`), resolución de alias por tsconfig paths y de relativos desde el fichero origen
- [x] 1.2 Implementar `unitOf()` y `resolveSpecifier()` hasta verde
- [x] 1.3 Tests EN ROJO para `extractSpecifiers()`: import estático, `export … from`, `import('…')` con literal, `jest.mock('…')`, con número de línea; ignora specifiers no literales
- [x] 1.4 Implementar `extractSpecifiers()` hasta verde
- [x] 1.5 Tests EN ROJO para `classifyImport()` (casos 1–9 de HR-BARRELS-001, nombrados por caso) y para los 3 chequeos estructurales de HR-BARRELS-002 (barrel con adapter filtrado; `…/adapters` fuera de composition roots; barrel de BC en `@bridges`)
- [x] 1.6 Implementar clasificación + chequeos 002 hasta verde

## 2. CLI del script

- [x] 2.1 Tests EN ROJO para el orquestador: modo lista-de-ficheros vs modo full, severidad/estado leídos de `cliter/harness-rules-index.json` (blocking→exit 1, informational→exit 2, limpio→0, regla no-active→chequeos apagados), sección informativa aparte para ficheros `@aurora-catalyst-generated` que nunca contribuye al exit code
- [x] 2.2 Implementar `main` + formato de salida accionable (regla, fichero:línea, barrel sugerido) hasta verde; añadir alias `hr:lint-barrels` a `package.json` raíz

## 3. Barrido backend (gate por task: suite scoped en verde + tsc)

- [x] 3.1 Migrar los ~18 sitios de `@app/o-auth/flows/**` que deep-importan los 3 create-services de token a los barrels `@app/o-auth/access-token|credential|refresh-token` (verificar antes que cada barrel exporta el service; caso 4 si no), migrando `jest.mock` e `import type` de los specs en el mismo paso; `npx jest src/@app/o-auth/flows` + `tsc --noEmit` en verde
- [x] 3.2 Crear sub-barrel `backend/src/@aurora/modules/authentication/domain/index.ts` (solo `resolve-authentication-mode`; patrón `domain/ports`) y migrar `o-auth-get-jwks.handler.ts` a `@aurora/modules/authentication/domain` — NUNCA al barrel raíz (arrastra `authentication.module` + guards, HR-MODGRAPH-001); suite de get-jwks + tsc en verde
- [x] 3.3 Exponer `MailerSMTPTransportService` en `modules/mailer/index.ts` (caso 4) y migrar `@config/mailer/mailer-transport.module.ts` al barrel; tsc en verde

## 4. Barrido frontend (gate por task: tests/build front en verde)

- [x] 4.1 Exponer en los `index.ts` de los módulos BC destino los símbolos hoy importados por deep-path relativo (list-configs, `*.columns`, `*.graphql` de `iam/permission`, `iam/permission-role`, `iam/tenant`, `o-auth/application`, `o-auth/scope`…) — caso 4
- [x] 4.2 Migrar los sitios del caso 8 (escapes relativos cross-módulo en `bounded-contexts/iam|o-auth`) al barrel del módulo destino; los que vuelven al propio módulo o apuntan a `layout/` NO se tocan; `pnpm front:test` (scoped si es posible) + build en verde

## 5. Integración de superficies

- [x] 5.1 Ejecutar `pnpm hr:lint-barrels` (full) y dejar el repo en exit 0 — cualquier violación residual del censo se corrige aquí
- [x] 5.2 Añadir bloque al `.husky/pre-commit`: lint de los `.ts` staged (mismo estilo que `run_catalog`; exit 1 aborta, exit 2 no bloquea); probar con un commit de fixture en violación
- [x] 5.3 Crear adaptador `.claude/hooks/lint-barrels.ts` (PostToolUse Write|Edit|MultiEdit en `.claude/settings.json`): `decision:"block"` solo ante violación blocking, `additionalContext` para informational, fail-open ante crash/ficheros fuera de alcance; probar en vivo (pipe-test con payload sintético + edición real con violación, como se hizo con el hook de Prettier)
- [x] 5.4 Citar el script en `### Implementa` de `cliter/harness-rules/barrels.md` (edición no semántica) y ejecutar `pnpm hr:generate && pnpm hr:validate`

## 6. Gates de verificación (contexto fresco, NO el implementador)

- [x] 6.1 `/security-review` sobre el diff del cambio — el barrido toca paths de `o-auth/` e `iam/` (superficie por path; cambios de forma de import, se espera limpio); corregir hallazgos confirmados antes del siguiente gate
- [x] 6.2 `/code-review` (cambio Medium) sobre el diff completo; juzgar calidad de tests del core ("¿fallaría este test si rompo la lógica que cubre?"); corregir hallazgos confirmados
