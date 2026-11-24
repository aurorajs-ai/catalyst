## 0. Preparación

- [x] 0.1 Confirmar que se trabaja en el worktree `.claude/worktrees/feat+skill-trigger-injection` (rama `feat/skill-trigger-injection`), nunca en el checkout principal.
- [x] 0.2 Capturar la baseline verde de los dos runners antes de tocar nada: `pnpm test:hooks` (56/56) y `pnpm test:skills-index` (12/12). Si alguno no está verde, PARAR — no se construye sobre rojo.
- [x] 0.3 Guardar la salida actual del hook para un prompt que case BR y HR (`echo '{"prompt":"…","cwd":"…"}' | npx tsx .claude/hooks/inject-prompt-context.ts`) como referencia de bytes del test de no-regresión de 3.1.

## 1. Vocabulario de disparo en las skills

- [x] 1.1 **Verificar empíricamente la forma del campo (D1)**: añadir `metadata.triggers` como array de strings a UNA skill (`catalyst-langs`), arrancar una sesión y comprobar que el loader de Claude Code no emite warning ni deja de cargar la skill. Si hubiera warning, aplicar el fallback de D1 (string separado por comas) y anotarlo en `design.md` antes de seguir.
- [x] 1.2 Declarar `metadata.triggers` en las 7 skills: `business-rules-guard`, `catalyst-delegation`, `catalyst-langs`, `catalyst-query-dsl`, `catalyst-report-creator`, `catalyst-skill-creator`, `judgment-day`. Criterio de curación (D5): términos discriminantes, ≥4 caracteres, bilingües donde el equipo escribe en ambos idiomas, y NINGUNA palabra genérica (`code`, `file`, `user`, `when`).
- [x] 1.3 Confirmar que `.claude/skills/typescript/SKILL.md` queda SIN el campo, y dejar constancia del porqué en el cuerpo de la skill o en el PR (disparador no discriminante — spec `Indexed skill roster excludes non-discriminating triggers`).
- [x] 1.4 Regenerar `.claude/skills/REGISTRY.md` invocando la skill `catalyst-update-skill-registry` (obligación del `CLAUDE.md` raíz al editar cualquier `SKILL.md`). No editarlo a mano.

## 2. Generación del índice (TDD)

- [x] 2.1 **Test que falla primero** en `.claude/scripts/generate-skills-index.test.ts`: sobre un árbol fixture, el generador emite `.claude/skills-triggers-index.json` con una entrada por `SKILL.md` que declara `metadata.triggers`, cada una con `name`, `path` repo-relativo y `triggers`.
- [x] 2.2 **Test que falla primero**: un `SKILL.md` SIN el campo no produce entrada; y el barrido es data-driven — una skill de ámbito anidado que declare el campo SÍ se indexa (sin lista blanca de nombres ni de ámbitos).
- [x] 2.3 **Test de determinismo que falla primero (D3)**: dos ejecuciones consecutivas sin cambios en los `SKILL.md` producen bytes idénticos. Aserción explícita de que el JSON no contiene timestamp ni contador volátil.
- [x] 2.4 Implementar en `.claude/scripts/generate-skills-index.ts` la lectura de frontmatter de cada `SKILL.md` ya recorrido y la emisión de `.claude/skills-triggers-index.json`, hasta poner en verde 2.1–2.3. Respetar la guarda de entrypoint `isInvokedDirectly` existente.
- [x] 2.5 Ejecutar el generador de verdad (`npx tsx .claude/scripts/generate-skills-index.ts`), commitear el índice resultante y verificar que una segunda ejecución deja el árbol de trabajo limpio (`git status` sin cambios).
- [x] 2.6 `pnpm test:skills-index` en verde, sin regresión de los 12 tests previos.

## 3. Bloque de inyección en el hook (TDD)

