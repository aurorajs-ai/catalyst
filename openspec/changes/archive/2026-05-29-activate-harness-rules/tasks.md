## 1. Baseline de comportamiento BR (pre-cambio, para regresión de hooks)

- [x] 1.1 Capturar la salida actual de `inject-prompt-context.ts` para un prompt de prueba que matchee una BR (con el catálogo BR vacío hoy, la salida es el caso "sin reglas"): ejecutar el hook con un stdin JSON de prueba y guardar stdout como baseline temporal (no committeado)
- [x] 1.2 Capturar el mensaje actual de `architecture-checkpoint.ts` para un Write de prueba a un fichero nuevo bajo `backend/src/@app/<bc>/...`: ejecutar el hook con stdin JSON de prueba y guardar stderr + exit code como baseline
- [x] 1.3 Anotar el contenido actual del bloque BR de `openspec/config.yaml` (context + rules) como referencia de "no tocar"

## 2. Schema HR: campo opcional `detect`

- [x] 2.1 Extender `docs/harness-rules/_schema.json`: añadir propiedad opcional `detect` (object con `pattern: string` requerido y `message: string` requerido dentro del object; `additionalProperties: false`). Asegurar que el `additionalProperties: false` del frontmatter raíz admite `detect` explícitamente (añadirlo a `properties`, NO a `required`)
- [x] 2.2 Propagar `detect` al índice en `scripts/harness-rules/generate-index.ts` (en el `readFields`/callback que construye el `IndexedRule`): si la regla declara `detect`, incluirlo en `byId[id].detect`. Si el tipo `IndexedRule` del runtime no lo soporta, añadir `detect?` opcional en `scripts/_catalog-runtime/types.ts` (campo opcional, no rompe BR)
- [x] 2.3 Añadir `detect: { pattern: 'as unknown as', message: '<cita HR-ACL-001>' }` al frontmatter de `blueprint/harness-rules/types-acl.md` (la regla HR-ACL-001)
- [x] 2.4 Ejecutar `pnpm hr:generate && pnpm hr:validate`: confirmar 6 reglas / 6 activas / exit 0, y que `byId['HR-ACL-001'].detect` aparece en `blueprint/harness-rules-index.json`. Confirmar que las otras 5 reglas siguen sin `detect` y validan
- [x] 2.5 Confirmar que el campo `detect` NO altera el índice BR ni `pnpm br:generate` (BR no usa el schema HR; verificar byte-equal BR sigue: JSON 4a966f15…903a33)

## 3. Content-guard (dientes de contenido, catalog-driven)

- [x] 3.1 Crear `.claude/hooks/harness-rules-content-guard.ts` (TS, ejecutable vía `npx tsx`): lee stdin `{ tool_name, tool_input, cwd }`; aplica solo a `Write`/`Edit`/`MultiEdit`; extrae el contenido a escribir (`tool_input.content` para Write, `tool_input.new_string` para Edit, los `edits[].new_string` para MultiEdit)
- [x] 3.2 Cargar `blueprint/harness-rules-index.json` (guardado, con try/catch y degradación si falta — reusar el patrón de loadIndex); recorrer `byId`, filtrar `state === 'active' && detect?.pattern`; para cada uno, si el contenido incluye el `detect.pattern` (substring literal) Y el fichero objetivo matchea el `paths` de la regla (reusar `globToRegex`/`rulesByPath` de `scripts/_catalog-runtime/glob.ts`), bloquear: escribir `detect.message` a stderr + `process.exit(2)`
- [x] 3.3 Asegurar que el guard NO se auto-bloquea ni bloquea markdown: solo dispara cuando el path objetivo cae bajo el `paths` de una regla con `detect` (HR-ACL-001 = `backend/src/@app/**`, `@bridges/**`); ficheros en `.claude/`, `docs/`, `openspec/` quedan fuera
- [x] 3.4 Registrar el hook en `.claude/settings.json` como entrada `PreToolUse` con matcher que cubra `Write|Edit|MultiEdit` (encadenado tras `architecture-checkpoint.ts`; ambos pueden coexistir, cualquiera con exit 2 bloquea)
- [x] 3.5 `npx tsc --strict --noEmit` sobre el hook (sin `as unknown as` — el propio guard debe CUMPLIR HR-ACL-001); cero `any`

## 4. Augmentar architecture-checkpoint con mensajería rule-aware

- [x] 4.1 En `.claude/hooks/architecture-checkpoint.ts`: tras `classifyPath()` y ANTES de construir el mensaje de bloqueo, cargar `blueprint/harness-rules-index.json` (read-only, degradación si falta) y resolver los HR-IDs activos cuyo `byPath` matchee el `file_path` (reusar `rulesByPath`/`globToRegex` del runtime)
- [x] 4.2 Pasar esos HR-IDs a `buildMessage` y añadirlos al texto del bloqueo ("Reglas harness que gobiernan este path: HR-XXX-NNN — consúltalas"). NO añadir ninguna condición de bloqueo nueva: el `process.exit(2)` sigue gobernado SOLO por el gate estructural existente
- [x] 4.3 Verificar regresión: con índice HR ausente/vacío, el mensaje del checkpoint es byte-idéntico al baseline de 1.2; con índice presente y un path no gobernado, tampoco añade ruido; un Write que antes NO se bloqueaba sigue sin bloquearse

## 5. Extender inject-prompt-context con bloque HR

