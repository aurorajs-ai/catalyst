---
id: T-7
title: >-
  Decidir dónde vive la documentación de formato de reglas: references de skill
  o docs/
status: Done
assignee: []
created_date: '2026-09-07 23:41'
updated_date: '2026-09-10 07:15'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:harness'
milestone: m-0
dependencies: []
priority: medium
type: docs
ordinal: 77500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
La documentación de FORMATO de reglas está duplicada en dos sitios, y ninguna puerta detecta la deriva: se cambia la plantilla en uno y el otro empieza a mentir en silencio.

Medido el 2026-09-08 contra main:

| Mecanismo | references de la skill | docs/<x>-rules/README.md |
| business  | format.md 8 KB, workflow.md 13 KB, audit.md 10 KB | 43 KB |
| harness   | format.md 11 KB, enforcement.md 10 KB | 20 KB |

Cinco secciones solapan en AMBOS pares: estructura del fichero, frontmatter, plantilla de la sección canónica, identificadores y estado/severidad. En business solapan además punteros cross-agregado y cascadas, con los mismos títulos literales.

Quién lee cada cosa, medido:
- `docs/<x>-rules/README.md` y `ARCHITECTURE.md`: NADIE de forma automática salvo la propia skill, que manda leerlos ("For high-level system context read docs/business-rules/README.md. For deep technical detail read ARCHITECTURE.md"). Los citan también el CLAUDE.md raíz y el README del repositorio como "las convenciones".
- `_schema.json`: lo leen SCRIPTS (parse-catalog.ts, validate-catalog.ts, el pre-commit). No puede vivir dentro de .claude/skills/ sin acoplar la herramienta a la configuración del agente.
- `INDEX.md`: SALIDA generada por br:generate / hr:generate. Es un informe, no material de consulta.
- `MIGRATION.md` (solo business): registro histórico, sin lector automático.

La decisión a tomar es dónde vive cada pieza, con el criterio de QUIÉN la lee — no mover ficheros por simetría. Forma probable, a validar: la parte de formato y de flujo baja a references de su skill (el patrón ya existe y está montado); ARCHITECTURE.md, _schema.json e INDEX.md se quedan en docs/ porque los lee un script, o son salida generada, o van dirigidos a quien toca scripts/ y no a quien escribe una regla.

Por qué NO es cosmético: define una convención que el trabajo futuro sigue, y cambia lo que hereda un proyecto generado — el packager copia `docs/**` y `.claude/**`, así que el material viaja igual, pero deja de viajar duplicado. Si la decisión pide una puerta nueva que detecte la duplicación, eso es un artefacto arquitectónico y exige consentimiento explícito antes de crearlo.

Hallazgo colateral a resolver aquí o en su propia tarea: `docs/PRD-RELACIONES-CRUZADAS.md` es un documento de proyecto (un defecto del PoC Bip&Drive) viviendo en un directorio reservado a documentación heredable, así que hoy cualquier proyecto generado nace con un PRD de Bip&Drive dentro. El resto de `docs/` es material de framework; ese fichero es el intruso.

Test command: pnpm test:packager

Files to touch:
- docs/business-rules/
- docs/harness-rules/
- .claude/skills/business-rules-guard/
- .claude/skills/harness-rules-guard/
- CLAUDE.md
- README.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Está decidido y escrito qué pieza vive en references de skill y qué en docs/, con el criterio de quién la lee
- [x] #2 Ninguna sección de formato queda duplicada entre docs/<x>-rules/README.md y el format.md de su skill, ni en business ni en harness
- [x] #3 Los punteros del CLAUDE.md raíz y del README del repositorio apuntan al sitio nuevo
- [x] #4 _schema.json sigue donde los scripts lo leen, y pnpm br:validate y pnpm hr:validate pasan
- [x] #5 pnpm test:packager pasa y el espejo refleja el estado nuevo
- [x] #6 Existe una guardia que detecta una futura duplicación, o está escrito por qué se decidió no tenerla
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-10 05:58
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-7/, y con updated_date de hace 8.2h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

author: claude-session
created: 2026-09-10 06:08
---
El bloqueo del comentario #1 es un falso positivo del vigilante. No era un `In Progress` huérfano de un despacho muerto: era una sesión interactiva viva, sin lock ni slot porque nunca pasó por el dispatcher. El `updated_date` llevaba 8.2h parado porque esta sesión escribió en el tablero una sola vez, al empezar.

Trabajo terminado. Rama `docs/rules-format-location`, cinco commits, PR https://github.com/avvale/aurora-catalyst/pull/126.

Puertas: `br:validate` 0, `hr:validate` 0, `test:packager` 219/219, `openspec validate --strict` 0, prettier limpio, espejo sin diff al regenerarlo.

Revisión doble a ciegas: cinco hallazgos confirmados por ambos jueces y dos vistos por uno y medidos ciertos. Los siete arreglados; la re-judicatura acotada volvió limpia de los dos jueces.

Sigue `In Progress` a la espera de la revisión de la PR.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Cerrada. La documentación de formato de reglas vive donde está su lector.

**Criterio.** El formato y el procedimiento bajan a las `references/` de su skill, porque los lee el agente mientras escribe una regla. El mecanismo se queda en `docs/`, porque lo lee quien toca `scripts/`. `_schema.json` no se mueve: lo lee un validador por ruta fija. `INDEX.md` tampoco: lo escribe un generador. Los dos README pasan a mapas de entrada — business 927 → 44 líneas, harness 395 → 39.

**Guardia (#6).** `HR-DOCS-001` en `blueprint/harness-rules/docs-location.md`. Entrada de catálogo, no código: el content-guard que ya existía la recoge del índice. Demostrada bloqueando y dejando pasar. Su límite está escrito: solo ve las escrituras de la IA.

**PRD intruso.** `docs/PRD-RELACIONES-CRUZADAS.md` → `.backlog/docs/`. Ocho citas actualizadas; el archivo de OpenSpec conserva la ruta vieja por ser registro histórico.

**Revisión.** Doble a ciegas. Cinco hallazgos confirmados por ambos jueces, dos vistos por uno y medidos ciertos. El más grave era propio: el cambio publicaba la segunda regla con `detect` y dejaba ocho sitios diciendo que solo había una. El arreglo no enumera reglas, hace autoridad al índice generado. Re-judicatura limpia.

**Entrega.** PR #126 mergeada. Cambio archivado en `openspec/changes/archive/2026-09-10-split-rules-docs-by-reader/`, con sus 5 requisitos volcados a `openspec/specs/documentation-conventions/`.

**Aplazado a propósito:** harness sigue sin guía de interpretación de su auditoría, que business sí tiene (`references/audit.md`). Es contenido nuevo, no reubicación.
<!-- SECTION:FINAL_SUMMARY:END -->