- [x] 3.1 **Test de no-regresión que falla primero** en `.claude/hooks/inject-prompt-context.test.ts`: con el índice de skills AUSENTE, la salida del hook para un prompt que casa BR y HR es byte-idéntica a la referencia capturada en 0.3. Este test se escribe ANTES de tocar `scoreRule`.
- [x] 3.2 Extraer `scoreKeywords(keywords, promptLower)` con la semántica exacta de hoy (+3 por término, se ignoran los de <4 caracteres) y hacer que `scoreRule` la use. Verde en 3.1 = refactor puro confirmado.
- [x] 3.3 **Test que falla primero**: `loadJsonIndex<T>(repoRoot, file, guard)` en `scripts/_catalog-runtime/catalog-index.ts` devuelve `null` ante fichero ausente, JSON inválido y forma que no pasa la guarda; y `loadCatalogIndex` reimplementado sobre él conserva su comportamiento actual.
- [x] 3.4 Implementar `loadJsonIndex` + `isSkillTriggerIndex`, reimplementar `loadCatalogIndex` sobre el genérico y exportar lo nuevo desde el barrel `scripts/_catalog-runtime/index.ts`. Verde en 3.3.
- [x] 3.5 **Tests que fallan primero** del scoring de skills: un término declarado suma; la mención literal del nombre de la skill lo pone primero (+50); un término de <4 caracteres no suma; con más de 3 skills puntuando se emiten como mucho 3, ordenadas por score descendente.
- [x] 3.6 **Tests que fallan primero** del contrato fail-open (D7): índice ausente / JSON corrupto / forma inválida / ningún match ⇒ el bloque no emite NADA, el hook sale con código 0 y — a diferencia de HR — NO escribe aviso en stderr.
- [x] 3.7 **Test que falla primero** del contenido del bloque (D6): la salida contiene la ruta del `SKILL.md` y los términos que casaron, NO contiene texto leído del interior del fichero de skill, e incluye la instrucción de leerlo antes de responder.
- [x] 3.8 **Test que falla primero** del orden de bloques: con los tres casando el mismo prompt, el orden en stdout es business rules → harness rules → skills.
- [x] 3.9 Implementar `buildSkillPointersBlock()` en `.claude/hooks/inject-prompt-context.ts` con `MAX_SKILL_POINTERS = 3` y umbral `score > 0`, invocado como tercer bloque en `runInjection()`. Verde en 3.5–3.8.
- [x] 3.10 `pnpm test:hooks` en verde, con los 56 tests previos intactos.

## 4. Arreglos colaterales del harness

- [x] 4.1 Añadir la referencia a `.claude/skills/business-rules-guard/SKILL.md` en los cuatro comandos `.claude/commands/business-rules/{audit,check,document,promote}.md`.
- [x] 4.2 Completar la tabla "Skills (Auto-invoke based on context)" de `frontend/CLAUDE.md` con las filas de `catalyst-form-composer-auditor` y `spartan` (9 → 11 filas). Para `spartan`, respetar la nota de contenido vendorizado que ya está bajo la tabla.
- [x] 4.3 Completar la tabla de `backend/CLAUDE.md` con las filas de `catalyst-cross-bounded-context-ports` y `catalyst-schema-migrations` (8 → 10 filas).
- [x] 4.4 Declarar la frontera bidireccional: una línea de referencia cruzada en el `description` de `frontend/.claude/skills/catalyst-widget-creator/SKILL.md` y de `frontend/.claude/skills/layout-design-system/SKILL.md`, nombrando la otra y la condición que enruta hacia ella.
- [x] 4.5 Añadir el paso obligatorio de búsqueda en archivo (`grep` sobre `openspec/changes/archive/*/design.md` y `*/proposal.md` por keywords del tema) ANTES de plantear opciones, en `.claude/skills/openspec-explore/SKILL.md` Y en `.claude/commands/opsx/explore.md`, **en lockstep** — mismo contenido, misma posición relativa (sección `## OpenSpec Awareness`, antes del framing de opciones). No se resuelve la duplicación entre ambos ficheros: está fuera de alcance.
- [x] 4.6 Regenerar `.claude/skills/REGISTRY.md` con `catalyst-update-skill-registry` tras las ediciones de `SKILL.md` de 4.4 y 4.5.

## 5. Verificación y cierre

