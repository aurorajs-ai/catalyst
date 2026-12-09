## Context

El harness tiene ya un patrón consolidado y probado dos veces para «poner texto en contexto según lo
que el usuario escribe»: **catálogo declarativo → índice JSON generado → hook `UserPromptSubmit` que
puntúa el prompt contra el índice**. Business Rules lo estrenó; Harness Rules lo reutilizó añadiendo
un bloque etiquetado con presupuesto propio (`MAX_HR_RULES_INJECTED`) para no competir por los slots
de BR.

Este change añade el tercer catálogo — las skills — sobre el mismo raíl. Lo relevante del estado
actual, verificado en el worktree:

- `.claude/hooks/inject-prompt-context.ts` — dos bloques (BR, HR). `scoreRule()` puntúa cuatro
  familias: `aggregates` (+10), `bounded_contexts` (+5), `keywords` (+3, ignora términos de <4
  caracteres), mención literal del id (+50). `main()` envuelve todo en `try/catch → exit(0)`.
- `scripts/_catalog-runtime/catalog-index.ts` — `loadCatalogIndex()` es el cargador *fail-open* de
  hooks: `existsSync` + `readFileSync` + `JSON.parse` + guarda estructural profunda, y devuelve
  `null` ante CUALQUIER fallo. Está tipado a `CatalogIndex`.
- `.claude/scripts/generate-skills-index.ts` — corre en `SessionStart`, descubre todos los ámbitos
  (`.claude/` + `CLAUDE.md`) a profundidad arbitraria y recorre sus `.md`. Hoy solo recoge **nombres**
  de fichero para inyectar el índice comprimido en cada `CLAUDE.md`. Tiene guarda de entrypoint
  (`isInvokedDirectly`) y test propio (`pnpm test:skills-index`, 12/12).
- `scripts/packager/monorepo.mjs` — copia `.claude/**` con `fast-glob` y `dot: true`. Los índices de
  BR y HR viven en `blueprint/` y por eso están **enumerados uno a uno** en el manifiesto.

Baselines verdes en el worktree antes de tocar nada: `pnpm test:hooks` 56/56,
`pnpm test:skills-index` 12/12.

## Goals / Non-Goals

**Goals:**

- Que un prompt cuyo texto cae en el territorio de una skill indexada ponga en contexto un **puntero**
  a esa skill, por mecanismo y no por memoria del agente.
- Vocabulario de disparo **declarado en la propia skill**, versionado junto a ella, revisable en un
  diff.
- Índice **generado y determinista**, sin script ni alias `pnpm` nuevos.
- Contrato **fail-open** verificado por test: el hook nunca rompe un prompt.
- **No regresión** de los bloques BR y HR: mismos bytes cuando el índice de skills no aporta nada.

**Non-Goals:**

- Inyectar el **cuerpo** de una skill. Nunca. El bloque emite rutas.
- Indexar `typescript` (disparador no discriminante) ni las skills de ámbito anidado en este change
  (el mecanismo las admite; este change no rellena su campo).
- Resolver la duplicación entre `.claude/skills/openspec-explore/SKILL.md` y
  `.claude/commands/opsx/explore.md`. Se parchean **ambos en lockstep**; unificarlos es otro change.
- Enforcement duro. Un puntero es una instrucción, no un bloqueo. Si el modelo lo ignora, se ve en el
  transcript; no se añade un gate.

## Decisions

### D1 — El vocabulario vive en `metadata.triggers` (array de strings), no en un campo top-level

**Decisión**: cada skill indexada declara

```yaml
metadata:
  author: aurora
  version: '1.0'
  triggers: ['idiomas', 'i18n de datos', 'CommonLang', 'switcher de idioma', …]
```

**Por qué**: `metadata` es el objeto libre que la Agent Skills spec reserva para datos propios del
proyecto, y en este repo **ya transporta metadatos adyacentes al harness** (`auto_invoke`, `author`,
`version`). Un campo top-level nuevo (`triggers:` junto a `name`/`description`/`license`) tocaría la
superficie que el loader de Claude Code sí valida, con riesgo real de warning en el arranque a cambio
de cero beneficio. La regla operativa: **no inventes claves en una superficie ajena que valida; usa la
que la spec declara libre.**

