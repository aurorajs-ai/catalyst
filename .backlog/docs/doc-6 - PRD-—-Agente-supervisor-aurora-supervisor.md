---
id: doc-6
title: PRD — Agente supervisor (aurora-supervisor)
type: specification
created_date: '2026-09-13 20:04'
updated_date: '2026-09-13 20:05'
---
## 1. Contexto y objetivo final

Aurora Catalyst ya ejecuta el ciclo de desarrollo sin intervención humana: el despachador (`scripts/backlog/dispatch.ts`) toma tareas `Queued`, un orquestador (Claude Code, Opus 5 o Sonnet según `path:`) las implementa en un worktree, pasa las puertas de calidad y abre la PR. Lo que sigue en manos de una persona son las **seis responsabilidades manuales del tablero** (`.claude/skills/catalyst-backlog/SKILL.md` §4): crear la tarea con su triaje, moverla a `Queued`, revisar y fusionar su PR, responder a una `Blocked`, aplicar una migración pendiente, y ejecutar `/opsx:archive`, la sincronización de specs y `/business-rules:promote` tras el merge.

**Objetivo final.** Un **agente supervisor** que actúe como proxy de la persona sobre esas responsabilidades: recorre el flujo del tablero, dialoga y debate con el orquestador del harness, decide el modo de ejecución de cada tarea, revisa la conformidad de cada PR con su tarea, fusiona, y verifica el cierre posterior al merge. La persona conserva el **qué**: crea y ordena las tareas, da la orden de arranque (`arranca 1`, `continúa`), responde a las escaladas y audita por muestreo.

El supervisor **nunca toca código**, nunca ejecuta tests ni regeneraciones, y nunca edita el harness: todo eso lo enruta a Claude Code (Opus 5 en conversación, o la cola del despachador). Su contrato de comportamiento es el `AGENTS.md` "Aurora Supervisor", del que se generará su `CLAUDE.md`.

### 1.1 Fuera de alcance (explícito)

- Sustituir la creación de tareas ni la priorización: siguen siendo de la persona.
- Modificar el harness de aurora-catalyst como efecto lateral del supervisor. Los cambios al harness que la fase 0 necesite son tareas propias de este PRD, con su PR.
- Aprobar formalmente PRs con la identidad de la persona: GitHub prohíbe la autoaprobación a nivel de plataforma (no es configurable) y el clasificador de permisos de Claude Code también la deniega. El merge no la necesita (`main` no tiene protección de rama).
- Paneles, instrumentación o ficheros de estado para métricas. La única recogida de datos es el bloque de cierre por tarea (§6), que el `AGENTS.md` debe nombrar como excepción prevista.

## 2. Principios de diseño

1. **Evidencia antes que afirmación.** Ninguna casilla se marca por una afirmación del implementador; cada criterio cita `fichero:línea`, salida de test o comportamiento observado.
2. **Defectos = harness; conformidad = supervisor.** La revisión de defectos ya la hacen `/code-review` (Medium), `judgment-day` (Complex) y el revisor del despachador. El supervisor **lee** esos hallazgos como evidencia y **produce** la revisión de conformidad: ¿la PR hace lo que la tarea pedía? No repite la revisión de defectos.
3. **Modo de ejecución explícito.** Toda decisión del supervisor declara si la tarea va **headless** (cola del despachador) o **supervisada** (conversación con Opus 5), con el motivo apoyado en las señales de la fase 0. Nunca implícito.
4. **La persona decide el qué; el supervisor el cómo y el cuándo, dentro del lote autorizado.** Silencio y tiempo transcurrido no son aprobación.
5. **Cada fase se abre con una medición, no con una sensación.** El criterio de salida de una fase se escribe antes de empezarla.
6. **Retroceder es un cambio de configuración.** Cada fase define cómo se desactiva.

## 3. Dónde vive el producto

El supervisor vive en un **repositorio hermano, `aurora-supervisor`**, con su propio `CLAUDE.md`, su script de arranque y su plantilla de launchd. No puede vivir dentro del árbol de aurora-catalyst: Claude Code carga el `CLAUDE.md` del proyecto desde cualquier subdirectorio y el supervisor heredaría las reglas del orquestador del harness, que son las contrarias a su rol.

Consecuencias:

- Las tareas de la fase 0 tocan aurora-catalyst (proceso del tablero, skill del backlog, despachador).
- Las tareas de las fases 1 a 3 tocan `aurora-supervisor`. Se registran en este tablero, pero el despachador solo trabaja en este repositorio, así que van **supervisadas**. Es la primera regla explícita de modo: *toca otro repositorio ⇒ supervisada*.

### 3.1 Hechos medidos (2026-09-13)

| Pieza | Estado |
| --- | --- |
| MCP `backlog` | Configurado a nivel de usuario: disponible desde cualquier directorio |
| Lanzar Opus 5 desde el supervisor | `claude -p --model claude-opus-5` anidado funciona; `CLAUDECODE=1` es marcador, no guarda; `claude -p --resume <id>` continúa por turnos |
| Mensajería entre sesiones locales | `SendMessage`/`ListAgents` alcanzan una sesión interactiva; solo texto; no concede permisos |
| Ventana visible del diálogo | Ghostty 1.3.2: `ghostty --window-save-state=never --title=… --working-directory=… -e claude --model claude-opus-5`, lanzado con `nohup … &` (una sola ventana; `--initial-window=false` anula el comando) |
| Trazabilidad | Transcripción `.jsonl` automática por sesión en `~/.claude/projects/<slug>/`; `tee` del `stream-json` por tarea; notas en la tarea y `EXECUTION-MEMORY.md` |
| Tarea programada | Solo el nivel del SO dura y ve la máquina: plist de launchd → script → `claude -p` (mismo patrón que `dev.aurora.backlog-dispatch.plist`). `CronCreate`/`/loop` mueren con la sesión; las rutinas en la nube no ven el repo local |
| Cuota | Fable 5.1 y Opus 5 comparten la cuota de suscripción: si se agota, el supervisor cae con el ejecutor. Único coste estructural frente a un supervisor de otro proveedor |
| Pendiente de medir | Que `claude -p` acepte `--model claude-fable-5-1` (leer el evento `init`); permisos de una sesión Opus lanzada en `-p` (necesita fichero de settings, patrón `scripts/backlog/lanes/frontier.settings.json`) |

## 4. Fases

