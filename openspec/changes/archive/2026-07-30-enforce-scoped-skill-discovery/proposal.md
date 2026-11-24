## Why

El objetivo es que **cada ámbito tenga sus skills y se tengan en cuenta al trabajar en ese
ámbito**.

> **Diagnóstico corregido el 2026-07-30.** La primera versión de este proposal afirmaba que las
> skills de ámbito y los `CLAUDE.md` anidados "no llegan al contexto salvo que el agente se acuerde
> de ir a buscarlos", y proponía resolverlo haciendo crecer el hook `architecture-checkpoint`. Eso
> era **falso**, y la propuesta que se derivaba de ello, equivocada. Se conserva el registro del
> error porque explica por qué el enfoque final es otro.

### Qué era falso, y qué medía realmente el experimento anterior

El harness **sí** descubre lo anidado — pero **en diferido**, no al arrancar. Documentación oficial
de Claude Code (versión instalada 2.1.220; el soporte de skills anidadas requiere ≥ 2.1.203):

- **Skills**: *"Skills in nested `.claude/skills/` directories below your starting directory aren't
  loaded at startup. They load the first time Claude reads or edits a file inside that subdirectory,
  and stay available for the rest of the session."*
- **`CLAUDE.md`**: *"Claude also discovers CLAUDE.md files in subdirectories under your current
  working directory. Instead of loading them at launch, they are included when Claude reads files in
  those subdirectories."*

Las tres "mediciones" originales medían **el arranque**, no el descubrimiento. El experimento
controlado (mover `eta-templating` a la raíz y verla aparecer al instante) solo confirmaba que la
raíz carga *eager* y lo anidado carga *lazy*.

**Comprobado en vivo durante la sesión del 2026-07-30**: al leer
`backend/.claude/skills/catalyst-backend-testing/SKILL.md` y un `SKILL.md` de frontend, el harness
cargó por su cuenta `backend/CLAUDE.md`, `frontend/CLAUDE.md` y **las 21 skills de ambos ámbitos**,
con nombres cualificados por directorio (`backend:catalyst-review-module`,
`frontend:catalyst-project-structure`). No es una cita de la documentación: ocurrió sin que nadie lo
provocara.

### El problema real

No es que falte descubrimiento. Es que **no hay nada declarativo que ate una ruta a la skill que la
gobierna**. El descubrimiento diferido pone en contexto *el catálogo del ámbito*; no dice cuál de
las once skills de frontend aplica al fichero que tienes delante.

Y hay un hueco genuino que ningún mecanismo nativo tapa: **tras `/compact`, los `CLAUDE.md` anidados
no se re-inyectan** — recargan solo al siguiente `Read` en ese subdirectorio.

### Por qué NO se creció el hook `architecture-checkpoint`

Las dos asimetrías que el proposal original señalaba son ciertas (`WATCHED_PATTERN` solo cubre
`backend/src/**`; el matcher es solo `Write`), pero la conclusión no lo era:

- El hook **interrumpe una escritura**; el objetivo de este change es **poner texto en contexto**.
  Son mecanismos distintos para trabajos distintos.
- Extender el matcher a `Edit` **no habría cubierto el caso mayoritario**, como afirmaba el
  proposal: `architecture-checkpoint.ts:207` hace `if (existsSync(filePath)) process.exit(0)`.
  Editar un fichero existente sale por ese gate. Habría hecho falta cambiar la lógica, no una línea
  de configuración.

El mecanismo nativo correcto para "poner texto en contexto según la ruta" es **`.claude/rules/` con
frontmatter `paths:`**, que el proyecto no usaba en absoluto (cero directorios `rules/`). Y dispara
al **`Read`** — que en este harness es la puerta obligatoria de toda edición, porque un `Edit`
exige un `Read` previo del fichero.

## What Changes

### 1. `.claude/rules/` — nueve reglas, todas en la raíz

En la raíz y no por ámbito **a propósito**: un `frontend/.claude/rules/` se descubriría en diferido,
arrastrando el mismo problema que este change resuelve. Las de la raíz las registra el harness al
arrancar y las inyecta al leer un fichero que casa con su glob.

**Tres de ámbito** — `scope-frontend.md` (`frontend/src/**`, `frontend/libs/**`),
`scope-backend.md` (`backend/src/**`, `backend/test/**`), `scope-cli.md` (`packages/cli/**`).

