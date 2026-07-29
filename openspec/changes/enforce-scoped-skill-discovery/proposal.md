## Why

El objetivo es que **cada ámbito tenga sus skills y que se tengan en cuenta al trabajar en ese
ámbito**. Hoy no ocurre: las skills de ámbito y los `CLAUDE.md` anidados existen, están bien
escritos e indexados — y no llegan al contexto del agente salvo que él se acuerde de ir a buscarlos.

### Medido en la sesión del 2026-07-29/30, no supuesto

Cualquiera que retome esto puede reproducir las tres comprobaciones:

1. **Los `CLAUDE.md` anidados NO se cargan solos.** El contexto de arranque trae el `CLAUDE.md`
   global del usuario y el de la raíz del repo. `frontend/CLAUDE.md` y `backend/CLAUDE.md` no
   aparecen.
2. **Las skills de ámbito NO salen en el listado de skills disponibles.** `catalyst-data-layer`
   (ámbito frontend) está en `.claude/skills/REGISTRY.md` y en el footer de `frontend/CLAUDE.md`,
   pero nunca apareció entre las skills disponibles de la sesión. Solo aparecieron las de la raíz.
3. **Experimento controlado que lo confirma**: al restaurar `eta-templating` en
   `.claude/skills/` (raíz), apareció en el listado **de inmediato**. La misma skill en
   `packages/cli/.claude/skills/` no habría aparecido en ninguna de las tres capas.

### Qué sostiene el sistema hoy, y por dónde falla

| Mecanismo | Debilidad |
| --- | --- |
| Instrucción en `CLAUDE.md` (sección Orchestrator): *"ALWAYS read the CLAUDE.md of the target project directory"* | Es una instrucción al agente. Nada verifica que se cumpla |
| Hook `architecture-checkpoint` (`PreToolUse`) | Ver las dos asimetrías |
| Protocolo de `catalyst-delegation` (el orquestador inyecta rutas de `SKILL.md` a los sub-agentes) | Funciona, pero depende de que el orquestador resuelva bien las skills del registro: es criterio, no enforcement |

**Asimetría 1 — el frontend no tiene red.** `.claude/hooks/architecture-checkpoint.ts` tiene **cero**
menciones a `frontend`: solo clasifica rutas bajo `backend/src/**` y `backend/test/**`. Trabajar en
Angular no dispara ningún recordatorio de skills.

**Asimetría 2 — solo `Write`, no `Edit`.** El matcher del checkpoint en `.claude/settings.json` es
`Write`. El `harness-rules-content-guard` sí cubre `Write|Edit|MultiEdit`, pero el checkpoint no — y
la mayor parte del trabajo real es **editar** ficheros existentes, no crearlos.

**Hueco adicional, preexistente desde la fase 1**: `.claude/scripts/generate-skills-index.ts` solo
descubre proyectos en subdirectorios de **profundidad 1** (`readdirSync(MONOREPO_ROOT)` + exigir
`.claude/` y `CLAUDE.md`). Por eso `packages/core-back/CLAUDE.md`, `packages/core-front/CLAUDE.md` y
cualquier `packages/cli/.claude/skills/**` quedan sin indexar. Es la razón por la que
`eta-templating` acabó en la raíz en vez de junto al paquete al que pertenece.

## What Changes

- **Extender el matcher del checkpoint a `Edit|MultiEdit`**, no solo `Write`. Es el cambio de mayor
  relación beneficio/coste: una línea en `.claude/settings.json`, y pasa a cubrir el caso mayoritario.
- **Dar cobertura al frontend en el checkpoint**: clasificación de rutas de `frontend/src/**` y el
  nudge a la skill correspondiente, equivalente a lo que ya existe para `backend/src/**`.
- **Que el hook inyecte la ruta del `CLAUDE.md` del ámbito** cuando el fichero tocado viva bajo
  `frontend/`, `backend/` o `packages/<pkg>/`, en vez de confiar en que el agente recuerde la
  instrucción de la raíz.
- **Generalizar `generate-skills-index.ts` a profundidad arbitraria** (o al menos a `packages/*`),
  para que un ámbito con `.claude/` + `CLAUDE.md` se indexe donde esté. Cierra el hueco de los tres
  paquetes.
- **Consecuencia directa a evaluar**: con el descubrimiento arreglado, `eta-templating` puede volver
  a `packages/cli/.claude/skills/`, que es su ámbito real. Hoy está en la raíz como
  **workaround consciente** de la limitación del generador — ver el commit que la restauró.

## Capabilities

### New Capabilities
- `scoped-skill-discovery`: garantía, verificable, de que trabajar sobre un fichero de un ámbito pone
  en contexto las skills y el `CLAUDE.md` de ese ámbito — por mecanismo del harness, no por que el
  agente se acuerde.

### Modified Capabilities
Ninguna conocida. Revisar si alguna spec promovida describe el comportamiento del
`architecture-checkpoint` o del generador de índices; en el barrido de esta sesión no apareció
ninguna, pero no se buscó exhaustivamente.

## Business rules affected

None.

## Harness rules applicable

None por `byPath` (las rutas afectadas son `.claude/**`, que no está en el índice de harness rules).
Pero **conviene revisar si esto merece una HR propia**: "cada ámbito declara sus skills y el harness
las pone en contexto" es exactamente la clase de constraint arquitectónico que el catálogo de harness
rules existe para fijar, y hoy vive solo como instrucción conductual en el `CLAUDE.md`.

## Impact

- **Tooling del harness**: `.claude/settings.json` (matchers), `.claude/hooks/architecture-checkpoint.ts`
  (cobertura frontend + inyección del `CLAUDE.md` de ámbito), `.claude/scripts/generate-skills-index.ts`
  (profundidad de descubrimiento).
- **Posible movimiento de skills**: `eta-templating` a `packages/cli/.claude/skills/` si el
  descubrimiento lo soporta.
- **Sin impacto en**: runtime de `backend/` ni `frontend/`; lógica de negocio de ningún BC; el
  contenido de ninguna skill.

## Open Questions — requieren criterio del usuario, no del agente

1. **¿Qué rutas del frontend merecen nudge, y a qué skill apuntan?** El backend clasifica por capa
   (`@api`, `@app`, `@aurora`, `@bridges`) y apunta a `catalyst-project-structure`. El frontend tiene
   otra topología (`domains/admin/apps/<bc>/`, `@aurora/`, `libs/`) y once skills candidatas. Esta es
   la decisión de fondo del change y no debería tomarla un agente por su cuenta.
2. **¿Nudge o bloqueo?** El checkpoint actual avisa una vez por sesión y deja pasar. Para el frontend
   podría bastar lo mismo, o convenir algo más firme en rutas concretas. La regla de
   proporcionalidad del proyecto (`feedback_enforcement_proportionality`) dice que el enforcement se
   pesa por daño: aplicarla aquí.
3. **¿`packages/*` con nudge propio?** Con tres paquetes en `packages/` (dos publicables consumidos
   por el producto y el CLI, aislado), puede que cada uno quiera el suyo — o puede que baste con
   indexarlos y no añadir ruido.