**Alternativa descartada**: derivar las keywords del `description`. Rechazada en el prompt del usuario
y por buena razón técnica — el `description` es prosa persuasiva; convertirla en vocabulario de
matching haría que reescribir una frase cambiara el comportamiento del disparo sin que nadie lo note.

**Verificación requerida (tarea 1.1)**: comprobar empíricamente que el array en `metadata` no produce
warning al cargar la skill. Si lo produjera, el *fallback* es la misma clave con valor string separado
por comas — el generador normaliza ambas formas, así que el cambio sería de una línea en el parser y
cero en las 7 skills.

**Distinción frente a `auto_invoke`**: `auto_invoke` es prosa para el modelo («cuándo invocarme»);
`triggers` es vocabulario para el scorer (términos con umbral). Conviven sin solaparse; no se
sustituye ni se migra ninguno.

### D2 — El índice lo emite el generador que ya existe; sin script nuevo

**Decisión**: `.claude/scripts/generate-skills-index.ts` gana una segunda salida — además de inyectar
el índice comprimido en cada `CLAUDE.md`, escribe `.claude/skills-triggers-index.json`.

**Por qué**: *declarative before indirection*. El script ya descubre todos los ámbitos y ya recorre
todos los `SKILL.md`; lo único que le falta es leer el frontmatter de los ficheros que ya está
tocando. Un `scripts/skills/generate-index.ts` con su `pnpm skills:generate` sería un segundo barrido
del mismo árbol, un segundo momento de ejecución que recordar, y una segunda fuente que se
desincroniza. La regeneración en `SessionStart` es además el momento correcto: es exactamente cuando
ya se regenera el otro índice de skills.

**Coste aceptado**: si alguien edita `triggers` a mitad de sesión, el índice queda obsoleto hasta el
siguiente arranque. Es el mismo comportamiento que hoy tienen los índices de `CLAUDE.md`, y `--watch`
ya cubre el caso de quien esté trabajando sobre el catálogo.

**Alcance del barrido — data-driven, sin lista blanca**: se indexa **todo `SKILL.md` que declare
`metadata.triggers`**, del ámbito que sea. Que este change solo rellene 7 skills raíz es una decisión
de *contenido*, no de código. Añadir la octava, o una de `frontend/`, no tocará TypeScript.

### D3 — Ubicación `.claude/skills-triggers-index.json`, versionado y determinista

**Decisión**: el índice vive en `.claude/`, hermano de `skills/`, `hooks/` y `scripts/`; se commitea;
y su contenido es **función pura de los `SKILL.md`** — sin timestamp, sin contadores volátiles.

**Por qué la ubicación**: `.claude/**` ya lo copia el packager con un glob (`dot: true`), así que el
scaffold del CLI lo hereda **sin editar el manifiesto** — a diferencia de los índices de BR/HR, que
viven en `blueprint/` y están enumerados a mano en `scripts/packager/monorepo.mjs`. Fuera de `skills/` y
no dentro, para no colar un `.json` en el directorio que Claude Code escanea buscando skills.

**Por qué determinista, y por qué esto es la decisión de más peso del change**: el fichero se
regenera en cada `SessionStart` **y** se espeja verbatim en el scaffold. Un `generatedAt` produciría
un diff en el árbol de trabajo y en el scaffold en cada arranque de sesión — exactamente el fallo que
`enforce-scoped-skill-discovery` documentó y podó cuando el barrido descubrió los templates del CLI
como ámbitos. Determinismo aquí no es elegancia: es la condición para poder versionarlo.

Versionado (no ignorado) porque un clon fresco debe tener disparo desde el **primer** prompt, antes
de que corra ningún `SessionStart`. Y porque el packager glob-ea el disco: un fichero ignorado pero
presente localmente se copiaría igual, haciendo el scaffold no reproducible.

### D4 — Forma propia del índice, con el cargador *fail-open* generalizado

**Decisión**: el índice **no** adopta `CatalogIndex`/`IndexedRule`. Usa una forma mínima y honesta:

```ts
interface SkillTrigger { name: string; path: string; triggers: string[] }
interface SkillTriggerIndex { skills: SkillTrigger[] }
```