- [x] 5.1 Barrido de coherencia sobre `.claude/` usando `rg --hidden` (sin el flag, `rg` omite los dot-dirs y el barrido sale vacío en falso): comprobar que ninguna skill quedó con `triggers` mal formado y que las referencias añadidas en 4.1 resuelven a ficheros existentes.
- [x] 5.2 Ejecutar el suite completo de tooling: `pnpm test:hooks`, `pnpm test:skills-index`, `pnpm test:catalog` y `pnpm test:packager`. El último confirma que el índice nuevo se espeja al scaffold sin romper el drift-check (`.claude/**` se copia por glob, no hay manifiesto que editar). NOTA: `test:packager` requirió correr `node scripts/packager/publish.mjs` para regenerar el mirror de `packages/cli/src/templates/` (el "espejado automático" es automático en el SENTIDO de que no requiere tocar el manifiesto/script — pero sí requiere ejecutar el packager existente, igual que hace `cli-template-drift-check.yml` en CI).
- [x] 5.3 Verificar el disparo de punta a punta: alimentar al hook un prompt sobre idiomas (el fallo real que motivó el change) y confirmar que emite el puntero a `.claude/skills/catalyst-langs/SKILL.md`.
- [x] 5.4 Confirmar que `git status` queda limpio tras un `SessionStart` real — el índice determinista no debe producir diff.
- [x] 5.5 Gate de verificación en CONTEXTO FRESCO, no por quien implementó: `/code-review` sobre el diff del change (tier Medium — varios ficheros dentro de la arquitectura establecida, sin código de dominio). La revisión DEBE juzgar la calidad de los tests, no solo su presencia: para cada test nuevo, "¿fallaría si rompo la lógica que cubre?". Un test tautológico es un hallazgo a corregir. Resultado: 0 hallazgos ≥80 (pasa formalmente); el usuario decidió pulir 6 hallazgos a 75 igualmente antes del PR (ver 5.6).
- [x] 5.6 Corregir los hallazgos confirmados de 5.5 y volver a dejar los cuatro suites en verde. Seis fixes aplicados: (1) unificado el predicado de match (`matchedKeywords`) compartido por `scoreKeywords` y por la etiqueta de `buildSkillPointersBlock`, eliminando el literal duplicado; (2) test TDD de degradación con YAML malformado en `generate-skills-index.test.ts`, en fixture AISLADA (ver nota F3 más abajo sobre el gotcha de caché de `gray-matter` descubierto al endurecer este test); (3) eliminado el trigger `lang` de `catalyst-langs` (disparaba por substring en "language"/"Golang"); (4) el test "index absent" ya no renombra el `.claude/skills-triggers-index.json` real — monta un repo-root mínimo en `mkdtempSync`; (5) documentada en la cabecera del hook la quinta vía de degradación (`isInvokedDirectly()` fallando cierra los tres bloques, no solo uno); (6) filas de `catalyst-widget-creator`/`layout-design-system` en `REGISTRY.md` actualizadas con la frontera cruzada. Índice regenerado y mirrors resincronizados (`node scripts/packager/publish.mjs`); las 4 suites en verde (`test:hooks` 73/73, `test:skills-index` 19/19, `test:catalog` 88/88, `test:packager` 157/157); `git status` limpio tras una regeneración extra.
- [ ] 5.7 Cerrar el ciclo con un PR a `main` desde `feat/skill-trigger-injection` (`superpowers:finishing-a-development-branch`), y ejecutar `/opsx:archive` una vez mergeado.

**Deuda consciente (hallazgo del `/code-review`, score 50, diferido — no corregido en 5.6)**: el test de no-regresión BR/HR (`buildBusinessRulesBlock + buildHarnessRulesBlock stay byte-identical...`) compara contra un fixture (`__fixtures__/br-hr-regression-baseline.txt`) generado a partir del catálogo VIVO (`blueprint/business-rules-index.json` / `blueprint/harness-rules-index.json`), no de un fixture sintético congelado. Si el catálogo real cambia (nueva BR/HR, texto editado) de forma que altere el score o el cuerpo de las reglas `BR-BPP-001`/`BR-BPP-002`/`HR-BARRELS-001`/`HR-BARRELS-002`/`HR-BRIDGES-001` para ese prompt concreto, el test rompe SIN que el hook tenga ningún bug — falso positivo. Se difiere porque: (a) la rotura es rara (~0,4% de los commits tocan esas reglas concretas con ese prompt, estimado por la baja tasa de cambio del catálogo BR/HR), y (b) la reparación es mecánica — regenerar `br-hr-regression-baseline.txt` con el mismo comando de la tarea 0.3 y confirmar que el hook no cambió de comportamiento. Alternativa correcta a futuro (fuera de este change): un fixture BR/HR sintético propio, desacoplado del catálogo real — se deja para un change de mantenimiento del propio test, no bloquea este.

**Nota de handoff**: 5.7 requiere PR + archive tras merge — queda explícitamente para el orquestador/siguiente fase, no para esta sesión de `apply`.

**Nota sobre gates omitidos**: no se añade tarea de `/security-review` — el change no toca la
superficie de seguridad (ni autenticación/autorización, ni secretos o configuración sensible, ni
endpoints públicos, ni uploads, ni queries crudas, ni criptografía/tokens/sesiones). Tampoco se añade
tarea de `/business-rules:promote`: el proposal declara `None` en "Business rules affected". Ni de
harness rules: no existe ciclo de promote para HR y el proposal declara `None`.