Son **mínimas y enrutan, no duplican**. `frontend/CLAUDE.md` y `backend/CLAUDE.md` ya llevan su
tabla de skills y cargan con el mismo disparador, así que copiarla aquí crearía dos fuentes que se
desincronizan. Su valor real es distinto: **sobreviven a `/compact`**, donde el `CLAUDE.md` anidado
no se re-inyecta.

**Seis de enrutado directo**, admitidas bajo un criterio único: *el conjunto de globs debe cerrar
**totalmente** la superficie de disparo de la skill*. Si la caracteriza solo en parte, la regla
miente por omisión y es peor que no existir.

| Fichero | `paths:` | Skill |
| --- | --- | --- |
| `route-eta.md` | `**/*.eta` | `eta-templating` |
| `route-aurora-yaml.md` | `blueprint/**/*.aurora.yaml` | `catalyst-schema` |
| `route-backend-test.md` | `backend/**/*.spec.ts`, `backend/**/*.e2e-spec.ts` | `catalyst-backend-testing` |
| `route-aurora-components.md` | `frontend/src/@aurora/components/**` | `catalyst-component-story-composer` + `catalyst-component-catalog` |
| `route-skill-md.md` | `.claude/skills/*/SKILL.md`, `**/.claude/skills/*/SKILL.md`, `REGISTRY.md` | `catalyst-update-skill-registry` |
| `route-drizzle-schema.md` | 5 globs (schemas, migraciones, `@config/drizzle`, `drizzle.config.ts`, CI) | `catalyst-schema-migrations` |

Detalles que la verificación (leer cada `SKILL.md` completo, no solo su `description`) corrigió:

- `*.spec.ts` **no** casa con `ai-costs.e2e-spec.ts` — el separador antes de `spec` es `-`, no `.`.
  Con un solo patrón se quedaban fuera los 25 e2e.
- `catalyst-component-story-composer` se dispara leyendo el **`.component.ts`** (Fase A.1 de su
  procedimiento); el `.stories.ts` es su **salida**. Un glob sobre `*.stories.ts` se perdía el caso
  principal (añadir un componente nuevo). Y el directorio lo comparte con
  `catalyst-component-catalog`, así que la regla nombra las dos con el discriminador
  autoría-vs-consumo.
- La carpeta de migraciones es `backend/src/database/migrations/drizzle/**`, no
  `@config/drizzle/**` — son cosas distintas y ambas están en la superficie.

**Descartadas por no cerrar la superficie**: `catalyst-data-layer` (aplica a componentes, servicios,
composables y código ad-hoc, no solo a `*.resolver.ts`), `catalyst-langs` (superficie no acotada:
cualquier YAML con `labelI18n`, cualquier schema con columna `_i18n`, el switcher en
`site-header.ts`, el `environment`), `transloco-i18n` (importa al crear un scope nuevo, no al añadir
una clave), `business-rules-guard` y `harness-rules-guard` (su disparador *"about to touch code
governed by an active rule"* es abierto por construcción, **y** ya están cubiertas por
`inject-prompt-context.ts` + el content-guard + la mensajería del checkpoint). Las 14 restantes se
disparan por tarea y se quedan en el índice de ámbito.

### 2. `generate-skills-index.ts` — descubrimiento a profundidad arbitraria

`discoverProjects()` solo escaneaba subdirectorios inmediatos de la raíz. Ahora recorre en
profundidad, con dos podas y un contrato explícito (`.claude/` **y** `CLAUDE.md`, ambos), y se
exporta tomando un `root` para ser testeable. Coste medido del recorrido: 4480 directorios en 67 ms.

Dos hallazgos durante la implementación:

- **Regresión evitada**: el recorrido sin límite descubría
  `packages/cli/src/templates/{monorepo,backend/application,frontend/application}` como ámbitos.
  Son los **scaffolds de codegen**, un espejo del `.claude/` real copiado *verbatim* por
  `scripts/packager/monorepo.mjs`. Inyectar un índice ahí daría dos dueños a los mismos bytes y
  produciría un diff espurio del scaffold en cada `SessionStart`. Podados por prefijo de ruta,
  acotado a `src/templates` para que `packages/cli` siga siendo un ámbito legítimo.
- **El proposal original conflacionaba dos cosas**: `packages/core-back/CLAUDE.md` y
  `packages/core-front/CLAUDE.md` **no** se indexan tras el arreglo, y es correcto — no tienen
  `.claude/`, así que no hay skills que indexar. El arreglo de profundidad importa por la otra mitad:
  hace que `packages/cli/.claude/skills/` exista como ámbito.