Cuatro fases, cuatro despliegues en momentos distintos. **Cada tarea pertenece a una sola fase** a través de su milestone. Una tarea que cruce dos fases se divide. El milestone de cada fase se crea **cuando la fase arranca**, porque su descomposición depende de los datos de la anterior. Hoy solo la fase 0 está descompuesta en tareas.

### Fase 0 — Datos de ejecución, sin supervisor

| Campo | Contenido |
| --- | --- |
| **Objetivo** | La persona sigue operando el tablero a mano, mientras se recoge un **registro explícito por tarea** que haga empírica la decisión headless/supervisada y que refine el proceso para que el supervisor no herede los modos de fallo actuales. |
| **Dentro** | El bloque de cierre «Registro de ejecución» (§6) definido en la skill del backlog; el despachador lo escribe solo en el cierre headless; relleno retroactivo de las tareas ya cerradas desde la evidencia existente; inventario de modos de fallo del proceso manual con su incidente; redacción de la regla headless/supervisada. |
| **Fuera** | Cualquier fichero de `aurora-supervisor`; cualquier automatización nueva; cualquier cambio del harness sin incidente o sin pieza en este PRD. |
| **Entregables** | Skill `catalyst-backlog` con la convención del bloque; `close.ts` escribiendo el bloque; tareas `Done` recientes con bloque; §7 de este PRD con los modos de fallo; §5 con la regla de decisión. |
| **Criterio de salida** | (a) Toda tarea cerrada desde el inicio de la fase lleva el bloque completo, headless o supervisada. (b) Hay al menos **30 tareas** con bloque completo, con al menos **3 por tier** (`minor`/`medium`/`complex`) y ambas carriles representadas — *cifra fijada por la persona el 2026-09-14; no se ajusta después para "llegar"*. (c) La regla de decisión de §5 está escrita y cada cláusula cita al menos un registro. (d) El inventario de §7 tiene cada modo de fallo con incidente y con su mecanismo de cobertura o su pieza pendiente. |
| **En producción significa** | El bloque se escribe en cada cierre, automático en headless y manual en supervisada, y nadie lo omite. |
| **Desactivación** | Dejar de escribir el bloque. No hay nada más encendido. |

### Fase 1 — El supervisor revisa y propone; la persona fusiona

| Campo | Contenido |
| --- | --- |
| **Objetivo** | El supervisor existe, corre en `aurora-supervisor`, recorre el tablero y produce para cada PR su `Mi revisión` de conformidad y su decisión de modo, pero **no fusiona ni cambia estados**. La persona compara la revisión del supervisor con la suya. |
| **Dentro** | Repo `aurora-supervisor`: `CLAUDE.md` generado del `AGENTS.md` con las reglas de §2; script de arranque `claude -p --model claude-fable-5-1`; plantilla de launchd; lanzamiento de la ventana Ghostty para conversaciones con Opus 5; escritura de `Yo → Claude` / `Claude → Yo` / `Mi revisión` en la tarea y en la PR (`gh pr review --comment`); `EXECUTION-MEMORY.md`. |
| **Fuera** | Merge; cambios de estado del tablero; creación de tareas; cualquier automatización que la persona no autorice explícitamente. |
| **Entregables** | *Se refinan con los datos de la fase 0.* |
| **Criterio de salida** | *A fijar al arrancar la fase, con la fase 0 cerrada.* Forma esperada: N PRs consecutivas en las que la revisión del supervisor y la de la persona coinciden en el veredicto, y ninguna discrepancia es un falso "conforme". |
| **En producción significa** | El supervisor corre por timer y por evento, y cada PR abierta recibe su `Mi revisión` antes de que la persona la mire. |
| **Desactivación** | Descargar el plist de launchd. |

### Fase 2 — El supervisor fusiona Minor y Medium; la persona fusiona Complex

| Campo | Contenido |
| --- | --- |
| **Objetivo** | Autoridad de merge y de cambio de estado sobre `tier:minor` y `tier:medium`, donde las puertas del harness son más fuertes. Las `tier:complex` siguen en manos de la persona. |
| **Dentro** | Merge con la identidad de la persona (`gh pr merge`); movimientos `To Do → Queued` dentro del lote autorizado; respuesta a `Blocked` cuando la respuesta está en la tarea o en el código; cierre posterior al merge dirigido a Opus (`/opsx:archive`, specs, `/business-rules:promote`) y verificado. |
| **Fuera** | Merge de Complex; creación de tareas; ampliar el lote autorizado. |
| **Entregables / Criterio de salida** | *A fijar al arrancar la fase, con la fase 1 cerrada.* Forma esperada: cero arreglos posteriores al merge atribuibles a una conformidad mal juzgada durante un periodo acordado. |
| **En producción significa** | Una tarea Minor/Medium llega a `Done` sin que la persona toque el tablero ni la PR. |
| **Desactivación** | Un ajuste en el `CLAUDE.md` del supervisor que retira la autoridad de merge; el resto de la fase 1 sigue activo. |

### Fase 3 — Autoridad completa con auditoría por muestreo

| Campo | Contenido |
| --- | --- |
| **Objetivo** | El supervisor ejerce las seis responsabilidades manuales, salvo la creación de tareas, sobre todos los tiers. La persona audita una muestra de PRs fusionadas y registra cuántas habría corregido. |
| **Dentro** | Todo lo de la fase 2 más `tier:complex`; la muestra de auditoría como termómetro permanente en `EXECUTION-MEMORY.md`. |
| **Fuera** | Creación y priorización de tareas. |
| **Entregables / Criterio de salida** | *A fijar al arrancar la fase.* La fase 3 no tiene salida: su criterio es el de permanencia, y la muestra de auditoría decide si se recorta a la fase 2. |
| **Desactivación** | El mismo ajuste de la fase 2, aplicado a Complex. |

## 5. Regla de decisión headless / supervisada

Redactada al cerrar la fase 0, el 2026-09-14. **La regla sale de los permisos, no de una agregación.** La premisa inicial era derivarla de los registros; no se sostuvo, y el motivo está en los propios registros. De las seis tareas con `Modo: supervisada`, tres dan una razón de PERMISOS — «toca `.claude/`, que ningún carril del despachador puede escribir» (T-67), «edita el tablero, que solo vive en el checkout principal y ningún slot puede escribir» (T-69), «el entregable vive bajo `.backlog/docs/`, prefijo de `SLOT_EXECUTED_PATHS`» (T-70). Una da una razón de preferencia (T-68, §5.3) y dos no dan ninguna (T-27 y T-65, con el bloque de repliegue). **Ninguna de las seis justifica su modo por historial de ejecución.**

