## 1. Snapshot baseline del catálogo BR (pre-refactor)

> NOTA DE DISEÑO: `generate-index.ts` escribe `generatedAt: new Date().toISOString()` en cada run (y `docs/business-rules/INDEX.md` la línea `- Generado: ...`). Ese es el ÚNICO campo intencionalmente volátil. Todas las comparaciones "byte-equal" de este change deben NORMALIZAR ese campo (enmascararlo a un valor fijo o eliminar la línea) antes de hashear. Comparar el archivo crudo siempre fallaría por el timestamp.

- [x] 1.1 Ejecutar `pnpm br:generate`, luego capturar `blueprint/business-rules-index.json` con `generatedAt` normalizado (p. ej. `jq 'del(.generatedAt)'` o sustituir por un placeholder fijo) y guardar el SHA-256 del resultado normalizado como baseline del snapshot test (ubicación temporal no committeada)
- [x] 1.2 Capturar `docs/business-rules/INDEX.md` de la misma manera, eliminando/normalizando la línea `- Generado:` antes de hashear, para comparación posterior

## 2. Extracción de `scripts/_catalog-runtime/`

- [x] 2.1 Crear directorio `scripts/_catalog-runtime/` con archivo README breve documentando el propósito (lógica común a BR y HR; no usar para utilidades no relacionadas con catálogos)
- [x] 2.2 Crear `scripts/_catalog-runtime/types.ts` con `ParsedFile`, `ParsedRule`, `CatalogIndex`, `IndexedRule`, `RuleState`, `RuleSeverity` genéricos (sin referencias a BR ni HR)
- [x] 2.3 Crear `scripts/_catalog-runtime/repo-root.ts` con `findRepoRoot()` extraído de `scripts/business-rules/parse-catalog.ts` (búsqueda por `package.json.name === 'aurora-catalyst'`)
- [x] 2.4 Crear `scripts/_catalog-runtime/frontmatter.ts` con `normalizeFrontmatter()` (Date → ISO string) extraído del mismo archivo
- [x] 2.5 Crear `scripts/_catalog-runtime/parse.ts` con `parseCatalog(opts)` aceptando `repoRoot` y un array `globs` configurable; el regex de extracción de reglas debe ser genérico `^##\s+([A-Z]{2,}-[A-Z0-9-]+)\s+—\s+(.+?)\s*$` (admite BR-, HR- y prefijos futuros)
- [x] 2.6 Asegurar que `scripts/_catalog-runtime/index.ts` exporta los símbolos públicos del runtime

## 3. Refactor de `scripts/business-rules/` para usar el runtime compartido

- [x] 3.1 Reescribir `scripts/business-rules/types.ts` re-exportando de `../_catalog-runtime/types` (mantener cualquier tipo específico de BR si lo hubiera)
- [x] 3.2 Reescribir `scripts/business-rules/parse-catalog.ts` para que `parseCatalog()` invoque la función del runtime con `globs: ['blueprint/*/business-rules/*.md']` y mantenga la firma pública previa
- [x] 3.3 Confirmar que `generate-index.ts`, `validate-catalog.ts`, `check.ts`, `validate-citations.ts`, `audit.ts`, `document.ts`, `promote.ts` siguen importando de `./parse-catalog` y `./types` sin cambios de comportamiento (imports indirectos al runtime)
- [x] 3.4 Snapshot test: ejecutar `pnpm br:generate` post-refactor y comparar el `blueprint/business-rules-index.json` resultante (con `generatedAt` normalizado igual que en 1.1) contra el baseline; abortar si difieren en cualquier byte del contenido normalizado (whitespace, key order, valores). SHA-256 sobre el contenido normalizado
- [x] 3.5 Snapshot test: lo mismo para `docs/business-rules/INDEX.md` (línea `- Generado:` normalizada) contra el baseline de la tarea 1.2

## 4. Schema HR y documentación

