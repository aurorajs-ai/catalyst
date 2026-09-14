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

*Se redacta al cerrar la fase 0, a partir de los registros de §6.* Cada cláusula citará al menos un registro. Cláusulas ya fijadas por hechos, no por datos:

- **Toca otro repositorio ⇒ supervisada.** El despachador solo trabaja en aurora-catalyst.
- **Toca `.claude/` ⇒ supervisada.** Ninguna regla de los carriles concede escritura ahí (medido: `dontAsk` bloquea la edición).
- **`tier:complex` ⇒ `lane:frontier`** siempre, por la taxonomía de la skill.

Lo que la fase 0 debe responder: qué señales del registro predicen un cierre headless sin intervención correctiva, y cuáles predicen rondas de corrección o `Blocked` evitables.

## 6. Bloque de cierre «Registro de ejecución»

Un bloque de campos **fijos**, idéntico para headless y supervisada, añadido a las notas de la tarea al pasar a `Done` (`--append-notes`). En headless lo escribe el cierre del despachador; en supervisada lo escribe la persona (fase 0) o el supervisor (fases 1+). La forma final la fija la skill `catalyst-backlog`, sección 12; esta plantilla es su copia literal y las dos no deben divergir.

```markdown
## Registro de ejecución

- **Modo:** headless | supervisada — <motivo de la elección>
- **Resultado del intento 1:** Done | reintento | Blocked (<causa>)
- **Rondas de corrección:** <número> — revisor: code-review | judgment-day | supervisor | humano | ninguno
- **Arreglos posteriores al merge:** <PR que referencian la tarea tras su merge> | ninguno conocido al cierre
- **Intervenciones humanas:** <número> — tipo: respuesta a Blocked | corrección de triaje | rescate de rama | otra | ninguna
- **Fallos de entorno:** cuota | LM Studio | red | ninguno
- **Tiempo de ciclo:** <Queued → Done, p. ej. 4h 12m (2026-09-13 20:06 → 2026-09-14 00:18)>
- **Fuente:** <.backlog/.dispatch/T-nn/intento-N | PR #nnn | sin evidencia>
```

Los ocho campos se escriben siempre, en este orden y uno por línea sin envolver: la agregación que los lee es un parser de una línea. Los tres valores «vacíos» no son intercambiables — `ninguno` es una medida («no ocurrió»), `desconocido` es la ausencia de dato, y `sin evidencia` es exclusivo de `Fuente`. Ningún campo se estima.

Dos campos tienen un límite conocido en el momento del cierre. `Arreglos posteriores al merge` son PRs que aún no existen: al cerrar se escribe `ninguno conocido al cierre`. `Tiempo de ciclo` necesita dos sellos y hoy nada registra las transiciones de estado — `onStatusChange` recibe `OLD_STATUS` y `NEW_STATUS`, pero ningún fichero los conserva, y la portada de la tarea solo lleva `created_date` y `updated_date`; el campo queda `desconocido` salvo que el directorio del intento feche ambos extremos.

`Fallos de entorno` se mantiene separado de la idoneidad de la tarea: una cuota agotada, un fallo de salud de LM Studio o una caída de red no dicen nada sobre si la tarea encajaba en el carril. Mezclar las dos cosas es justo lo que hace ambigua la decisión headless/supervisada.

## 7. Modos de fallo observados del proceso manual

*Se rellena en la fase 0.* Cada entrada: modo de fallo, incidente que lo prueba (ruta), clasificación (`entorno` \| `proceso` \| `idoneidad`), y cobertura (`mecanismo existente` \| `pieza pendiente`). Una entrada sin incidente no entra.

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
