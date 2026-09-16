---
id: T-10
title: >-
  guards.ts: reglas de ruta relativa del fichero de usuario y asimetria
  PATH_TOOLS/FILE_TOOLS
status: Done
assignee: []
created_date: '2026-09-08 10:31'
updated_date: '2026-09-14 11:10'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-1
priority: low
type: bug
ordinal: 29500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Restos del judgment-day del dispatcher (2026-09-07, ESCALATED tras 12 rondas) en la composición de permisos de guards.ts. Exposición nula en esta máquina (el fichero de settings del usuario tiene 0 reglas allow), por eso quedó aplazado. Defectos reverificados contra el código actual el 2026-09-11: los cuatro siguen abiertos.

1. Una regla de ruta RELATIVA del fichero de usuario, por ejemplo Edit(Documents/**), se lee como cubierta por la concesión del carril Edit(./**), y no se deniega ni se bloquea, aunque apunta al home y no al slot. Causa medida: patternBase quita el "./" de la concesión del carril y la deja con base vacía (guards.ts:619), y prefixPattern("") casa con cualquier candidato (guards.ts:640, :694). La comprobación de la fuente de usuario solo mira reglas SIN ámbito propio (ruleBase().length === 0, guards.ts:635, guards.ts:781), así que la relativa pasa de largo. Arreglo: resolver la regla contra la ruta del slot; una regla de ruta del fichero de usuario solo se considera cubierta por una concesión desnuda.

2. Un deny compuesto para Edit(~/**) alcanza el interior del slot y revoca su propia Edit(./**): el slot vive DENTRO del home. leavesWorkingDirectory trata "~" igual que "/" y ".." (guards.ts:630), así que denyReachesInsideSlot devuelve false (guards.ts:760) y la regla cae en un deny en lugar de bloquear. Arreglo: "~" contiene al slot; no es equivalente a "/" ni a ".." para esta decisión. Medido 2026-09-11: "../**" NO tiene este problema — denyWouldRevoke devuelve false y su deny no alcanza el slot. La redacción anterior de esta tarea metía los dos globs en el mismo saco; era incorrecta.

3. Asimetría PATH_TOOLS frente a FILE_TOOLS entre la comprobación de la fuente de usuario (PATH_TOOLS, guards.ts:783) y la escalada (FILE_TOOLS, guards.ts:797). Un Glob o Grep desnudo del fichero de usuario produce un conflicto de clase "file-tool", cuyo texto habla de abrir un fichero. Revisar con ello la redacción de permissionConflictComment para la rama de la fuente de usuario.

4. Tests: afirmar la CLASE del conflicto en el caso Edit desnudo del fichero de usuario (hoy solo se afirman reason y el texto del comentario); cubrir Read y Write en los bucles de FILE_TOOLS, que hoy solo usan Edit (guards.test.ts:830 y :847); añadir el caso de la ruta relativa del punto 1 y el de Edit(~/**) del punto 2.

Despachable en lane:frontier. scripts/backlog/ está en la lista BLANDA (HUMAN_REVIEW_PATHS, guards.ts:220) desde T-31: el close admite el diff y marca la PR harness-review. El bloqueo anterior citaba FORBIDDEN_PATHS en close.ts:87, una constante que ya no existe.

NO tocar packages/cli/src/templates/. Es salida del espejo: se clasifica como prohibida en ambos carriles antes que cualquier otra regla (close.ts:159), y el close la regenera él mismo después del scope-check (close.ts:631, close.ts:1810). Editarla a mano hace fallar el scope-check.

Referencia: notas de T-1, sección Judgment Day.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/guards.ts
- scripts/backlog/guards.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una regla Edit(<ruta relativa>/**) del fichero de usuario ya no se lee como cubierta por la Edit(./**) del carril: el lanzamiento se bloquea con esa regla nombrada
- [x] #2 Una regla Edit(~/**) del fichero de usuario ya no cae en un deny: se bloquea, porque su deny alcanzaria el interior del slot
- [x] #3 El conflicto de una regla desnuda del fichero de usuario para Glob o Grep se describe con la herramienta real, no como no poder abrir un fichero
- [x] #4 Tests cubren Read y Write en los bucles de FILE_TOOLS, la clase del conflicto en el Edit desnudo, la ruta relativa del punto 1 y el Edit(~/**) del punto 2
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Fix TDD (guards.test.ts primero, en rojo) de los 4 defectos: (1) findPermissionConflict ahora aplica el chequeo de fichero de usuario a CUALQUIER regla PATH_TOOLS del fichero de usuario, no solo a las rulebase vacia -- una ruta relativa sigue siendo relativa al HOME, no al slot; (2) denyReachesInsideSlot trata base === '~' o '~/' como caso aparte que SI alcanza el slot (superset), sin tocar leavesWorkingDirectory (que sigue sirviendo para el chequeo de cobertura en grantCovers); (3) permissionConflictComment ahora nombra la herramienta real via parseRule y usa 'buscar rutas' para Glob/Grep en vez de 'abrir ficheros'; (4) tests: bucles de FILE_TOOLS generalizados a Read/Edit/Write, casos ~/** anadidos, test directo de findPermissionConflict que afirma kind:'file-tool', mas casos de ruta relativa y Glob/Grep. pnpm test:backlog: 1115/1115 verdes. Pendiente: /security-review en fresco (guards.ts es superficie de permisos del dispatcher) y /code-review con checklist de conformidad (path:direct, tier:medium).
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reverificado el 2026-09-11 contra el codigo actual. El bloqueo de 2026-09-09 esta caducado: FORBIDDEN_PATHS ya no existe; T-31 partio la lista y scripts/backlog/ quedo en la BLANDA (HUMAN_REVIEW_PATHS, guards.ts:220), asi que el close admite el diff y marca la PR harness-review. Guard 1c tampoco bloquea: SLOT_EXECUTED_PATHS no contiene scripts/backlog/ (guards.ts:135). Se corrigio ademas la ficha: se quito packages/cli/src/templates/monorepo/scripts/backlog/ de Files to touch (salida del espejo, prohibida en ambos carriles y regenerada por el close), y se reescribio el AC del glob de ancestro, que nombraba ../** cuando el peligroso es ~/**.

security-review (fresco): SIN hallazgos. Los 3 cambios (findPermissionConflict, denyReachesInsideSlot, permissionConflictComment) tensan checks existentes en direccion fail-closed; ninguno debilita una comprobacion ni abre superficie nueva. Sin parsing de input externo, sin inyeccion, sin cripto/auth.

AC#1 evidencia: guards.ts findPermissionConflict (rama entry.source==='user' && PATH_TOOLS.includes(tool) && !leavesWorkingDirectory(ruleBase(parsed))) ya no exige ruleBase vacia; test guards.test.ts 'blocks a user-file rule scoped to a RELATIVE path' (Edit(Documents/**) via userRules) bloquea nombrando la regla, mas findPermissionConflict directo con kind:'file-tool'.
AC#2 evidencia: denyReachesInsideSlot trata base==='~'||'~/' como interior del slot (superset, no salida); bucle guards.test.ts con ${tool}(~/**) para Read/Edit/Write bloquea; test directo findPermissionConflict(userRules('Edit(~/**)'),...) -> kind:'file-tool'.
AC#3 evidencia: permissionConflictComment calcula tool=parseRule(conflict.rule).tool y action='buscar rutas' para no-FILE_TOOLS; tests 'names the real tool ... Glob/Grep' verifican que el comentario nombra la herramienta y NO contiene 'abrir ficheros'/'abrir un fichero'.
AC#4 evidencia: bucles de FILE_TOOLS parametrizados sobre ['Read','Edit','Write'] (antes solo Edit); findPermissionConflict(userRules('Edit'),...) afirma kind:'file-tool' (clase, no solo reason); tests de ruta relativa (punto 1) y Edit(~/**) (punto 2) anadidos, mas test de regresion que confirma null para reglas de usuario ya-saliente (/etc/**, ~/notes/**, ../**), hallado por el primer pase de code-review y corregido.
pnpm test:backlog: 1117/1117 verde. Dos pases de /code-review en fresco (el primero encontro una sobre-generalizacion real en el fix del punto 1, corregida y re-verificada; el segundo: 0 hallazgos bloqueantes, conformidad completa en los 4 AC). /security-review en fresco: sin hallazgos (los 3 cambios tensan checks existentes en direccion fail-closed). Prettier/barrels: no ejecutables desde este slot (Bash fuera del allowlist del carril para npx prettier/pnpm run); quedan para el close mecanico.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Blocked (needs-guidance)
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: respuesta a Blocked
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-10/intento-2
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-09 14:35
---
needs-guidance
**status: needs-guidance**

I did not change any code. I found a hard block, not a normal task obstacle.

**The block**

Task T-10 asks for edits to `scripts/backlog/guards.ts` and `scripts/backlog/guards.test.ts`. But `scripts/backlog/close.ts:87` lists `scripts/backlog/` in `FORBIDDEN_PATHS`. The close step checks the scope of every headless attempt against this list. So the close will reject any edit to these files, no matter how correct the fix is.

The task description says this directly: "NO despachable: scripts/backlog/ esta en FORBIDDEN_PATHS. Sesion interactiva, TDD, code-review." This means the task itself states it needs a human, interactive session — not a headless dispatch.

**Why I stopped**

I run as a headless worker under `BACKLOG_DISPATCH_ACTIVE=1`. The task's own text says this exact work must NOT run headless. This is a contradiction between how the task was queued and what the task says about itself. I have no channel to ask a person mid-task, so per the headless-invariant rule, I stop here and report the conflict instead of guessing.

**What I did on the board**

I added a note to T-10 with this finding, for the person who reviews the blocked task. I did not tick any acceptance criterion, since none can be satisfied without an edit the close will always reject.

**My hypothesis for the reviewer**

Someone should re-queue this task for an interactive session, per its own instructions, or add a one-time exception to the close's scope check for this specific task and file set.
Rama: task/T-10
Log: .backlog/.dispatch/T-10/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-11 09:46
---
Respuesta al needs-guidance del 2026-09-09: el bloqueo era real cuando se reportó, pero ya no lo es. T-31 retiró FORBIDDEN_PATHS y partió la lista en dura y blanda; scripts/backlog/ quedó en la blanda (HUMAN_REVIEW_PATHS), así que el close admite el diff y marca la PR harness-review en lugar de fallar. Guard 1c tampoco la bloquea en cola. La tarea sí es despachable en lane:frontier. Ficha corregida: (1) quitada la ruta del espejo packages/cli/src/templates/monorepo/scripts/backlog/ de Files to touch, porque es salida regenerada por el close y editarla a mano hace fallar el scope-check; (2) reescrito el AC del glob de ancestro, que nombraba ../** cuando el que revoca la Edit(./**) del slot es ~/**, por vivir el slot dentro del home; (3) añadidas las líneas de código medidas para cada defecto. Los cuatro defectos siguen abiertos en el código actual. La rama task/T-10 existe con un commit WIP de diff vacío, así que el reintento no restaura nada.
---

created: 2026-09-11 10:11
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/151
---

created: 2026-09-11 10:43
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
