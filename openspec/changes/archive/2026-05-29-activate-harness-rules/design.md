## Context

El catálogo Harness Rules (HR) ya está implementado y committeado (rama `feat/harness-rules-catalog`): 6 reglas core, runtime compartido `scripts/_catalog-runtime/` (incluido `glob.ts` con `rulesByPath`/`globToRegex`), CLIs `hr:generate|validate|check`, schema con base `$ref` compartida, pre-commit. Pero nadie lo consulta automáticamente.

El sistema Business Rules (BR) ya está activado en tres capas, y este change las replica para HR usándolas como plantilla:

```
              PROMPT-TIME                PROPOSE-TIME              WRITE-TIME
          (UserPromptSubmit)           (/opsx:propose)            (PreToolUse)
                  │                          │                         │
  BR   inject-prompt-context.ts      openspec/config.yaml      architecture-checkpoint.ts
       (carga BR index, top-3,      ("Business rules          (bloquea 1er Write a fichero
        footer "memoria")            affected", HALT en        NUEVO bajo @(api|app|aurora|
                                     CONTRADICT)               bridges) — por ESTRUCTURA)
                  │                          │                         │
  HR   + bloque HR separado,        + bloque SIBLING          + AÑADE HR-IDs al mensaje
       framing CONSTRAINT,           harness_rules:,           del gate (read-only byPath);
       presupuesto propio            "Harness rules            + NUEVO content-guard que
                                     applicable",              BLOQUEA patrones mecánicos
                                     COMPLY/VIOLATE             (HR-ACL-001) catalog-driven
```

Hallazgo de la exploración que condiciona el diseño: `architecture-checkpoint.ts` decide por **forma del path** (existe `.aurora.yaml`, subdir de capa) y **no consulta ningún catálogo**. Es structure-aware, no rule-aware. Convertirlo en rule-aware es barato porque `scripts/_catalog-runtime/glob.ts` ya expone el matcher por path.

## Goals / Non-Goals

**Goals:**

- Activar HR en las tres capas (prompt, propose, write) preservando 100% el comportamiento BR.
- Dientes REALES solo donde el enforcement es seguro (patrones de contenido sin ambigüedad), advisory donde es semántico.
- Content-guard **catalog-driven**: añadir una regla mecánica nueva debe ser una edición de catálogo, no de código del hook.
- Skill `harness-rules-guard` que guíe a la IA con la semántica correcta (COMPLY/VIOLATE), no la de BR.

**Non-Goals:**

- NO bloquear reglas semánticas (MODULES/BRIDGES/PORTS/CODEGEN/MODES) por path — produciría falsos positivos.
- NO `/harness-rules:document` ni `/harness-rules:promote` ni scripts audit/document/promote (slice S4).
- NO migración masiva de memorias engram→catálogo (slice S5).
- NO tocar el catálogo HR existente (reglas, parser, índice, validate, check) salvo el campo `detect` aditivo.
- NO alterar el comportamiento observable del sistema BR.

## Decisions

### Decisión 1 — Enforcement de dos niveles: advisory para semántico, dientes para mecánico

**Elegimos**: las reglas se enforcan según su detectabilidad, no uniformemente.

- **Advisory** (HR-MODULES-001, HR-BRIDGES-001, HR-PORTS-001, HR-CODEGEN-001, HR-MODES-001): la skill + la inyección en prompt + la mensajería del checkpoint las ponen delante de la IA, que aplica el juicio. Sin bloqueo automático.
- **Dientes de contenido** (HR-ACL-001 y futuras reglas mecánicas): un hook `PreToolUse` escanea el contenido del `Write`/`Edit`/`MultiEdit` y bloquea (exit 2) si matchea un patrón sin ambigüedad.

**Por qué no bloqueo por path para las semánticas**: `HR-MODULES-001` prohíbe módulos SOMBRA, no la creación de `*.module.ts` (catalyst los genera, los devs añaden flows legítimos). Un glob no puede distinguir intención. `HR-BRIDGES-001` prohíbe cross-BC en `@app/`, pero existen adapters within-BC legítimos ahí. Bloquear por path sobre-bloquearía operaciones normales. La detección semántica requiere juicio → capa advisory.

