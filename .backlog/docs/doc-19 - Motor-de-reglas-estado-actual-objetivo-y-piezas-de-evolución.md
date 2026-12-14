---
id: doc-19
title: 'Motor de reglas: estado actual, objetivo y piezas de evolución'
type: other
created_date: '2026-12-13T16:49:46Z'
updated_date: '2026-12-14T11:47:50Z'
---
Contexto vivo de la evolución del motor de reglas (BC `automation`). Tarea de contexto: **T-492**. Milestone **m-38 «Capa ontológica»**. Decisiones de la capa ontológica: doc-18.

Este documento NO es un plan de ejecución. Es el mapa: dónde está el motor, a dónde queremos llevarlo y qué piezas hacen falta. Cada pieza se saca a su propia tarea **solo cuando haya una necesidad** que la pida; el resto espera aquí.

## 1. Objetivo

- **Una base sólida que permita evolucionar el motor sin rehacer nada.** No es un objetivo primario competir con GoRules o DecisionRules, pero el motor debe poder llegar a ese nivel (servicio de decisión, composición, simulador, versiones) añadiendo piezas, no reescribiendo.
- **El motor forma parte de la capa ontológica de Aurora** (doc-18): sus entidades son los objetos, sus tipos de acción son acciones, y una tabla de decisión es una regla en forma ejecutable.
- **Preparado para los agentes de IA** cuando exista el módulo de agentes: un agente puede llamar al motor y el motor puede llamar a un agente.

## 2. Estado actual (medido en el código el 2026-12-13; registro de decisión desde 2026-12-14)

**Modelo de datos** (`blueprint/automation/rules-engine-*.module.yaml`):
- Una *definición* es una tabla de decisión: columnas (`kind`: `CONDITION` | `ACTION`) y filas con celdas. Al guardarla se generan `rule` + `condition` + `action` (`automation-rules-engine-write-plan.function.ts`).
- Cada BC registra en código su entidad, sus campos y sus tipos de acción (`registerEntity`, puerto `AUTOMATION_RULES_ENGINE_REGISTRAR`). El registro es estático por proceso: un campo personalizado nuevo aparece tras reiniciar.
- Operadores registrables (`registerOperator`, `automation-rules-engine-registry.service.ts:35`). Integrados: `EXISTS`, `NOT_EXISTS`, `EQUALS`, `NOT_EQUALS`, `IN`, `NOT_IN`.
- Acción integrada `MOVE_TO_STATE` (máquina de estados).

