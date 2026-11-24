## Why

Siete skills del ámbito raíz solo se activan **por disciplina del modelo**. No hay ningún mecanismo
del harness que las dispare: se cargan si el agente, leyendo su `description`, se acuerda de
cargarlas. Eso es recuperación probabilística, y falla.

**Fallo real documentado**: el modelo respondió una pregunta sobre idiomas sin cargar
`catalyst-langs`. La skill existía, su `description` era explícita y bilingüe, y aun así no disparó.
Cuando el disparo depende de que el agente se acuerde, tarde o temprano no se acuerda.

Una auditoría completa del harness (2026-07-30) recorrió los cuatro mecanismos de activación y
confirmó que **ninguno cubre el disparo por keyword del prompt**:

| Mecanismo | Dispara con | Cubre estas 7 skills |
| --- | --- | --- |
| `.claude/rules/` con `paths:` | un `Read` sobre un fichero que casa un glob | No — su superficie no es acotada por ruta (por eso quedaron fuera en `enforce-scoped-skill-discovery`) |
| `architecture-checkpoint` (`PreToolUse`) | un `Write` de fichero nuevo bajo rutas arquitectónicas | No — interrumpe escrituras, no responde preguntas |
| Comandos `/…` | invocación explícita del usuario | Parcialmente, y solo para las que tienen comando |
| `inject-prompt-context.ts` (`UserPromptSubmit`) | **keywords del prompt** contra índices JSON | **Este es el hueco**: hoy solo puntúa business rules y harness rules |

El hook `UserPromptSubmit` ya ocupa exactamente ese espacio — lee el prompt, lo puntúa contra un
índice generado y mete texto en contexto antes de que el modelo responda. Le falta un tercer
catálogo: las skills.

La auditoría destapó además cuatro desajustes menores del harness que se arreglan aquí porque son
del mismo tejido (una skill que declara dispararse con unos comandos que no la nombran, dos tablas
de enrutado incompletas, una frontera entre skills sin declarar, y una disciplina de archivo que
falta en `explore`).

## What Changes

### 1. Vocabulario de disparo declarado en la propia skill

Cada skill indexada declara sus keywords en un campo de frontmatter **explícito** de su `SKILL.md`.
No se auto-derivan de la prosa del `description`: una `description` es un párrafo persuasivo dirigido
al modelo, no una lista de términos con umbral de coincidencia. Derivarla produciría ruido
incontrolable (`the`, `when`, `user`) y, peor, haría que reescribir una frase del `description`
cambiara silenciosamente el comportamiento del disparo.

Es el mismo patrón **catálogo → índice JSON → hook** que ya usan Business Rules y Harness Rules: la
verdad se declara donde vive el artefacto, y un generador la consolida.

### 2. Índice generado, no escrito a mano

El generador que ya recorre todos los `SKILL.md` del monorepo en `SessionStart`
(`.claude/scripts/generate-skills-index.ts`) pasa a emitir **también** un índice JSON de disparadores.
No se añade un script nuevo ni un `pnpm` alias nuevo: *declarative before indirection* — el
constructo que ya hace el barrido se extiende, no se duplica.

El índice es **data-driven**: indexa cualquier `SKILL.md` que declare el campo, de cualquier ámbito.
No hay lista blanca en el código. Este change solo **rellena** el campo en 7 skills raíz; añadir una
octava (o una de `frontend/`) más adelante no tocará una línea de TypeScript.

### 3. Tercer bloque en el hook `inject-prompt-context.ts`

Un bloque etiquetado propio, con presupuesto propio (como ya tiene HR frente a BR), que inyecta un
**PUNTERO** — «lee `.claude/skills/<X>/SKILL.md` antes de responder» — y **nunca el cuerpo de la
skill**. Esta es la diferencia crítica frente a los bloques BR/HR: una regla es una sección acotada
de un fichero; un `SKILL.md` son cientos de líneas. Inyectar cuerpos ahogaría el contexto en cada
prompt y convertiría una ayuda en un impuesto.

Contrato **fail-open** idéntico al de los otros dos bloques: si el índice falta, está corrupto o no
casa nada, el bloque no emite nada y el prompt sale intacto. El hook nunca puede romper un prompt.

### 4. Skills indexadas: 7

`business-rules-guard`, `catalyst-delegation`, `catalyst-langs`, `catalyst-query-dsl`,
`catalyst-report-creator`, `catalyst-skill-creator`, `judgment-day`.

**`typescript` queda fuera a propósito.** Su disparador real es «cualquier fichero `.ts`», que por
keywords dispararía siempre o nunca — un puntero que aparece en todos los prompts deja de leerse. Es
la misma regla de proporcionalidad que descartó seis skills en `enforce-scoped-skill-discovery`: un
disparador que no discrimina es peor que ninguno.

### 5. Cuatro arreglos colaterales del harness (verificados en la auditoría)

- **Comandos `/business-rules:*` sin referencia a su skill.** Los cuatro (`audit`, `check`,
  `document`, `promote`) no nombran `.claude/skills/business-rules-guard/SKILL.md`, pese a que la
  skill declara dispararse «when any `/business-rules:*` command is invoked». El contrato estaba
  declarado en un solo sentido. Se añade la referencia en los cuatro.