- [x] 5.1 En `.claude/hooks/inject-prompt-context.ts`: tras la carga del índice BR, cargar también `blueprint/harness-rules-index.json` (degradación limpia si falta). NO modificar la lógica de scoring/selección/inyección de BR
- [x] 5.2 Reutilizar el scorer existente para puntuar HR por keyword (y por path si el prompt menciona rutas); seleccionar un top-N HR con presupuesto propio (constante separada, p. ej. `MAX_HR_RULES_INJECTED`)
- [x] 5.3 Inyectar un bloque SEPARADO con cabecera de CONSTRAINT (p. ej. "# Harness rules que gobiernan este trabajo — constraints arquitectónicos, no solo memoria"), distinto del footer de BR. Solo reglas `state === 'active'`
- [x] 5.4 Verificar regresión: con índice HR ausente/vacío, el stdout del hook es byte-idéntico al baseline de 1.1 (comportamiento BR puro preservado)

## 6. Guía HR plegada en context:/rules de config.yaml

- [x] 6.1 Añadir a `openspec/config.yaml` la guía HR plegada en `context:` + `rules.proposal` (las claves que OpenSpec inyecta; un top-level `harness_rules:` se ignora en silencio), sin tocar el bloque BR: instruye a, durante propose, cargar `blueprint/harness-rules-index.json`, matchear `byPath` contra los paths del change, y declarar `## Harness rules applicable` con COMPLY/VIOLATE/DEROGATE por regla
- [x] 6.2 Añadir la regla por-artefacto `proposal`: la sección `## Harness rules applicable` va DESPUÉS de `## Business rules affected`; HALT solo si el approach VIOLA una HR blocking (opciones: derogar / excepción / justificar no-conflicto); si ninguna HR gobierna los paths, escribir `None`
- [x] 6.3 Documentar explícitamente en el bloque que NO se usa `mantiene/deroga/extiende` ni `/harness-rules:promote` (las HR no se cristalizan por-change)
- [x] 6.4 Verificar que el bloque BR de `config.yaml` (context + rules proposal/design/specs/tasks) queda intacto vs la anotación de 1.3, y que `openspec validate` sigue contento con el config

## 7. Skill harness-rules-guard

- [x] 7.1 Crear `.claude/skills/harness-rules-guard/SKILL.md` usando `.claude/skills/business-rules-guard/SKILL.md` como plantilla estructural. Frontmatter con `name`, `description`, `auto_invoke` (triggers: mención de HR-XXX, tocar paths gobernados por HR activas, /opsx:propose, ficheros bajo blueprint/harness-rules/). Cuerpo: framing de CONSTRAINT, entry routes, referencia a `blueprint/harness-rules-index.json` (byPath/byKeyword), convención ID `HR-<TOPIC>-<NNN>`, semántica COMPLY/VIOLATE/DEROGATE, anti-patrones, y la nota de que NO hay lifecycle promote (eso es BR / slice S4)
- [x] 7.2 Crear `.claude/skills/harness-rules-guard/references/` con al menos `format.md` (formato del archivo de regla HR: frontmatter scope/bounded_contexts/paths/keywords, campo opcional `detect`, tabla metadata, Enunciado, Casos exhaustivos como decision matrix, Anchor patterns) y `enforcement.md` (las tres capas de activación + qué reglas son advisory vs content-blocked)
- [x] 7.3 Ejecutar `/skill catalyst-update-skill-registry` (o `pnpm` equivalente / regenerar) para que `.claude/skills/REGISTRY.md` y el footer skills-index de CLAUDE.md incluyan la nueva skill — un registro stale rompe la discovery de la siguiente sesión

## 8. Verificación end-to-end

- [x] 8.1 Content-guard: simular un Write a `backend/src/@app/foo/bar.ts` con contenido que incluye `as unknown as` → confirmar exit 2 + mensaje cita HR-ACL-001. Simular el mismo contenido en un fichero bajo `.claude/` → confirmar exit 0 (fuera de paths de la regla)
- [x] 8.2 Checkpoint: simular Write a fichero nuevo bajo `backend/src/@bridges/x.ts` → confirmar que el mensaje de bloqueo (estructural) ahora cita HR-BRIDGES-001
- [x] 8.3 Inject: simular prompt con "shadow module" → confirmar bloque HR inyectado con framing de constraint, separado del BR
- [x] 8.4 Regresión BR: re-confirmar baselines de 1.1 y 1.2 byte-idénticos con índice HR presente pero no relevante; `pnpm br:generate` byte-equal (JSON 4a966f15…903a33, MD 7588f58b…474f1a); br:validate/check/citations/audit exit 0
- [x] 8.5 `pnpm hr:generate && pnpm hr:validate`: 6 reglas, exit 0, HR-ACL-001 con `detect` en el índice
- [x] 8.6 `npx tsc --strict --noEmit` sobre todos los hooks TS nuevos/modificados; cero `as unknown as` en el código del propio change (dogfooding HR-ACL-001)
- [x] 8.7 `openspec validate activate-harness-rules --strict` y revisión fresca del diff completo antes de cerrar

## 9. Hygiene

- [x] 9.1 Limpiar los ficheros baseline temporales del grupo 1 (no committear)
- [x] 9.2 Confirmar que el footprint del change toca solo `.claude/`, `openspec/config.yaml`, `docs/harness-rules/_schema.json`, `scripts/harness-rules/generate-index.ts`, `scripts/_catalog-runtime/types.ts` (si se tocó), `blueprint/harness-rules/types-acl.md` + índice regenerado; nada bajo `backend/src` ni `frontend/src`