Para no duplicar el guardado *fail-open*, `scripts/_catalog-runtime/catalog-index.ts` gana un
`loadJsonIndex<T>(repoRoot, file, guard)` genérico, y `loadCatalogIndex` pasa a ser
`loadJsonIndex(root, file, isCatalogIndex)`. El índice de skills aporta su propia guarda
`isSkillTriggerIndex`.

**Por qué NO reutilizar `IndexedRule`** (el prompt pedía preferirlo «si encaja», y **no encaja**), por
dos razones, una decisiva:

1. **Decisiva — `CatalogIndex` obliga a `generatedAt`.** Adoptar la forma metería un timestamp en un
   fichero que D3 exige determinista. Las dos decisiones son incompatibles, y el determinismo no es
   negociable.
2. **Honestidad del esquema.** De los diez campos de `IndexedRule`, una skill solo puede rellenar
   tres (`id`, `title`, `filePath`); los otros siete (`aggregates`, `bounded_contexts`, `paths`,
   `state`, `severity`, `last_updated`, `detect`) serían relleno. Un `severity: 'informational'` en
   una skill no significa nada, y el siguiente lector tendría que averiguar que es ruido. Reutilizar
   una forma porque está ahí es justamente lo que el proyecto llama tomar el código existente como
   ley en vez de como contexto.

Lo que **sí** se reutiliza es el mecanismo de verdad — la generalización de `loadJsonIndex` evita
duplicar el `try/catch` + `existsSync` + `JSON.parse` + guarda, que es donde vive el contrato
fail-open. Se comparte el comportamiento, no el vocabulario.

### D5 — Scorer: se extrae la primitiva de keywords, no se copia

**Decisión**: se extrae del hook un `scoreKeywords(keywords, promptLower)` con la semántica **exacta**
de hoy (+3 por término, se ignoran los de menos de 4 caracteres). `scoreRule()` lo llama en su bucle
de keywords, y el scorer de skills lo llama también:

```
scoreSkill = scoreKeywords(skill.triggers, promptLower)
           + (promptLower.includes(skill.name) ? 50 : 0)
```

**Por qué**: es la simetría correcta con `scoreRule` — un término del vocabulario suma poco (+3), la
mención literal del identificador suma mucho (+50), igual que un `HR-ACL-001` escrito en el prompt.
Extraer en vez de copiar mantiene una sola definición de «qué cuenta como coincidencia de keyword»;
la refactorización es de forma pura, y el requisito de no-regresión + el test de bytes de BR/HR la
blindan.

**Umbral y presupuesto**: `score > 0` (un solo término basta) y `MAX_SKILL_POINTERS = 3`, coherente
con `MAX_RULES_INJECTED` y `MAX_HR_RULES_INJECTED`. Umbral bajo **a propósito**: el problema que este
change ataca es el *infra*-disparo, y el coste de un puntero de más es una línea de texto — no el
`SKILL.md` entero, porque el puntero no lo carga. La carga de calidad se pone donde debe estar: en
**curar** la lista `triggers` (términos discriminantes, ≥4 caracteres, nada de palabras genéricas),
no en subir un umbral que reintroduciría el fallo original.

### D6 — El bloque inyecta rutas, jamás cuerpos

**Decisión**: bloque etiquetado propio, tercero y último, con la forma

```
---
# Skills relevantes para este prompt — léelas ANTES de responder

- `.claude/skills/catalyst-langs/SKILL.md` — <triggers que casaron>
---
Esto es un PUNTERO, no el contenido. Abre el fichero antes de responder sobre estos temas.
```

**Por qué**: los bloques BR y HR inyectan cuerpo porque una regla es una sección acotada de un
fichero (con tope duro de 4000 caracteres). Un `SKILL.md` son cientos de líneas —
`catalyst-query-dsl` y `catalyst-langs` van muy por encima de ese tope. Inyectar cuerpos en cada
prompt convertiría la ayuda en un impuesto de contexto y garantizaría que alguien apagara el hook.
Un puntero cuesta una línea y delega la decisión de leer al modelo, que es quien sabe si el prompt va
en serio.