El modo es, por tanto, **determinista**: se lee de lo que cada carril concede (`scripts/backlog/lanes.json`, `scripts/backlog/lanes/*.settings.json`) y de lo que las guardas y el cierre rechazan (`scripts/backlog/guards.ts`, `scripts/backlog/close.ts`). Los registros no producen la regla; la **contrastan**, y ahí es donde aparecen los hallazgos.

> **Desde T-536 (2026-12-28) no hay carriles.** Toda tarea despachada usa un solo perfil, el del antiguo carril `frontier`, con Opus 5.6: `scripts/backlog/dispatcher.json` y `scripts/backlog/worker.settings.json` sustituyen a los ficheros de `lanes`. Donde este documento distingue carriles, vale lo dicho para `frontier`; la cláusula R9 ya no aplica.

### 5.1 La regla

Se lee de arriba abajo. **La primera cláusula que case decide**, y el resto no se evalúa.

| # | Cláusula | El permiso que la produce | Registros que la confirman |
| --- | --- | --- | --- |
| R1 | Toca otro repositorio ⇒ **supervisada** | Un slot es un worktree de aurora-catalyst (`slotsRoot` en `lanes.json`). El despachador no tiene otro árbol donde trabajar | Ninguno todavía: las tareas de `aurora-supervisor` son de las fases 1 a 3 y aún no existen |
| R2 | Toca una ruta de `SLOT_EXECUTED_PATHS` ⇒ **supervisada** | `guards.ts`: guarda 1c en cola y `close.ts` contra el diff real, en AMBOS carriles. Cubre `.backlog/`, `.husky/`, `package.json`, `pnpm-lock.yaml`, `node_modules/`, `scripts/packager/`, `scripts/harness-rules/`, `.claude/settings*.json`, `.claude/hooks/`, `.claude/scripts/` | T-69 y T-70: `Resultado del intento 1: Blocked (slot-executed-path)` en ambos bloques. Ningún registro la contradice |
| R3 | Toca un `CLAUDE.md`, a cualquier profundidad ⇒ **supervisada** | `SLOT_EXECUTED_BASENAMES` en `guards.ts`; guarda 1c y cierre, ambos carriles, sin distinguir mayúsculas | Sin registro: T-52 lo pagó antes de que existiera el bloque. Su incidente es el comentario citado en el §7, modo P2 |
| R4 | Toca cualquier ruta con un segmento `.claude` ⇒ **supervisada** | `--permission-mode dontAsk` deniega Edit/Write sobre esas rutas en ambos carriles, bajo toda forma de regla probada; `CLAUDE_DIR_SEGMENTS` (guarda 1d) solo ahorra el intento | T-67 la enuncia literalmente en su campo `Modo`. T-41 y T-42 la confirman por el lado caro: fueron `headless`, y sus dos bloques llevan `Blocked (needs-guidance)` |
| R5 | Necesita borrar un fichero ⇒ **supervisada** | Ningún carril concede borrado: no hay herramienta de borrado, y `dontAsk` deniega `rm`, `git rm` y `find -delete` por falta de regla | T-74: `Blocked (needs-guidance)`, `2 — tipo: otra`. Dos intentos lo confirmaron por separado |
| R6 | Necesita crear una tarea de primer nivel en el tablero ⇒ **supervisada** | `worker-edit.ts --subtask` solo crea bajo la propia tarea del worker, y rechaza `--parent`; `backlog task create` y los MCP de escritura están denegados | T-11: `Blocked (needs-guidance)`, `2 — tipo: respuesta a Blocked` |
| R7 | Necesita un comando que su carril no concede ⇒ **supervisada**, o amplía el carril ANTES de encolar | Las listas `permissions.allow` de ambos carriles son enumeraciones cerradas de prefijos. Lo que no está, `dontAsk` lo deniega | T-54: `Blocked (needs-guidance)`; su AC #3 exigía `test:e2e`, que ningún carril concede. T-46 agotó sus tres intentos por lo mismo (sin bloque: se archivó antes del convenio; incidente en el §7, modo P5) |
| R8 | Toca la superficie de seguridad ⇒ **supervisada** | **Solo el carril local está protegido.** `checkSecurityPathOnLocal` exige `task.lane === 'local'`, y `forbiddenPathsFor(FRONTIER)` devuelve solo `SLOT_EXECUTED_PATHS`, que no contiene ninguna ruta de seguridad. En frontier nada mira `o-auth/`, `iam/`, `.guard.ts`, `@auth`, `sops` ni `.env` | Ninguno, y ese es el problema: el hueco no se ha ejercido nunca. Ver §5.3 |
| R9 | `tier:complex` ⇒ `lane:frontier`; `lane:local` solo acepta `tier:minor` | Taxonomía de la skill, aplicada por las guardas 1 y 2 | El censo lo confirma: las dos únicas tareas `lane:local` con bloque son T-13 y T-40, ambas `tier:minor` |
| R10 | Nada de lo anterior ⇒ **headless** | — | 30 de los 36 bloques son `headless`, y 14 de ellos cerraron con `0 — tipo: ninguna` |

### 5.2 ¿Compensa despachar?

Pregunta distinta de la anterior, y la única que los permisos NO responden. Se mide con los tres campos de juicio de los 36 bloques.