- [x] 4.1 Crear `docs/harness-rules/_schema.json` partiendo del BR schema con: `scope` añadido (enum `project | bc-bound | multi-bc`, required), `bounded_contexts.minItems: 0`, `aggregates` movido de required a opcional, `additionalProperties: false` mantenido, resto idéntico (`last_updated`, `keywords`, `paths` con los mismos patterns)
- [x] 4.2 Crear `docs/harness-rules/README.md` (al menos esqueleto inicial): convenciones globales del catálogo HR — IDs en mayúsculas, prosa en español, identificadores/keys/citas en inglés, keywords bilingües, scope semantics, mezcla deliberada de idiomas; replicar la estructura del README de BR adaptando lo específico de HR

## 5. Scripts CLI de HR

- [x] 5.1 Crear `scripts/harness-rules/generate-index.ts` consumiendo `_catalog-runtime` con `globs: ['blueprint/harness-rules/*.md', 'blueprint/*/harness-rules/*.md']`; produce `blueprint/harness-rules-index.json` + `docs/harness-rules/INDEX.md`; exit 1 en duplicados o frontmatter inválido (mismo comportamiento que BR)
- [x] 5.2 Crear `scripts/harness-rules/validate-catalog.ts` validando contra `docs/harness-rules/_schema.json`; exit 0/1/2 según limpio/errores/warnings (paridad con br:validate)
- [x] 5.3 Crear `scripts/harness-rules/check.ts` con los mismos modos que `br:check`: positional `<topic-prefix>`, positional `HR-<...>`, `--branch <name>`, `--pr <number>`, sin args (working tree)
- [x] 5.4 Implementar el filtrado multi-BC en `generate-index.ts`: una regla con `scope: multi-bc` y N entries en `bounded_contexts` solo se incluye si TODOS los directorios `blueprint/<bc>/` existen
- [x] 5.5 Implementar la exclusión automática de bc-bound: si el glob `blueprint/*/harness-rules/*.md` retorna un archivo cuyo `<bc>` no tiene directorio `blueprint/<bc>/` (caso edge: directorio huérfano), el archivo se ignora silenciosamente (no debería ocurrir en práctica, pero el código debe ser defensivo)

## 6. Pnpm scripts y pre-commit hook

- [x] 6.1 Añadir a `package.json` tres scripts: `hr:generate`, `hr:validate`, `hr:check` apuntando a los archivos de la tarea 5
- [x] 6.2 Extender `.husky/pre-commit` con un bloque paralelo al de business-rules: detecta cambios en `blueprint/harness-rules/**/*.md` o `blueprint/*/harness-rules/**/*.md` (`git diff --cached --name-only --diff-filter=ACMR | grep ...`), corre `pnpm hr:generate && pnpm hr:validate`, hace `git add` de `blueprint/harness-rules-index.json` y `docs/harness-rules/INDEX.md`, aborta si falla con status 1
- [x] 6.3 Verificar que el hook tratamiento de exit 2 (warnings) sigue la misma política que BR (no bloquea commit, solo informa)

## 7. Estructura inicial del catálogo HR (directorios)

- [x] 7.1 Crear directorio `blueprint/harness-rules/` (los archivos individuales vienen en la tarea 8)

## 8. Seed rules (6 archivos topic, todas `scope: project`, `state: active`)