Mostrar **qué triggers casaron** junto a la ruta es deliberado: da al modelo la evidencia para
decidir, y al humano el material para depurar una lista `triggers` mal curada.

### D7 — Contrato fail-open, explícito en spec y en test

**Decisión**: el bloque devuelve `null` (no emite nada) si el índice falta, no parsea, tiene forma
inválida o ningún skill puntúa. El `try/catch → exit(0)` de `main()` sigue cubriendo el resto.

**A diferencia de HR, no se emite señal de índice ausente por stderr.** La señal de HR existe porque
un índice HR ausente desactiva *enforcement* silenciosamente. Un índice de skills ausente solo
devuelve el harness al estado de hoy: degradación benigna. Una alarma que salta en cada clon recién
hecho no alerta a nadie.

### D8 — Estrategia de test: `node --test` vía `tsx`, TDD, dos suites separadas

**Decisión**: el cambio del hook se testea en `.claude/hooks/inject-prompt-context.test.ts`
(`pnpm test:hooks`); el cambio del generador, en `.claude/scripts/generate-skills-index.test.ts`
(`pnpm test:skills-index`). Ni vitest ni jest — este tooling corre con `node --test` sobre `tsx`, y
`scripts/` no está bajo ningún `tsconfig` (el rojo del editor ahí es falso positivo; la verificación
real es el runner).

**TDD activo** para todo el código escrito a mano de los grupos 2 y 3: test que falla primero, luego
implementación. El test de no-regresión (bytes de BR/HR idénticos con el índice de skills ausente) se
escribe **antes** de tocar `scoreRule`, para que la extracción de `scoreKeywords` esté cubierta desde
el primer segundo.

Los grupos 1, 4 y 5 son ediciones de markdown sin lógica — TDD no aplica; los verifica el suite
completo y la revisión final.

## Risks / Trade-offs

- **[El array en `metadata` produce un warning del loader]** → Verificación empírica antes de tocar
  las 7 skills (tarea 1.1). Fallback documentado en D1: string separado por comas, una línea de
  parser.
- **[Índice obsoleto a mitad de sesión]** → Aceptado (D2): mismo contrato que el índice de `CLAUDE.md`
  de hoy; `--watch` cubre a quien trabaje sobre el catálogo.
- **[Ruido de punteros por una lista `triggers` mal curada]** → El coste real es una línea, no un
  `SKILL.md`. Se mitiga curando: términos ≥4 caracteres, discriminantes, revisados en el diff del PR.
  Y `typescript` queda fuera precisamente por fallar ese criterio.
- **[Efecto rana hervida: el modelo aprende a ignorar el bloque]** → Presupuesto de 3 y umbral por
  término específico mantienen el bloque escaso. Si a futuro se dispara en casi todos los prompts, la
  palanca es curar `triggers`, no subir el techo.
- **[Regresión silenciosa en BR/HR al extraer `scoreKeywords`]** → Test de bytes idénticos escrito
  primero (D8) y requisito de no-regresión en la spec.
- **[`openspec update` pisa el paso de archivo en `openspec-explore/SKILL.md`]** → Riesgo aceptado y
  documentado en el proposal: el fichero lleva `generatedBy` y no hay preservación. El duplicado en
  `.claude/commands/opsx/explore.md` no es generado y sobrevive.
- **[Divergencia entre el índice versionado y el scaffold espejado]** → El determinismo de D3 la
  elimina por construcción: mismos `SKILL.md`, mismos bytes. El suite del packager
  (`pnpm test:packager`) se corre en el grupo 5 para confirmarlo.

## Migration Plan

No hay migración de datos ni de runtime. El despliegue es el merge del PR: a partir del siguiente
`SessionStart` el índice se regenera y el bloque empieza a inyectar.

**Rollback**: revertir el commit. El diseño degrada solo — con el hook antiguo y el índice presente,
el fichero simplemente queda sin leer; con el hook nuevo y el índice ausente, el bloque no emite. No
hay estado que limpiar.

## Open Questions

Ninguna abierta. La única incógnita empírica (D1, forma del campo de frontmatter) tiene tarea de
verificación propia y fallback decidido, así que no bloquea el apply.