**Alternativas consideradas:**
- (A) Bloqueo duro por path en el checkpoint para todas las HR blocking → rechazado: falsos positivos sobre módulos/adapters legítimos.
- (B) Todo advisory (cero dientes) → rechazado: desaprovecha el enforcement seguro de HR-ACL-001, que es trivialmente content-detectable.
- (C) Dos niveles (advisory + dientes de contenido) ← elegido.

### Decisión 2 — Content-guard catalog-driven vía campo `detect` en la regla

**Elegimos**: el patrón mecánico vive en la regla HR (campo opcional `detect`), se propaga al índice, y el hook lo lee. El hook no conoce reglas a mano.

Forma propuesta del campo (frontmatter de la regla, opcional):
```yaml
detect:
  pattern: 'as unknown as'   # substring o regex
  message: 'HR-ACL-001: usa el tipo canónico de @api/graphql o un ACL real (zod), no un double cast.'
```
Se propaga a `harness-rules-index.json` (`byId[id].detect`). El content-guard recorre `byId`, filtra reglas con `detect` y `state: active`, y bloquea el Write cuyo contenido matchee.

**Tradeoff documentado:**
- Catalog-driven (elegido): añadir una regla mecánica = editar el `.md` de la regla. El hook es genérico. **Es infra del harness = Framework mode** ("core = no parche" — `HR-PORTS-001`/criterio del proyecto). Coste: una propiedad opcional más en el schema HR + propagación en build/generate.
- Hardcodear `as unknown as`→HR-ACL-001 en el hook (YAGNI con 1 regla): más simple hoy, pero el hook conocería reglas a mano y cada regla mecánica nueva sería una edición de código. Rechazado por altitud.

**Detalle de matching**: por defecto `pattern` se trata como substring literal (seguro, sin sorpresas de regex). Si una regla necesita regex, se documenta una convención (p. ej. `pattern_type: regex`) — pero para HR-ACL-001 el substring `as unknown as` basta.

### Decisión 3 — Inyección en prompt: extender el hook existente, bloque separado, presupuesto propio

**Elegimos**: `inject-prompt-context.ts` carga TAMBIÉN el índice HR e inyecta un bloque etiquetado aparte.

- **Un solo hook** (no un segundo `npx tsx` por cada prompt; el timeout es 5s y dos cold-starts lo presionan).
- **Bloque separado** con framing de CONSTRAINT (las HR gobiernan lo que vas a tocar) — NO el footer de BR ("reglas son memoria, no enforcement"), que es la filosofía opuesta.
- **Presupuesto top-N propio** para HR, para que no compita con BR por los 3 slots. El scoring por keyword se reutiliza; el match por path es débil a prompt-time (el hook tiene el prompt, no el fichero) así que HR se prioriza por keyword bilingüe (que las 6 reglas tienen rico).
- Si el índice HR no existe (`existsSync` false), el hook degrada al comportamiento BR puro.

**Alternativa**: un segundo hook dedicado → rechazado por el coste de doble spawn en cada prompt.

### Decisión 4 — Checkpoint rule-aware: enriquecer mensaje, NO añadir bloqueos

**Elegimos**: cuando `architecture-checkpoint.ts` YA bloquea (su gate estructural existente), su mensaje añade los HR-IDs cuyo `byPath` matchea el fichero, reusando `rulesByPath`/`globToRegex` del runtime.

- Cero condiciones de bloqueo nuevas → cero falsos positivos nuevos.
- El gate estructural sigue disparando igual; solo gana contexto ("HR-BRIDGES-001 gobierna este path — léela antes de crear el fichero").
- Lookup read-only del índice HR; si no existe, el mensaje degrada al actual.

### Decisión 5 — Propose: guía HR plegada en `context:`/`rules`, semántica COMPLY/VIOLATE

**Elegimos**: plegar la guía de conflict-detection HR DENTRO del `context:` y de `rules.proposal` (las claves que OpenSpec inyecta), NO como un bloque top-level `harness_rules:` separado.

