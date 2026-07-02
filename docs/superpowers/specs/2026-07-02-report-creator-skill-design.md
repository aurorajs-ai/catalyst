# Diseño: skill `catalyst-report-creator` + seed de instancias curadas

**Fecha**: 2026-07-02
**Estado**: aprobado (pendiente de implementación)
**Vía**: directa (sin OpenSpec), tier Medium — TDD + `/code-review` para el código; la skill es documentación.

## Objetivo

Dotar a Claude Code (en este repo) de una guía para crear reportes a partir de una
**necesidad de negocio en lenguaje natural** — "quiero un reporte que me muestre X,
agrupado por Y, sacando la media de Z" — cubriendo tanto cubos como instancias, y con
un protocolo de preguntas que cierre los gaps de información antes de escribir código.

Dos entregables:

1. **Skill** `catalyst-report-creator` en `.claude/skills/` (raíz del monorepo).
2. **Refactor del seed de sistema** para que un cubo pueda declarar varias instancias
   curadas (hoy el seed solo soporta una instancia mínima auto-generada por cubo).

## Decisiones ya tomadas

| Decisión | Elección | Motivo |
| --- | --- | --- |
| ¿Skill o CLAUDE.md? | Skill | CLAUDE.md es contexto siempre activo; esta guía es larga y bajo demanda |
| Audiencia | Claude Code en este repo | Confirmado por el usuario |
| Ubicación | `.claude/skills/` raíz (no `backend/`) | El trigger es una frase de negocio, anterior a tocar ficheros backend; mismo criterio que `catalyst-schema` |
| Vía de instancias | Seed de sistema versionado | Confirmado por el usuario; las instancias ad-hoc por CRUD quedan fuera del alcance |
| Refactor del seed | Ahora, junto a la skill | Sin él, la vía "instancia directa" documentaría un flujo que el código no permite (drift de nacimiento) |
| Formalización | Directa, sin OpenSpec | Cambio pequeño y acotado; este doc deja el rastro escrito |

## Parte 1 — La skill

### Triaje en cascada (núcleo)

Ante una necesidad de reporte, la IA inventaría lo existente (ficheros `*.cube.ts`,
registros `ReportEngineModule.forFeature`, instancias de sistema declaradas) y baja
por cuatro niveles, deteniéndose en el **primero** que aplique:

| Nivel | Pregunta | Acción |
| --- | --- | --- |
| L1 | ¿Ya existe una instancia que da esta información? | Avisar al usuario ("ya existe, es X") y no crear nada salvo que insista |
| L2 | ¿Hay un cubo cuya whitelist cubre dimensiones, medidas y filtros pedidos? | Crear solo la instancia (declaración en el seed) |
| L3 | ¿Hay un cubo del mismo contexto que casi cubre la necesidad? | Evaluar extender el cubo vs crear uno nuevo (criterio abajo) |
| L4 | No hay cubo relacionado | Crear cubo nuevo + instancia |

**Criterio L3 (extender vs nuevo)**: se **extiende** si la necesidad comparte tabla de
hechos y grano con el cubo existente y solo faltan dimensiones/medidas (cambio aditivo:
no rompe instancias existentes). Se crea cubo **nuevo** si cambia la tabla de hechos, el
grano, o exige joins que alterarían la cardinalidad de lo ya publicado (un join `many`
nuevo puede convertir en insegura una medida `SUM`/`AVG` que hoy es válida).

### Protocolo de entrevista (cierre de gaps)

La skill enseña a traducir la frase de negocio a la terminología del motor
("agrupado por" → dimensiones, "la media de" → medida `AVG`, "que solo muestre" →
filtros) y define las preguntas obligatorias cuando falte información — una a una,
siempre con propuesta por defecto:

- Entidad / tabla de hechos (¿de qué BC son los datos?).
- Agrupaciones (dimensiones) y agregaciones (medidas + función).
- Filtros deseados (con la limitación actual: filtro de medida = solo `>=`).
- Categoría del reporte (y color si es nueva → `CATEGORY_PALETTE`).
- Visibilidad y tenant de la instancia.
- `resultMode` (`client` con cap de filas vs `server` paginado).
- Permisos requeridos del cubo.

**Regla de oro**: la IA nunca inventa una columna de tenant, una cardinalidad de join
ni un permiso. Si no puede verificarlo leyendo el código, pregunta.

### Vía A — instancia sobre cubo existente

- Componer la `selection` (`dimensions`, `measures`, `filters?`, `sort?`) validada
  contra la whitelist del cubo con las mismas reglas que el runtime
  (`validateReportSelection` + guard de cardinalidad), para fallar en diseño y no
  en ejecución.
- Declararla como instancia curada del cubo (ver Parte 2) — código versionado por PR.

### Vía B — cubo nuevo

Walkthrough anclado en `accounts-by-role.cube.ts` como plantilla anotada:

- Naming de la key: `<bc>.<módulo>.<nombre>`.
- Fichero en `backend/src/@app/<bc>/<módulo>/infrastructure/cubes/<nombre>.cube.ts`.
- Checklist de `tenantColumns` para **cada** alias (tabla primaria + cada join),
  incluidos pivots/lookups sin tenant propio (apuntan transitivamente al de la tabla
  de hechos).
- Decisión de cardinalidad (`one`/`many`) por join, con su implicación de seguridad
  de datos (fan-out).