- **Tablas de enrutado incompletas.** `frontend/CLAUDE.md` lista 9 de sus 11 skills (faltan
  `catalyst-form-composer-auditor` y `spartan`); `backend/CLAUDE.md` lista 8 de 10 (faltan
  `catalyst-cross-bounded-context-ports` y `catalyst-schema-migrations`). Una tabla incompleta miente
  por omisión: el agente la lee como catálogo cerrado.
- **Frontera no declarada entre `catalyst-widget-creator` y `layout-design-system`.** Ambas pueden
  dispararse sobre el mismo dashboard y ninguna dice cuándo NO aplica, así que el modelo elige al
  azar — el fallo que `catalyst-skill-creator` describe en «Resolving ambiguity between competing
  skills». Una línea de referencia cruzada en el `description` de cada una.
- **Disciplina de archivo ausente en `explore`.** Antes de plantear opciones hay que buscar en
  `openspec/changes/archive/*/design.md` y `*/proposal.md` por keywords del tema: las decisiones
  suelen existir ya, y re-derivarlas produce contradicciones. Se aplica **en lockstep** a
  `.claude/skills/openspec-explore/SKILL.md` y a `.claude/commands/opsx/explore.md` (duplicado casi
  verbatim; resolver la duplicación en sí queda fuera de alcance).

## Capabilities

### New Capabilities

- `skill-trigger-injection`: garantía de que un prompt que menciona el territorio de una skill
  indexada pone en contexto un puntero a esa skill, por mecanismo del harness y no por memoria del
  agente — con vocabulario declarado en la propia skill, índice generado y contrato fail-open.

### Modified Capabilities

Ninguna. La capability `harness-rules-catalog` especifica la inyección de Harness Rules en este mismo
hook (`### Requirement: Prompt-time harness-rule injection`) y ese requisito **sigue siendo cierto sin
cambios**: este change añade un bloque nuevo debajo, no altera el bloque HR ni el BR. La nueva spec
incluye un requisito explícito de no-regresión que lo blinda.

`scaffold-harness-runtime` tampoco cambia: el packager copia `.claude/**` con un glob (`dot: true`),
así que el índice nuevo se espeja en el scaffold sin tocar el manifiesto.

## Business rules affected

None.

El change toca exclusivamente el harness (`.claude/**`, `scripts/_catalog-runtime/**`, los `CLAUDE.md`
anidados). Detección ejecutada sobre `blueprint/business-rules-index.json` (97 reglas, 12 bounded
contexts): ninguna entrada de `byPath` casa `.claude/**`, `scripts/**` ni `CLAUDE.md`, y el change no
toca ningún bounded context. Pasada de gracia: se revisaron también los BCs que el change podría
afectar indirectamente — ninguno, porque no se modifica código de dominio, ni schema, ni API.

## Harness rules applicable

None.

Detección ejecutada sobre `blueprint/harness-rules-index.json` (10 reglas activas). Ninguna entrada de
`byPath` casa las rutas tocadas: los nueve patrones activos apuntan a `backend/src/**` y
`frontend/src/**`, y este change no escribe una línea bajo ninguno de los dos. Cruce por `byKeyword`
igualmente vacío: el vocabulario del change (skill, trigger, hook, índice, prompt) no aparece en el
catálogo.

Se evaluó si el cambio merece una HR propia y **la respuesta es no**, por la misma regla de
proporcionalidad que se aplicó en `enforce-scoped-skill-discovery`: una HR es un *constraint* que un
agente puede violar o cumplir, y aquí no hay nada que violar — el enforcement es del harness (el
scorer casa o no casa) y el test suite lo audita. Una HR sería ceremonia sin daño que prevenir.

## Impact

- **Nuevo**: `.claude/skills-triggers-index.json` (generado, versionado, determinista), tests nuevos
  en `.claude/hooks/inject-prompt-context.test.ts` y
  `.claude/scripts/generate-skills-index.test.ts`.
- **Modificado**: `.claude/scripts/generate-skills-index.ts` (emite el índice),
  `.claude/hooks/inject-prompt-context.ts` (tercer bloque),
  `scripts/_catalog-runtime/catalog-index.ts` (carga fail-open genérica) y su barrel `index.ts`,
  7 × `.claude/skills/*/SKILL.md` (campo de disparadores), `.claude/skills/REGISTRY.md` (regenerado),
  4 × `.claude/commands/business-rules/*.md`, `frontend/CLAUDE.md`, `backend/CLAUDE.md`,
  2 × `frontend/.claude/skills/*/SKILL.md` (frontera cruzada),
  `.claude/skills/openspec-explore/SKILL.md` + `.claude/commands/opsx/explore.md`.
- **Espejado automáticamente** al scaffold del CLI (`packages/cli/src/templates/monorepo/.claude/**`)
  por el glob del packager — sin editar `scripts/packager/monorepo.mjs`.
- **Sin impacto en**: runtime de `backend/` ni `frontend/`, lógica de negocio de ningún BC, los
  bloques BR y HR del hook (byte-idénticos cuando el índice de skills falta), el
  `architecture-checkpoint`, el content-guard.

## Riesgo conocido

`.claude/skills/openspec-explore/SKILL.md` lleva `metadata.generatedBy: "1.4.1"`: lo genera el CLI de
OpenSpec. Un `openspec update` futuro puede pisar el paso de archivo que este change añade. No hay
mecanismo de preservación para ese fichero; se documenta el riesgo y se acepta, porque el duplicado
en `.claude/commands/opsx/explore.md` (que no es generado) sobrevive.