- **Por qué NO un bloque `harness_rules:` top-level**: OpenSpec valida `config.yaml` contra un schema Zod que solo reconoce `schema` / `context` / `rules`; una clave desconocida se ignora SILENCIOSAMENTE → la guía quedaría inerte (no llega a `openspec instructions`). Esto se descubrió durante apply: un primer intento con bloque sibling pasaba `openspec validate` pero NO inyectaba la guía. Verificación correcta = `openspec instructions proposal --change <ready> --json` contiene la guía en `context`/`rules`.
- **Gotcha YAML asociado**: las entradas de `rules:` son plain scalars; un `: ` (colon-space) sin comillas dentro de una entrada (p. ej. `COMPLY:`, `detect: {`) hace que YAML la parsee como mapa y OpenSpec descarte `context`/`rules` ENTEROS (BR incluido), también en silencio. Las entradas HR se redactan en prosa sin colon-space. (El contenido con `: ` SÍ es seguro dentro del bloque literal `context: |`.)
- La IA, al proponer, carga el índice HR, encuentra las HR activas cuyo `byPath` matchea los paths del change, y declara `## Harness rules applicable` (tras `## Business rules affected`) con COMPLY / VIOLATE / DEROGATE por regla.
- **HALT solo en VIOLATE de una HR blocking**: el usuario elige derogar la HR (decisión arquitectónica), crear una excepción, o justificar que no hay conflicto.
- **NO** se reutiliza `mantiene/deroga/extiende` de BR ni el lifecycle `/promote`: las HR no se cristalizan por-change, son constraints estables. El bloque BR de `context`/`rules` se preserva verbatim.

**Alternativa**: extender la sección "Business rules affected" de BR → rechazado: encaje semántico pobre (lifecycles distintos).

## Risks / Trade-offs

- **[Riesgo]** Regresión del comportamiento BR al extender los hooks compartidos (`inject-prompt-context.ts`, `architecture-checkpoint.ts`) → **Mitigación**: tasks de verificación que confirman que, con índice HR ausente o vacío, los hooks producen exactamente la salida BR previa; y que el bloque BR de `config.yaml` queda intacto.

- **[Riesgo]** Falsos positivos del content-guard → **Mitigación**: solo patrones mecánicos sin ambigüedad; `detect.pattern` como substring literal por defecto; cada regla aporta su `message`. Empezamos con un único patrón (HR-ACL-001). El guard solo aplica a reglas `state: active` con `detect`.

- **[Riesgo]** El campo `detect` rompe `hr:generate`/`hr:validate` o el conteo de 6 reglas → **Mitigación**: `detect` es opcional (`additionalProperties: false` debe permitirlo explícitamente en el schema); las 6 reglas existentes no lo declaran (salvo que se añada a HR-ACL-001); task verifica 6 reglas y exit 0 tras el cambio de schema.

- **[Riesgo]** El content-guard escanea TODO el contenido de cada Write/Edit → coste en el hot path → **Mitigación**: el escaneo es un `String.includes` por patrón activo (hoy 1); trivial. Timeout 5s holgado.

- **[Trade-off]** `as unknown as` como substring podría matchear dentro de un comentario o string que legítimamente lo mencione (p. ej. ESTE proposal, o el propio cuerpo de HR-ACL-001). **Aceptado con mitigación**: el guard es para código fuente bajo paths de la regla (`paths:` de HR-ACL-001 = `backend/src/@app/**`, `@bridges/**`); no escanea markdown ni `.claude/`. El propio content-guard.ts y los hooks (en `.claude/hooks/`) quedan fuera del path de HR-ACL-001, así que mencionarlo en código del hook no se auto-bloquea.

## Migration Plan

Aditivo, sin migración de datos ni breaking changes:

1. Extender schema HR con `detect` opcional; `pnpm hr:generate` lo propaga al índice (6 reglas siguen; HR-ACL-001 gana `detect`).
2. Crear el content-guard + registrarlo en `settings.json`.
3. Extender los dos hooks compartidos (degradación limpia si el índice HR falta).
4. Añadir el bloque `harness_rules:` a `config.yaml`.
5. Crear la skill `harness-rules-guard`.
6. Rollback: revertir el commit; los hooks compartidos vuelven a su forma BR-only, el catálogo HR sigue consultable (S1+S2 intactos).

## Open Questions

Ninguna que bloquee. Para slices posteriores:
- ¿Conviene que el content-guard soporte `pattern_type: regex` además de substring? (hoy innecesario, HR-ACL-001 es substring).
- ¿La sección `## Harness rules applicable` debería ser exigida también en S4 por `/harness-rules:promote`? (S4).