- `requiredPermissions` solo con permisos ya seedados por el CRUD del BC dueño.
- `display` 100 % serializable (nunca funciones; `cellRenderer` = clave de registry).
- Registro en `ReportEngineModule.forFeature([...])` del módulo `@api` generado
  (sección MANUALLY MAINTAINED).
- Categoría nueva → añadirla a `CATEGORY_PALETTE`.

### Verificación y gotchas

- El boot valida el registro del cubo (falta un `tenantColumns` → la app no arranca);
  arrancar el backend es el smoke mínimo.
- Tabla de gotchas condensada (los 14 hallazgos de la exploración: tenant transitivo,
  cardinalidad y SUM/AVG, `isArray`/`nullable` en tenant, filtros dimensión vs medida,
  cap de `client` mode sin datos parciales, `hasTenant: false` con scoping hand-rolled
  del catálogo, permisos custom no auto-seedados, time-grains sin ejemplo real, etc.).

### Formato

`SKILL.md` con frontmatter de triggers (frases de necesidad de reporte + identificadores
técnicos: `ReportCube`, `definitionKey`, `selection`, `forFeature`…) siguiendo
`catalyst-skill-creator`. Si el contenido crece, el detalle de la vía B puede ir a
`references/`. Tras crearla: `catalyst-update-skill-registry`.

## Parte 2 — Refactor del seed (instancias curadas declarables)

### Problema

`reporting-system-reports.seed.ts` hace find-or-create por `{ definitionKey, isSystem }`
(sin `name`): una segunda instancia sobre el mismo cubo nunca se crearía. La limpieza
de huérfanos borra por `definitionKey` no registrado, sin conocer instancias declaradas.

### Diseño elegido

- El cubo declara sus instancias curadas: campo opcional `systemReports?: CubeSystemReport[]`
  en la interfaz `ReportCube` (`report-cube.types.ts`), con `name`, `description?` y
  `selection`. Sin campo `visibility`: las filas de sistema ignoran visibility por diseño
  del dominio (siempre públicas) — ofrecer el knob sería un no-op que sobre-expone
  (hallazgo del code-review). Colocado junto al cubo: viaja por el token
  `AURORA_REPORT` ya inyectado en el seeder — cero DI nueva.
- **Validación al registro**: `validateCubeRegistration` valida cada `selection`
  declarada contra la whitelist del propio cubo (dimensiones/medidas/filtros/sort) y
  el guard de cardinalidad → fail-fast al boot, coherente con la filosofía del motor.
- **Seeder**:
  - Si el cubo declara `systemReports`, se seedean esas (find-or-create por
    `definitionKey + name + isSystem`); la instancia mínima auto-generada solo se crea
    cuando el cubo NO declara ninguna.
  - Limpieza de huérfanos ampliada: borra filas `isSystem` cuyo `definitionKey` no está
    registrado (comportamiento actual) **y** filas de un cubo registrado cuyo `name` ya
    no está en el conjunto esperado (renombrados/retirados). Refinamientos del
    code-review: la limpieza name-based de un cubo solo corre si su conjunto esperado se
    seedeó con éxito en este boot (un fallo transitorio no puede dejar al cubo sin
    reports); toda fila borrada limpia antes sus favoritos (el FK del pivot no tiene
    cascade en BD); y `validateCubeRegistration` rechaza nombres duplicados dentro de
    `systemReports` (name es la clave de identidad). Semántica explícita: las filas
    `isSystem` son propiedad del código — el seed las converge; un renombre manual será
    revertido en el siguiente boot.
- Sin cambio de esquema de BD (solo lógica de seed + tipos del motor) — no aplica la
  operator note de `DROP TABLE`.

Alternativa descartada: token DI separado (`AURORA_SYSTEM_REPORT` + `forFeature` propio).
Más ceremonia y separa la instancia de su cubo sin ganancia — la instancia curada
pertenece conceptualmente al cubo.

### Tests (TDD)

- `validateCubeRegistration`: rechaza `systemReports` con ids fuera de whitelist y
  medidas que violan cardinalidad; acepta declaraciones válidas.
- Seeder: crea declaradas, no duplica en segundo boot, omite la mínima cuando hay
  declaradas, limpia huérfanas por key y por name.

Nota: el motor (`@aurora/modules/report-engine`) es hand-written puro (sin `@Auth` en
las piezas a tocar), así que no aplica la limitación Jest/ESM de clases decoradas.

## Fuera de alcance

- Instancias ad-hoc de usuario vía CRUD/Monaco (existe, pero la skill no lo cubre).
- Report builder visual (excluido explícitamente en el OpenSpec original).
- IA embebida en el producto (posible reutilización futura del contenido, no ahora).
- Operador configurable en filtros de medida (hoy solo `>=`; la skill lo documenta
  como limitación, no lo cambia).

## Riesgos

- **Drift skill ↔ motor**: si el motor evoluciona (p. ej. operadores de filtro), la
  skill queda desactualizada. Mitigación: la skill referencia rutas de ficheros como
  fuente de verdad, no duplica firmas completas.
- **Instalaciones existentes**: al declarar `systemReports` en un cubo que ya seedeó su
  instancia mínima, la limpieza ampliada borrará la mínima (name distinto). Es el
  comportamiento deseado (pre-producción), pero se documentará en el seed.