- [x] 8.1 Crear `blueprint/harness-rules/modules.md` con `HR-MODULES-001 — Shadow Module Antipattern`. Fuente: `~/.claude/projects/-Users-carlos-Projects-aurora-aurora-catalyst/memory/feedback_shadow_module_antipattern.md`. Frontmatter: `scope: project, bounded_contexts: [], last_updated: <hoy>, keywords: ["shadow module", "módulo sombra", "generated", ".origin", "module duplicate"], paths: ["backend/src/@app/**/*.module.ts", "backend/src/@api/**/*.module.ts", "frontend/src/app/modules/admin/apps/**/*.module.ts"]`. Cuerpo: Enunciado, Casos exhaustivos (decision matrix), Anchor patterns, Reglas relacionadas (link a HR-CODEGEN-001). Marcar `[VERIFICAR 2026-05-28]` la existencia de `.claude/hooks/architecture-checkpoint.ts`
- [x] 8.2 Crear `blueprint/harness-rules/bridges.md` con `HR-BRIDGES-001 — Cross-BC ports y adapters viven en @bridges/`. Fuente: `feedback_cross_bc_adapter_location.md` + `openspec/specs/cross-bc-ports/spec.md`. Paths: `["backend/src/@bridges/**", "backend/src/@app/**/infrastructure/adapters/**", "backend/src/@api/**/infrastructure/adapters/**"]`. Cuerpo debe documentar la divergencia intencional respecto al DDD canónico (Evans/Vernon) y la justificación enforce-by-linter
- [x] 8.3 Crear `blueprint/harness-rules/generated-code.md` con `HR-CODEGEN-001 — Generated files son editables; .origin reconcilia`. Fuente: parte 1 de `feedback_generated_editable_and_ports_default.md`. Cuerpo debe explicar el sistema three-way merge (current edit / .origin / new template) y la cabecera `@aurora-catalyst-generated` como metadata no como valla. Referencia cruzada a HR-MODULES-001
- [x] 8.4 Crear `blueprint/harness-rules/ports-adapters.md` con `HR-PORTS-001 — Default a ports/adapters para deps cross-layer @aurora ↔ app`. Fuente: parte 2 del mismo memo. Cuerpo: ejemplo canónico (`CurrentAccountService` port en @aurora + `CurrentAccountIamAdapter` en app, wired en `aurora.provider.ts`). Decision matrix: tabla "@aurora necesita X de app" → "port + adapter SÍ" vs "código IAM-coupled directo en @aurora → NO"
- [x] 8.5 Crear `blueprint/harness-rules/dev-modes.md` con `HR-MODES-001 — Solution mode = YAGNI sobre el campo afectado`. Fuente: `feedback_solution_mode_yagni.md`. Cuerpo debe incluir el ejemplo concreto (`scopeOptions` patch específico vs loop genérico) y la regla "si el bug es upstream, Framework mode"
- [x] 8.6 Crear `blueprint/harness-rules/types-acl.md` con `HR-ACL-001 — Sin ACLs fake via as unknown as double cast`. Fuente: `feedback_no_fake_acl_double_cast.md`. Cuerpo debe documentar que `@api/graphql` es el tipo canónico en Aurora (no DTO transport-only) y citar el ejemplo de `IamAccountLoaderAdapter` 2026-05-25. Decision matrix: narrowing puntual local SÍ vs interface local + double cast NO

## 9. Verificación end-to-end

- [x] 9.1 Ejecutar `pnpm hr:generate` y confirmar que produce `blueprint/harness-rules-index.json` con exactamente 6 reglas activas (todas las HR-XXX-001 listadas) y `docs/harness-rules/INDEX.md` humano legible
- [x] 9.2 Ejecutar `pnpm hr:validate` y confirmar exit code 0 (sin errores, sin warnings — los paths declarados en `Implementa` de las seed rules deben resolver)
- [x] 9.3 Ejecutar `pnpm hr:check HR-MODULES-001` y confirmar que imprime metadata completa de la regla
- [x] 9.4 Ejecutar `pnpm br:generate` y verificar con `diff` (sobre el contenido normalizado, `generatedAt` excluido) que `blueprint/business-rules-index.json` coincide con el baseline de la tarea 1.1 (segunda validación tras todos los cambios, complementaria a la tarea 3.4)
- [x] 9.5 Hacer un commit de prueba que toque una HR (p. ej. añadir un keyword en `modules.md`) y verificar que el hook regenera+valida+stagea correctamente

## 10. Hygiene final

- [x] 10.1 Verificar existencia real del hook `.claude/hooks/architecture-checkpoint.ts`; si no existe, eliminar la referencia de `HR-MODULES-001` y dejar el `[VERIFICAR]` resuelto en sentido negativo (anchor pattern degrada a vigilancia manual / grep)
- [x] 10.2 Confirmar que el README de `docs/harness-rules/` enlaza al README de `docs/business-rules/` para que el desarrollador descubra ambos catálogos
- [x] 10.3 Limpiar los archivos baseline temporales de la tarea 1 (no deben quedar committeados)