| Campo | headless (30) | supervisada (6) |
| --- | --- | --- |
| **Intervenciones humanas** | Suma 26 sobre 30 tareas. **16 de 30 necesitaron al menos una**; 14 cerraron con `0 — tipo: ninguna`. Ninguna es `desconocido` | 4 conocidas, todas de valor 1; 2 `desconocido` (T-27, T-65) |
| **Rondas de corrección** | **24 de 30 son `desconocido`.** De las 6 conocidas, la suma es 4 (T-15=1, T-4=1, T-4.1=0, T-41=1, T-73=0, T-9=1) | 4 conocidas, suma 3 (T-67=1 humano, T-68=2 code-review, T-69=0, T-70=0); 2 `desconocido` |
| **Arreglos posteriores al merge** | 5 de 30 tienen una PR que los corrige (T-15 → #136, T-30 → #152, T-49 → #181, T-54 → #169, T-78 → #187) | 2 de 6 (T-68 → #189, T-70 → #198) |

**Respuesta, con su límite.** Despachar sale a cuenta en más de la mitad de los casos: 14 de 30 tareas headless llegaron a `Done` sin que nadie tocara el tablero. Pero el coste no es despreciable — las otras 16 consumieron 26 intervenciones entre todas, y una de cada seis necesitó una PR posterior que la corrigiera.

Lo que **no** se puede responder hoy: si esas intervenciones eran evitables. `Rondas de corrección` está `desconocido` en el 80 % de los bloques headless, porque el carril frontier no escribe `review.md` y el llenado retroactivo de T-69 no encontró veredicto de revisor en los comentarios. El campo existe y está vacío, que no es lo mismo que valer cero. Hasta que el cierre lo rellene por sí mismo, la pregunta «¿la intervención fue culpa de la tarea o del harness?» se responde leyendo el comentario, no contando.

### 5.3 Lo que los registros contradicen

Tres hallazgos. Los tres valen más que las cláusulas que confirman.

1. **R8 no la confirma ningún registro, y no por suerte.** La guarda de superficie de seguridad ata solo al carril local (`checkSecurityPathOnLocal` exige `lane === 'local'`), y el cierre de frontier no reverifica ninguna ruta de seguridad. Una tarea `lane:frontier` puede escribir `backend/.env`, un guard o `blueprint/o-auth/` sin que ninguna guarda ni el cierre lo miren. Los denegados de usuario `Edit(.env)` y `Edit(.env.*)` están anclados a la raíz y no cubren `backend/.env`. Nunca ha ocurrido, así que no hay incidente; por eso la cláusula se escribe desde el permiso ausente y no desde un registro, y por eso el hueco entra aquí y no en el tablero.
2. **T-68 fue supervisada sin razón mecánica.** Su campo `Modo` dice «el usuario la trabajó en sesión interactiva («trabajamos la task 68»)». Por permisos era despachable. Es el único registro donde el modo lo decidió una preferencia y no una regla, y conviene que siga siendo excepción declarada: la regla predice `headless`, el registro dice `supervisada`, y ambas cosas son ciertas.
3. **Dos registros no pueden contrastar nada.** T-27 y T-65 llevan el bloque de repliegue del reconciliador (`Modo: supervisada — desconocido`), porque nadie escribió el suyo antes del merge. Son las dos únicas `tier:complex` con bloque, así que el tier peor cubierto es justo el que menos dice. No se rellenan a posteriori: `desconocido` es el dato honesto.

## 6. Bloque de cierre «Registro de ejecución»

Un bloque de campos **fijos**, idéntico para headless y supervisada, añadido a las notas de la tarea al pasar a `Done` (`--append-notes`). En headless lo escribe el cierre del despachador; en supervisada lo escribe la persona (fase 0) o el supervisor (fases 1+). La forma final la fija la skill `catalyst-backlog`, sección 12; esta plantilla es su copia literal y las dos no deben divergir.

```markdown
## Registro de ejecución

- **Modo:** headless | supervisada — <motivo de la elección>
- **Resultado del intento 1:** Done | reintento | Blocked (<causa>)
- **Rondas de corrección:** <número> — revisor: code-review | judgment-day | supervisor | humano | ninguno
- **Arreglos posteriores al merge:** <PR que referencian la tarea tras su merge> | ninguno conocido al cierre
- **Intervenciones humanas:** <número> — tipo: respuesta a Blocked | corrección de triaje | rescate de rama | otra | ninguna
- **Fallos de entorno:** cuota | red | ninguno
- **Tiempo de ciclo:** <Queued → Done, p. ej. 4h 12m (2026-09-13 20:06 → 2026-09-14 00:18)>
- **Fuente:** <.backlog/.dispatch/T-nn/intento-N | PR #nnn | sin evidencia>
```

Los ocho campos se escriben siempre, en este orden y uno por línea sin envolver: la agregación que los lee es un parser de una línea. Los tres valores «vacíos» no son intercambiables — `ninguno` es una medida («no ocurrió»), `desconocido` es la ausencia de dato, y `sin evidencia` es exclusivo de `Fuente`. Ningún campo se estima.

Dos campos tienen un límite conocido en el momento del cierre. `Arreglos posteriores al merge` son PRs que aún no existen: al cerrar se escribe `ninguno conocido al cierre`. `Tiempo de ciclo` necesita dos sellos y hoy nada registra las transiciones de estado — `onStatusChange` recibe `OLD_STATUS` y `NEW_STATUS`, pero ningún fichero los conserva, y la portada de la tarea solo lleva `created_date` y `updated_date`; el campo queda `desconocido` salvo que el directorio del intento feche ambos extremos.

`Fallos de entorno` se mantiene separado de la idoneidad de la tarea: una cuota agotada o una caída de red no dicen nada sobre si la tarea encajaba en una ejecución headless. Mezclar las dos cosas es justo lo que hace ambigua la decisión headless/supervisada.

## 7. Modos de fallo observados del proceso manual

Inventario cerrado el 2026-09-14 sobre 51 directorios de intento (39 tareas), los comentarios y notas de 73 tareas del tablero, y `reconciler.log`. Cada entrada: modo de fallo, incidente que lo prueba (ruta), clasificación (`entorno` \| `proceso` \| `idoneidad`), y cobertura (`mecanismo existente` \| `pieza pendiente`). Una entrada sin incidente no entra.

**Qué entra.** Solo los modos que el supervisor puede heredar, porque nacen de un acto del proceso manual: crear la tarea con su triaje, moverla a `Queued`, revisar y fusionar su PR, responder a una `Blocked`, aplicar una migración pendiente, o cerrar tras el merge. Un defecto del código del despachador no entra aunque haya costado intentos: el supervisor ni lo comete ni lo evita. Los dos que aparecieron en el barrido se listan en §7.4, para que nadie los busque aquí.

**Clases.** `entorno`: falló la infraestructura (credencial, red, cuota, límite del carril). `proceso`: cómo se operó el tablero. `idoneidad`: la tarea no encajaba en el carril que la recibió.

**Cobertura.** `mecanismo existente` cita el fichero que lo aplica hoy. `documentación` es una instrucción escrita que nadie aplica: no es un mecanismo. `pieza pendiente` es un hueco medido. Ninguna pieza pendiente se crea aquí como tarea; esa decisión es de la persona, y §7.5 las reúne con su incidente para que pueda tomarla.

### 7.1 Clase `proceso` (15)

| # | Modo de fallo | Incidente | Cobertura |
| --- | --- | --- | --- |
| P1 | El enunciado de la tarea envejece y nadie lo revalida al encolar: el worker lee un «NO despachable» que ya no es cierto y se niega | `.backlog/.dispatch/T-10/intento-1`, `T-15/intento-1`, `T-30/intento-1` | **pieza pendiente** — nada contrasta el texto contra el harness vigente. El comentario de liberación de T-30 lo nombra: «La causa del bloqueo caducó» |
| P2 | Se declara en `Files to touch:` una ruta que ningún carril puede escribir | `.backlog/.dispatch/T-41/intento-1` y `T-42/intento-1` (intentos quemados); comentarios de T-52, T-69 y T-70 (bloqueo en cola) | **mecanismo existente** — guardas 1c y 1d, sobre `SLOT_EXECUTED_PATHS`, `SLOT_EXECUTED_BASENAMES` y `CLAUDE_DIR_SEGMENTS` en `scripts/backlog/guards.ts`. Convierte el intento quemado en bloqueo de cola; no impide el error al redactar, que tres tareas seguidas de esta misma fase han repetido |
| P3 | La tarea sale de `To Do` sin triaje completo | comentarios de T-2 y T-4: «Bloqueado: sin triage completo (falta tier, lane o path).» | **mecanismo existente** — guarda 1, `checkTriage` en `scripts/backlog/guards.ts` |
| P4 | Un criterio o un procedimiento del enunciado que nadie contrastó contra lo que el carril concede | `.backlog/.dispatch/T-40/intento-1` (AC #1 inalcanzable: 30 min sin una sola edición), `T-54/intento-1` (AC #1 y AC #3 contradictorios; AC #3 exigía `test:e2e`, que el carril no concede), `T-6.1/intento-1` (la descripción mandaba copiar a mano un `snapshot.json` de 432 KB; la copia se truncó a 167 bytes), `T-45/intento-1` | **parcial** — `ac-check-failed` detecta en el cierre el criterio sin marcar, pero después de gastar el intento. La validación previa es **pieza pendiente** |
| P5 | Reencolar sin responder la causa: el intento siguiente la repite | `.backlog/.dispatch/T-46/archivo-entorno-2026-09-10/intento-2` (la instrucción equivocada pasó literal al reintento) e `intento-3` (la cambió por otra igualmente imposible y agotó los tres) | **documentación** — `.claude/skills/catalyst-backlog/SKILL.md` §10 y `scripts/backlog/README.md` §«Releasing a `Blocked` task». Nada lo aplica |
| P6 | Un `Done` escrito a mano mientras la rama `task/T-nn` sigue viva | comentarios de T-15 (dos reversiones: 2026-09-09 17:32 y 2026-09-10 15:52) y de T-4.1 (una, 2026-09-09 09:53) | **mecanismo existente que lo detecta** — paso 3b de `scripts/backlog/maintenance.ts`, que revierte el `Done` a `In Progress`. La prevención (borrar la rama antes) es solo documentación |
| P7 | Cerrar a mano sobre una rama que no se llama `task/T-nn`: ningún barrido la recoge | comentario #4 de T-8: «Tarea a Done a mano: su rama era feat/backlog-dispatcher-hardening, no task/T-8, asi que el paso 3 del reconciliador no la habria movido»; T-15 fusionó en `fix/parent-branch-resolution` | **mecanismo existente** — la convención `task/T-nn` es obligatoria desde T-52 (Worktree Gate del `CLAUDE.md` raíz; `branchFor` en `scripts/backlog/maintenance.ts`) |
| P8 | `In Progress` puesto a mano sin trabajo detrás | comentario de T-8: «el In Progress era una etiqueta manual sin trabajo detras, puesta a las 14:33 en una sesion que termino sin escribir codigo» | **parcial** — paso 3c de `scripts/backlog/maintenance.ts`, con `orphanInProgressThresholdHours` en `scripts/backlog/lanes.json`. Lo detecta tarde y con el falso positivo de P9 |
| P9 | El vigilante de huérfanos no distingue una sesión interactiva viva de un worker muerto | comentarios de T-1, T-4.2, T-7 y T-31: «In Progress huérfano… umbral 4.0h». T-4 acumuló 16 comentarios idénticos entre el 2026-09-09 y el 2026-09-11 | **mitigación** — el umbral pasó de 4 h a 24 h (`orphanInProgressThresholdHours` en `scripts/backlog/lanes.json`). La señal sigue sin existir: una sesión interactiva no deja lock ni slot por diseño. **Pieza pendiente** |
| P10 | Una `Blocked` que nadie libera | comentario de T-46 del 2026-09-10 13:25: «Bloqueado: se agotaron los 3 intentos de dispatch.» La tarea se archivó en `To Do` sin que nadie respondiera (`.backlog/archive/tasks/t-46 - Lay-out-the-tariff-form-from-the-schema.md`) | **pieza pendiente** — nada vigila la antigüedad de una `Blocked` |
| P11 | Dos sesiones escriben la misma rama sin saberlo | comentario de T-4.2: dos sesiones interactivas sobre `feat/generate-cross-bc-drizzle-relations`; una se retiró como escritora | **pieza pendiente** |
| P12 | Un `git` concurrente en el checkout principal rompe el commit del tablero | `.backlog/.dispatch/reconciler.log`: `git add .backlog failed` … `Unable to create '.git/index.lock'` | **parcial** — la pasada registra el error y continúa en vez de caer; el tablero queda sin commitear hasta la siguiente pasada |
| P13 | Fusionar dejando `main` en rojo bloquea a la siguiente tarea, ajena al defecto | `.backlog/.dispatch/T-54/intento-3`: `format-lint-test-failed` por `iam-update-account-by-id.handler.spec.ts`, roto desde el 2026-09-09 y ajeno a T-54 (seguido como T-64) | **pieza pendiente** — todas las puertas de `.github/workflows/` salvo `business-rules-check.yml` corren solo sobre la PR, y ninguna ejecuta la suite del backend; nada mide `main` entre merges |
| P14 | Una subtarea se encola antes de que la rama de su padre exista en el remoto | `.backlog/.dispatch/T-4.1/intento-1`: `scope-check-failed` con `fatal: ambiguous argument 'origin/task/T-4...HEAD'` | **mecanismo existente** — guarda 4b `missing-parent-branch`, `resolveTaskBase` en `scripts/backlog/guards.ts`; hoy bloquea en cola, antes de gastar el slot |
| P15 | La rama de un padre queda obsoleta y el cierre automático corre contra ella | `.backlog/.dispatch/T-4/intento-1`: `needs-guidance`; las cuatro subtareas habían fusionado a `main`, no a `task/T-4` | **riesgo aceptado** — `scripts/backlog/README.md` §«Accepted risks», último punto: el padre se cierra a mano tras borrar su rama |

### 7.2 Clase `entorno` (5)

| # | Modo de fallo | Incidente | Cobertura |
| --- | --- | --- | --- |
| E1 | Credenciales caducadas en el shell del despachador | `.backlog/.dispatch/T-5/intento-1` (`reviewer-failed`, `ANTHROPIC_API_KEY`) y `T-5/intento-2` (`open-pr-failed`, `HTTP 401: Bad credentials`) | **mecanismo existente** — el revisor ya no hereda `ANTHROPIC_*`, y las llamadas `gh` del despachador corren sin `GITHUB_TOKEN`/`GH_TOKEN` (`scripts/backlog/README.md` §«Installing the `launchd` recovery timer», paso 2) |
| E2 | Un timeout del carril se registra como crash sobre trabajo ya terminado | `.backlog/.dispatch/T-40/intento-2`: las 90 ediciones quedaron en la rama y el despachador no abrió PR | **mecanismo existente** — T-60 subió el timeout del carril local de 30 a 60 min (`scripts/backlog/lanes.json`, `timeoutMinutes`). El cierre a mano siguió siendo del humano |
| E3 | La red cae en mitad de la pasada y el `fetch` falla | `.backlog/.dispatch/reconciler.log`: 16 apariciones de `ssh: connect to host github.com port 22` tras `git fetch origin --prune` | **parcial** — la pasada nombra el riesgo (falso bloqueo de la guarda 4b, base ref caduca) y continúa. No reintenta ni lo marca en la tarea |
| E4 | El modelo local entra en bucle de autocompactado y aborta sin editar | `.backlog/.dispatch/T-13/intento-1`: «Autocompact is thrashing: the context refilled to the limit within 3 turns of the previous compact, 3 times in a row» | **parcial** — T-83 arregló el nombre de la causa, que el clasificador daba como `success`. El bucle en sí es **pieza pendiente** |
| E5 | La cuota corta el stream sin evento `result` | `.backlog/.dispatch/T-83/intento-1`: «Crash sin causa identificable… cuota al 88 %» | **pieza pendiente** — su registro es el riesgo 4 de §8 (cuota compartida entre supervisor y ejecutor) |

### 7.3 Clase `idoneidad` (3)

| # | Modo de fallo | Incidente | Cobertura |
| --- | --- | --- | --- |
| I1 | El carril no concede la capacidad que el criterio exige | `.backlog/.dispatch/T-74/intento-1` e `intento-2` (borrar un fichero: `rm`, `git rm` y `find -delete` denegados); `.backlog/.dispatch/T-11/intento-1` (crear una tarea de primer nivel, y leer `.backlog/.dispatch/`, que solo vive en el checkout principal) | **pieza pendiente** para el borrado y para la creación de tareas de primer nivel; `worker-edit.ts --subtask` cubre solo la subtarea |
| I2 | La tarea exige editar `.claude/`, que ningún carril puede escribir | `.backlog/.dispatch/T-41/intento-1` y `T-42/intento-1` | **mecanismo existente** — guarda 1d, sobre `CLAUDE_DIR_SEGMENTS` en `scripts/backlog/guards.ts`, más la cláusula ya fijada en §5 |
| I3 | El worker informa `needs-guidance` sin pregunta y el cierre lo trata como bloqueo | `.backlog/.dispatch/T-54/intento-2`: «no hay pregunta pendiente… El bloqueo es un error de protocolo» | **riesgo aceptado** — `scripts/backlog/README.md` §«Accepted risks»: una ocurrencia en 39 despachos, cuesta un intento |

### 7.4 Fuera del inventario: defectos del despachador

Costaron intentos, pero ningún acto manual los provoca ni los evita, así que el supervisor no los hereda. Se listan para cerrar el barrido, no como modos de fallo del proceso.

- `.backlog/.dispatch/T-73/intento-1` — la coincidencia por subcadena del scope check alcanzó `packages/cli/dist/templates/…/package.json`, escrito por el `pnpm cli:build` que la propia tarea mandaba. Regresión de T-49, arreglada en T-75.
- `.backlog/.dispatch/T-78/intento-2` — el `mirror-regen` del cierre del intento 1 dejó commiteados ficheros que el scope check del intento 2 rechazó como ajenos. Arreglado en T-79.

### 7.5 Piezas pendientes, con su incidente

Ninguna se crea aquí. Entran al tablero solo si la persona lo decide, y cada una llega con el incidente que la justifica.

| Pieza | Incidente que la justifica | Modo |
| --- | --- | --- |
| Revalidar al encolar que el enunciado sigue siendo cierto contra el harness vigente | `.backlog/.dispatch/T-10/intento-1`, `T-15/intento-1`, `T-30/intento-1` | P1 |
| Contrastar los criterios y el procedimiento contra lo que el carril concede, antes de encolar | `.backlog/.dispatch/T-40/intento-1`, `T-54/intento-1`, `T-6.1/intento-1` | P4 |
| Exigir una respuesta a la causa antes de admitir un reencolado | `.backlog/.dispatch/T-46/archivo-entorno-2026-09-10/intento-2` y `intento-3` | P5 |
| Una señal que distinga la sesión interactiva viva del worker muerto | comentarios de T-1, T-4.2, T-7, T-31 | P9 |
| Vigilar la antigüedad de una `Blocked` | T-46, archivada sin liberar | P10 |
| Detectar dos escritores sobre la misma rama | comentario de T-4.2 | P11 |
| Medir `main` entre merges | `.backlog/.dispatch/T-54/intento-3` | P13 |
| Conceder al carril el borrado de ficheros | `.backlog/.dispatch/T-74/intento-1` e `intento-2` | I1 |

### 7.6 Lo que este inventario dice de la fase 1

Tres lecturas, cada una apoyada en las cifras de arriba.

1. **El proceso domina.** 15 de los 23 modos son de clase `proceso`, y casi todos nacen en el mismo punto: el enunciado de la tarea. El supervisor heredará ese punto entero, porque redactar y encolar es justo lo que hará.
2. **Lo cubierto se cubrió tarde, y solo detecta.** Las guardas 1c, 1d y 4b, el paso 3b y el umbral de huérfanos nacieron de un incidente ya pagado, y ninguno impide el acto: lo bloquean o lo revierten después. Un supervisor que solo respete las guardas repetirá los mismos errores, con la misma factura.
3. **La memoria del proceso no es ejecutable.** P5, P6 y P15 dependen de que alguien recuerde un paso escrito en un README o en una skill. Es exactamente el tipo de conocimiento que un supervisor nuevo no tiene.

## 8. Riesgos

1. **Sesgo de automatización.** Cuando todo llega a `Done` solo, la persona deja de leer. Defensa: la muestra de auditoría de la fase 3, y compararla desde la fase 1.
2. **Tres capas de IA apiladas** (despachador, orquestador, supervisor) con modos de fallo que se componen. Defensa: la fase 0 los inventaría antes de apilar la tercera capa.
3. **Errores sin nadie delante.** Un supervisor a las tres de la mañana no tiene quien lo corrija. Defensa: "silencio y tiempo no son aprobación", evidencia por criterio, escalado a la persona ante duda.
4. **Cuota compartida** entre supervisor y ejecutor. Defensa opcional: la GitHub Action de Claude como segunda lente de defectos con identidad de bot y API key propia; no es parte de este PRD.

## 9. Decisiones tomadas

| Fecha | Decisión |
| --- | --- |
| 2026-09-13 | El supervisor es el proxy de la persona; Opus (harness) nunca fusiona |
| 2026-09-13 | Candidato al puesto: Fable 5.1, en lugar de un modelo externo; el contrapeso de otra familia vale en la revisión de defectos, no en la orquestación |
| 2026-09-13 | Defectos = harness; conformidad = supervisor; sin segunda revisión de defectos |
| 2026-09-13 | Cuatro fases, cuatro despliegues; un PRD, un milestone por fase creado al arrancarla |
| 2026-09-13 | Repositorio hermano `aurora-supervisor` |
| 2026-09-13 | Programación al nivel del SO (launchd → script → `claude -p`), lanzador por SO y lógica en script |
| 2026-09-14 | La regla de modo se deriva de los permisos de cada carril, no de agregar cierres pasados (§5) |
| 2026-09-14 | El enum de los ocho campos del bloque no se amplía; los casos que no encajan se documentan fuera (§11) |

## 10. Comprobación del criterio de salida de la fase 0

Medido el 2026-09-14, sobre 94 ficheros de tarea (`.backlog/tasks/`, `.backlog/archive/tasks/`, `.backlog/completed/`).

| Punto | Enunciado | Resultado | Cifras y rutas |
| --- | --- | --- | --- |
| (a) | Toda tarea cerrada desde el inicio de la fase lleva el bloque completo | **Cumplido, con un límite** | La fase arrancó el 2026-09-13 20:04 (creación de `doc-6`). 39 tareas tienen su última edición dentro de la ventana; 36 llevan bloque completo, y las tres restantes no están cerradas: T-71 (`In Progress`, esta tarea), T-81 y T-82 (`To Do`). Las dos `Done` sin bloque más recientes, T-22 y T-28, cerraron a las 18:31 y 18:27 del 2026-09-13, ANTES del arranque. **Límite:** no existe sello de transición de estado, así que la medida usa `updated_date`, que acota por arriba la fecha de cierre — sobreincluye, nunca subincluye |
| (b) | Al menos 30 tareas con bloque completo, con al menos 3 por tier y ambos carriles representados | **Cumplido** | 36 bloques, los 36 completos (ocho campos, en orden, sin envolver). Por tier: `minor` 10, `medium` 23, `complex` 3. Por carril: `frontier` 34, `local` 2 (T-13, T-40). La cifra de 30 la fijó la persona el 2026-09-14 y no se ha tocado |
| (c) | La regla de decisión de §5 está escrita y cada cláusula cita al menos un registro | **Cumplido, con tres excepciones declaradas** | §5.1, diez cláusulas. Siete citan registro. R1, R3 y R8 no tienen ninguno y lo dicen: R1 porque sus tareas son de fases posteriores, R3 porque T-52 cerró antes del convenio (su incidente está en el §7, modo P2), y R8 porque el hueco no se ha ejercido nunca — el hallazgo de §5.3 |
| (d) | El inventario de §7 tiene cada modo de fallo con incidente y con su cobertura o su pieza pendiente | **Cumplido** | §7, 23 modos: 15 `proceso`, 5 `entorno`, 3 `idoneidad`. Cada uno con ruta de incidente y columna de cobertura; §7.5 reúne las 8 piezas pendientes con su incidente. Entregado por T-70 (PR #198) |

**Veredicto: la fase 0 cumple su criterio de salida.** El punto (c) lo cumple nombrando lo que no puede citar, que es la forma honesta de cumplirlo: una cláusula sin registro es una cláusula cuyo hueco nadie ha pagado todavía.

**Un dato que el criterio no pide y conviene mirar.** `complex` está justo en el suelo, con 3, y dos de esos tres (T-27, T-65) llevan el bloque de repliegue del reconciliador, con casi todo `desconocido`. El tier con menos cobertura es el que la fase 2 deja en manos de la persona y la fase 3 entrega al supervisor.

## 11. Casos fuera de enumeración: resolución

La lista la dejó T-69 en sus notas al rellenar los bloques retroactivos, y T-70 le añadió uno. **Ninguna enumeración se amplía en este PRD**; lo que sigue es, para cada caso, o el motivo por el que se descarta, o la propuesta de cambio del contrato de la sección 12 de `catalyst-backlog`, que la persona decide aparte.

| Caso | Tareas | Resolución |
| --- | --- | --- |
| `Intervenciones humanas`: varios tipos reales colapsados en un tipo dominante | T-4, T-11, T-15, T-40, T-45, T-54, T-74, T-78 | **Se descarta.** Lo que agrega es el NÚMERO, y el número es exacto; el tipo es una etiqueta gruesa y el detalle ya vive en las notas. Admitir varios tipos por línea rompería el parser de una línea sin añadir nada contable |
| `Arreglos posteriores al merge`: menciones que no llegan al listón de «arreglo» | T-40 → #148, T-41 → #129, T-54 → #169, T-73 → #181, T-74 → #186 | **Se descarta como caso, se propone como definición.** El listón que T-69 aplicó funciona: una PR posterior cuenta solo si corrige algo que la tarea entregó, nunca si la usa de referencia o de medición. No es un hueco del enum, es una definición que hoy vive en las notas de una tarea. *Propuesta:* subir esa frase al contrato de la sección 12, para que el siguiente que lo escriba aplique el mismo listón |
| `Rondas de corrección`: `/security-review` no está en el enum de revisor | T-9 | **Se propone ampliar el enum** a `code-review \| judgment-day \| security-review \| supervisor \| humano \| ninguno`. Es una puerta real del harness (sección «Security gate» del `CLAUDE.md` raíz), produjo una ronda real en T-9, y meterla en `code-review` falsearía quién revisó. Es el único caso de la lista que pide tocar una enumeración |
| `Resultado del intento 1`: causa con nombre engañoso | T-13 | **Se descarta: ya está cerrado.** T-83 arregló el clasificador que nombraba `success` la causa de un fallo. Queda un residuo de datos: el bloque de T-13 sigue diciendo `Blocked (success)`. Repararlo es una edición de una línea que la persona puede hacer cuando quiera; no se toca aquí porque el alcance de una tarea cerrada está congelado |
| `Fallos de entorno`: un fallo que no cabe en `cuota \| LM Studio \| red \| ninguno` | T-70 | **Se descarta, y se propone una aclaración.** El campo mide el entorno DEL INTENTO DESPACHADO. El de T-70 nunca corrió — la guarda lo paró en cola — así que `ninguno` era cierto, y el fallo de sandbox de la sesión interactiva no le corresponde. *Propuesta:* que el contrato diga «del intento despachado» de forma explícita, para que el siguiente no dude |
| `Tiempo de ciclo`: una supervisada nunca pasa por `Queued` | las 6 supervisadas | **Se descarta el campo para ese modo, no el dato.** El campo mide `Queued → Done`, y una supervisada va de `To Do` a `In Progress`: por construcción es `desconocido`, y así aparece en 5 de los 6 bloques (T-69 es la excepción, porque sí pasó por `Queued` antes de bloquearse). *Propuesta:* que el contrato diga que en modo supervisada el campo no aplica, y que al comparar los dos modos se excluya — nunca contar `desconocido` como cero ni como peor |

## 12. Propuesta para la fase 1 — a revisión de la persona

Redactada, no creada. **Aquí no se crea el milestone ni ninguna tarea**: la descomposición y el criterio de salida son decisión de la persona, y esta sección existe para que los lea antes de decidir.

### 12.1 Descomposición propuesta

Siete piezas. Todas tocan `aurora-supervisor`, así que todas son **supervisadas** por la cláusula R1 de §5.

| # | Pieza | Por qué va antes o después |
| --- | --- | --- |
| 1 | Crear el repositorio `aurora-supervisor` con su `AGENTS.md` y el `CLAUDE.md` generado de él | Todo lo demás vive dentro. Es la única pieza que no depende de ninguna otra |
| 2 | El script de arranque: `claude -p --model claude-fable-5-1`, con su fichero de settings propio | Depende de 1. Cierra el «pendiente de medir» de §3.1: que `claude -p` acepte ese modelo, leído del evento `init` |
| 3 | La plantilla de launchd, con el mismo patrón que `dev.aurora.backlog-dispatch.plist` | Depende de 2: el timer arranca el script, no al revés |
| 4 | El recorrido del tablero: leer tareas y PRs por MCP y por `gh`, sin escribir nada | Depende de 1. Es la primera pieza que produce algo observable |
| 5 | La revisión de conformidad: `Mi revisión` en la tarea y en la PR (`gh pr review --comment`) | Depende de 4. Es el entregable central de la fase |
| 6 | El diálogo con Opus 5: ventana Ghostty, `Yo → Claude` y `Claude → Yo` en la tarea | Depende de 4. Separable de 5, y la única pieza con parte visual |
| 7 | `EXECUTION-MEMORY.md`: qué recuerda el supervisor entre ejecuciones | Depende de 5 y 6, porque recuerda lo que ellas producen |

Dos avisos para quien decida:

- **La pieza 5 es la que puede crecer.** «Conformidad» significa comparar una PR con los criterios de su tarea, y ese juicio es el producto de la fase entera. Si al descomponerla aparece más de un diseño razonable, es candidata a `path:sdd`; el resto son `path:direct`.
- **Ninguna pieza toca aurora-catalyst.** Si una lo necesita, no pertenece a la fase 1: es una tarea de harness de este repositorio, con su propio incidente.

### 12.2 Criterio de salida propuesto

El PRD dejó la forma esperada: «N PRs consecutivas en las que la revisión del supervisor y la de la persona coinciden en el veredicto, y ninguna discrepancia es un falso "conforme"». Se propone concretarla así:

- **N = 10 PRs consecutivas.** Del mismo orden que las 36 tareas que la fase 0 necesitó para ser creíble, y alcanzable en pocas semanas al ritmo actual del tablero.
- **Coincidir** significa el mismo veredicto sobre cada criterio de aceptación, no solo sobre la PR entera. Una PR con cuatro criterios da cuatro comparaciones.
- **Un falso «conforme» rompe la cuenta y la reinicia.** Un falso «no conforme» la interrumpe pero no la reinicia: sobra cautela, y es el error barato.
- **Se mide en `EXECUTION-MEMORY.md`**, una línea por PR, con el veredicto de cada uno y la discrepancia si la hubo.
- **La cifra se fija ANTES de arrancar la fase y no se ajusta después para llegar**, igual que hizo la fase 0 con sus 30.

Lo que la fase 1 debe medir y la fase 0 no pudo: **si el supervisor rellena los tres campos de juicio mejor que el repliegue del reconciliador.** Hoy `Rondas de corrección` está `desconocido` en el 80 % de los bloques headless (§5.2). Si tras la fase 1 sigue igual, el bloque no está midiendo el coste humano, y la decisión de la fase 2 se tomaría a ciegas.