Añadida guarda de entrypoint (`isInvokedDirectly`), sin la cual importar el módulo para testearlo
reescribía todos los `CLAUDE.md` del disco.

### 3. Hook `InstructionsLoaded` — el instrumento de verificación

Registra en `.claude/.cache/instructions-loaded.log` qué fichero de instrucciones se cargó y **por
qué** (`load_reason`, con el valor `path_glob_match` para las rules). Es lo que convierte "la regla
está configurada" en "la regla disparó".

El evento es **notification-only**: no puede bloquear ni inyectar contexto (`additionalContext` no
está soportado), y el harness ignora su código de salida. `file_content` no se registra a propósito.
El log se borra en `SessionStart` junto a `architecture-checkpoint.txt` — misma naturaleza efímera.

### 4. `eta-templating` movida a `packages/cli/.claude/skills/`

Su ámbito real. Con el arreglo de profundidad, `packages/cli` aparece como ámbito indexado — pero lo
que de verdad la hace disparar es `route-eta.md`, no su ubicación. Arrastra:
`catalyst-update-skill-registry` escaneaba **tres ámbitos hardcodeados**, así que se generalizó a
descubrirlos; y `REGISTRY.md` gana una sección `## CLI`.

## Capabilities

### New Capabilities

- `scoped-skill-discovery`: garantía verificable de que trabajar sobre un fichero pone en contexto
  la skill que lo gobierna, por mecanismo del harness y no por memoria del agente — con un log que
  lo demuestra.

### Modified Capabilities

Ninguna. Ninguna spec promovida describe el comportamiento del `architecture-checkpoint` ni del
generador de índices (barrido de `openspec/specs/`).

## Business rules affected

None.

## Harness rules applicable

None por `byPath`: las rutas afectadas son `.claude/**`, `package.json` y `packages/cli/.claude/**`,
ninguna en el índice de harness rules.

Se evaluó si esto merece una HR propia y **la respuesta es no**, por la regla de proporcionalidad del
proyecto: una HR es un *constraint* arquitectónico que se honra o se deroga, y aquí no hay nada que
un agente pueda violar — el enforcement es del harness (el glob dispara o no dispara), y el log lo
audita. Una HR sería ceremonia sin daño que prevenir.

## Impact

- **Nuevo**: `.claude/rules/` (9 ficheros), `.claude/hooks/instructions-loaded-log.ts` (+ test),
  `.claude/scripts/generate-skills-index.test.ts`, script `test:skills-index`.
- **Modificado**: `.claude/scripts/generate-skills-index.ts`, `.claude/settings.json`,
  `.claude/skills/REGISTRY.md`, `.claude/skills/catalyst-update-skill-registry/SKILL.md`,
  `package.json`.
- **Movido**: `.claude/skills/eta-templating/` → `packages/cli/.claude/skills/eta-templating/`.
- **Sin impacto en**: runtime de `backend/` ni `frontend/`, lógica de negocio de ningún BC, el
  contenido de ninguna skill salvo la del registry, el hook `architecture-checkpoint`.

## Limitación conocida — y por qué el hook sigue teniendo sitio

**Una rule dispara al `Read`.** Crear un fichero nuevo es un `Write` sin `Read` previo: ninguna rule
dispara ahí. Afecta a las nueve.

Eso significa que el reparto final no es *rules en vez del hook*, sino:

| Momento | Mecanismo |
| --- | --- |
| **Editar** un fichero existente (la mayoría del trabajo real) | `.claude/rules/` con `paths:` |
| **Crear** un fichero nuevo en una ruta arquitectónica | `architecture-checkpoint` (`PreToolUse` sobre `Write`) |

El hook no era el mecanismo equivocado: cubre el complemento exacto. De sus dos asimetrías, la de
mirar solo `Write` resulta ser **correcta por diseño** una vez visto el reparto — el hook debe
mirar solo creaciones, porque las ediciones ya las cubren las rules.

La otra, la falta de cobertura de `frontend`, quedó fuera del alcance de este change y se resolvió
después directamente en `2558f677`, sin change propio: cuatro territorios de frontend
(módulo generado, módulo hecho a mano, `libs/ui/` vendorizado, capa `@aurora/`), los nueve
`PathClassification` con prefijo de stack, y la reescritura de
`frontend/.claude/skills/catalyst-project-structure` a la que apuntan sus mensajes.

Hueco preexistente que este change no abre ni cierra: ningún workflow de CI ejecuta los scripts de
test de tooling (`test:hooks`, `test:catalog`, `test:packager`, y ahora `test:skills-index`). Se
corren a mano.