**Evaluación** (`backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts`):
- Reglas por prioridad ascendente y `rowId`. Condiciones solo con Y, sin O. Se evalúan todas, sin cortocircuito (líneas 130–197).
- Campo de línea: la condición se cumple si ALGUNA posición la cumple (línea 196).
- **Paso en dos fases (BR-AUTOMATION-RULES-ENGINE-032, desde T-493, PR #852):** una llamada a `evaluate` es un paso. COLLECT evalúa las condiciones de las reglas contra hechos memorizados, sin ejecutar acciones (líneas 286–317); APPLY ejecuta después las acciones de las reglas recogidas, en orden (líneas 319–347). Ninguna condición ve el efecto de una acción del mismo paso; la memoria de hechos no se vacía dentro del paso (línea 73). Un paso posterior es otra llamada del consumidor.
- Cada acción aplicada en su propio *savepoint* (`applyAction`, línea 209).
- `isStopsEvaluation`: la primera regla cumplida con esa marca corta la recogida; las acciones de las reglas ya recogidas se aplican (línea 313, BR-027).
- **Exclusión declarada (BR-AUTOMATION-RULES-ENGINE-033):** una acción declara `excludes`; si se recoge en el paso una acción de un tipo excluyente, no se ejecuta y queda `excluded` con `ACTION_EXCLUDED` (líneas 254–281, 329–339). BPP: `APPROVE` excluye `HOLD` y `REVIEW`.
- El evaluador está detrás de un puerto (`backend/src/@bridges/automation/rules-engine/`): cambiar la evaluación por dentro no toca a los BC consumidores.
- **Registro de decisión (BR-AUTOMATION-RULES-ENGINE-034 y -035, desde T-494, PR #854):** cada llamada a `evaluate` guarda una fila en `automation/rules-engine-decision`, en la misma transacción y después de las acciones: `facts` (todos los hechos resueltos en el paso), `rules` (cada regla evaluada, cumplida o no, con sus condiciones y acciones) y `contentHash` (huella de las reglas activas usadas, con la posición de evaluación en lugar de la prioridad). El puerto recibe la cuenta que causó la evaluación. Las decisiones se conservan aunque se borre el item; no hay todavía política de purga ni de archivado. BPP las lee en la línea de tiempo de la factura en lugar de su antigua traza `RULE_ACTION`.

**Lo que no hay:**
- Los campos NUMBER no tienen operadores de comparación ni de rango.
- No hay versiones: una edición de la tabla se aplica al momento.
- No hay simulador ni casos de prueba (búsqueda de `simulat|dryRun|preview` sin resultados).
- No hay salida de valores: el resultado es siempre un efecto.

**Quién lo usa:**
- iag7 (BPP): factura (cabecera) y identificación del proveedor.
- tradichem: ninguna entidad registrada.

## 3. Decisiones ya tomadas

| # | Decisión | Motivo |
| --- | --- | --- |
| M1 | No adoptar ZEN (GoRules); motor propio con el evaluador detrás de un puerto | Spike ZEN de la sesión 2026-12-12 |
| M2 | DMN no es la fuente de las reglas en prosa | DMN se queda corto para expresar una regla de negocio completa (doc-18, D4) |
| M3 | Base antes que producto: solo se construye una pieza con necesidad real, salvo la base irreversible (P1) | YAGNI; el dueño decide la base como preparación |
| M4 | La única decisión cara de cambiar más tarde es el encadenamiento; todo lo demás se añade sin rehacer | Medición de §2 y §5 |
| M5 | Las piezas no son subtareas (`-p`) de la tarea de contexto | Una subtarea ramifica y abre PR contra la rama del padre; aquí cada pieza va a `main` por separado |

## 4. A dónde queremos llegar: las piezas

| Id | Pieza | Qué resuelve | Hoy | Depende de |
| --- | --- | --- | --- | --- |
| **P1** | **Separar evaluación y efectos** (pasos: dentro de un paso se evalúa sin efectos; los efectos se aplican entre pasos) | Resultado predecible; base de P4, A, F y G | **Hecha** (T-493, PR #852): paso en dos fases (BR-032) y exclusión declarada (BR-033); deroga BR-002 y BR-003 | — |
| **P2** | **Registro de decisión con instantánea de hechos y referencia al contenido/versión de la tabla usada** | Explicar cada decisión; historial legible cuando lleguen las versiones | **Hecha** (T-494, PR #854): módulo `rules-engine-decision` con `facts`, `rules` y `contentHash` (BR-034, BR-035); deroga BR-008. El campo de versión llega con E, que puede unir versiones por el hash | — |
| P3 | Operadores de comparación y rango para NUMBER | `>`, `<`, «entre» | Solo igualdad y pertenencia | — |
| P4 | Análisis de conflictos al guardar una tabla | Reglas solapadas o contradictorias | Nada | P1 |
| A | Decisión pura: columnas de salida que devuelven valores | Servicio de decisión; llamable desde código, API o agente | Columnas solo `CONDITION`/`ACTION` | P1 |
| B | Lenguaje de expresiones (cálculos, fechas, funciones) en condiciones y salidas | Lógica que hoy no cabe en un operador | 6 operadores | P3 |
| C | Composición: una decisión llama a otra; nodos de bifurcación | Lógica en varios niveles | Tablas independientes por prioridad | A |
| D | Políticas de acierto (primera, todas, única…) | Qué pasa cuando se cumplen varias filas | Todas, con corte opcional | — |
| E | Versiones: borrador, publicada, comparación, vuelta atrás | Cambiar una tabla sin riesgo | Edición en vivo | — (P2 guarda ya la referencia) |
| F | Simulador y casos de prueba guardados por tabla | Probar antes de publicar; regresión | Nada | P1, A; E para casos por versión |
| G1 | Agente que llama al motor como herramienta | Decisiones deterministas para el agente | No hay módulo de agentes | A; acción ejecutable de doc-18 |
| G2 | El motor llama a un agente como paso | Decisiones que necesitan juicio | — | P2; umbral de confianza; revisión humana por debajo del umbral |
| H | Unir el vocabulario del motor (`registerEntity`) con `module.yaml` y `actions.yaml` | El motor como parte de la capa ontológica | Vocabulario declarado a mano en cada BC | doc-18 |

Orden por dependencias:

```
P2 registro de decision --+
P3 operadores NUMBER -----+--> B expresiones
P1 evaluacion/efectos ----+--> A decision pura --> C composicion --> G1 agente usa el motor
                          +--> P4 conflictos
                          +--> F simulador <-- E versiones
P2 --> G2 el motor usa un agente
doc-18 --> H vocabulario ontologico
```

Dónde no competir: alojamiento como servicio, SDK multilenguaje, pruebas de velocidad. La ventaja de Aurora es que el motor conoce entidades, permisos, transacción y máquina de estados.

## 5. Medición del encadenamiento (2026-12-13)

Consulta de solo lectura: detecta, por entidad, reglas posteriores que leen un campo escrito por una acción anterior (CONDITION) o que ejecutan `APPROVE` tras un `HOLD`/`REVIEW`/`MOVE_TO_STATE` (ACTION). La correspondencia acción → campos escritos está en el código, no en la base de datos, y se escribió a mano desde los registros de iag7.

| Entorno | Reglas activas | Posibles dependencias | Reales |
| --- | --- | --- | --- |
| Local (iag7) | 4 | 2 | 0 |
| iag7 development (s15, `iag7_business_partner_portal_dev`) | 10 (7 factura + 3 identificación) | 9 | 0 |

- Factura: las 6 reglas anteriores a «Aprobación final» (`APPROVE`, prioridad 1910) tienen `isStopsEvaluation`; si se cumplen, `APPROVE` no se ejecuta.
- Identificación: `ASSOCIATE_TO_SUPPLIER` reescribe `supplierTin` con el CIF del maestro y las reglas posteriores leen `SUPPLIER_TIN`. Ningún CIF escrito (`ESA28152767`, `ESA28047884`) está en una lista posterior. Si alguien lo añade, la factura recibiría una segunda asignación que sustituye a la primera: el encadenamiento aquí solo puede causar un error.

Conclusión: separar evaluación y efectos (P1) hoy no rompe ninguna tabla real. No se midió el entorno `quality` de iag7 (solo por VPN del cliente).

## 6. Cómo se trabaja con este documento

1. Cuando aparece una necesidad, se identifica la pieza (§4) y se crea su tarea en m-38, con referencia a este documento y a la tarea de contexto.
2. Cada pieza sigue su propio triaje (casi todas son Complex → SDD) y su propia PR a `main`.
3. Al fusionarse una pieza: se marca su criterio en la tarea de contexto y se actualiza §2 (estado actual) y §4 (la columna «Hoy») de este documento.
4. Una pieza descartada se marca como descartada, con el motivo, en la tarea de contexto.
5. Una medición nueva se añade en §5 con su fecha.

## Anexo: consulta de la medición del encadenamiento

Solo lectura. En s15: `docker exec -i <contenedor postgres> psql -U "$POSTGRES_USER" -d iag7_business_partner_portal_dev`, con `SET default_transaction_read_only = on;` delante. En local: `pnpm db:query "<consulta sin las líneas de comentario>"`. Si se registra un tipo de acción nuevo, añadir a `writes` los campos que escribe.

```sql
-- Read-only. Measures whether any active rule depends on the effects of an EARLIER rule of the same
-- entity (BR-AUTOMATION-RULES-ENGINE-002 chaining). One row per suspected dependency.
--
-- The write-set of each action type is declared in code, not in the database, so it is listed here by
-- hand from the iag7 registrations (purchase invoice header + supplier identification):
--   APPROVE / HOLD / REVIEW / MOVE_TO_STATE  -> state (+ issues for HOLD and REVIEW)
--   ASSOCIATE_TO_SUPPLIER                    -> supplier fields
--   DELETE                                   -> the whole item
--   FORWARD_PDF                              -> nothing
-- Two kinds of dependency are reported:
--   CONDITION: a later rule has a condition on a field an earlier rule's action writes.
--   ACTION:    a later rule runs APPROVE, whose own code reads the persisted state an earlier
--              HOLD / REVIEW / MOVE_TO_STATE may have changed.
-- A row means "possible dependency"; whether both rules can match the same item is for a person to judge.
WITH writes (action_code, field_pattern) AS (
  VALUES
    ('APPROVE', '%STATE%'), ('HOLD', '%STATE%'), ('REVIEW', '%STATE%'), ('MOVE_TO_STATE', '%STATE%'),
    ('HOLD', '%ISSUE%'), ('REVIEW', '%ISSUE%'),
    ('ASSOCIATE_TO_SUPPLIER', 'SUPPLIER%'),
    ('DELETE', '%')
),
active_rule AS (
  SELECT r.id, r.entity_id, r.priority, r.row_id, r.name, r.is_stops_evaluation
  FROM automation_rules_engine_rule r
  WHERE r.is_active AND r.deleted_at IS NULL
),
rule_action AS (
  SELECT a.rule_id, t.code AS action_code
  FROM automation_rules_engine_action a
  JOIN automation_rules_engine_action_type t ON t.id = a.action_type_id
  WHERE a.deleted_at IS NULL
),
rule_condition AS (
  SELECT c.rule_id, f.code AS field_code
  FROM automation_rules_engine_condition c
  JOIN automation_rules_engine_field f ON f.id = c.field_id
  WHERE c.deleted_at IS NULL
),
pair AS (
  SELECT e.entity_type, earlier.name AS earlier_rule, earlier.priority AS earlier_priority,
         later.name AS later_rule, later.priority AS later_priority,
         earlier.is_stops_evaluation AS earlier_stops,
         ea.action_code AS earlier_action, later.id AS later_id
  FROM active_rule earlier
  JOIN active_rule later
    ON later.entity_id = earlier.entity_id
   AND (later.priority, later.row_id) > (earlier.priority, earlier.row_id)
  JOIN rule_action ea ON ea.rule_id = earlier.id
  JOIN automation_rules_engine_entity e ON e.id = earlier.entity_id
)
SELECT p.entity_type, 'CONDITION' AS kind, p.earlier_priority, p.earlier_rule, p.earlier_action,
       p.earlier_stops, p.later_priority, p.later_rule, lc.field_code AS read_by_later
FROM pair p
JOIN rule_condition lc ON lc.rule_id = p.later_id
JOIN writes w ON w.action_code = p.earlier_action AND lc.field_code LIKE w.field_pattern
UNION ALL
SELECT p.entity_type, 'ACTION', p.earlier_priority, p.earlier_rule, p.earlier_action,
       p.earlier_stops, p.later_priority, p.later_rule, la.action_code
FROM pair p
JOIN rule_action la ON la.rule_id = p.later_id AND la.action_code = 'APPROVE'
WHERE p.earlier_action IN ('HOLD', 'REVIEW', 'MOVE_TO_STATE')
ORDER BY 1, 3, 7;
```
