---
id: doc-14
title: 'Protocolo del experimento: vía directa con plan para soluciones'
type: guide
created_date: '2026-11-02T09:19:00Z'
---

Protocolo de la vía directa con plan para las tareas de **solución** (bounded contexts de dominio). El
framework y el harness siguen con SDD. Lo aplica toda tarea del experimento de la tarea que enlaza este
documento.

## Qué tareas entran

- Las próximas 10 tareas de solución Medium o Complex, en bounded contexts que tengan `processes.yaml`
  y reglas de negocio.
- Etiquetas: `path:direct` y su `tier:` real. No hay etiqueta nueva: hoy no existe ninguna Complex con
  `path:direct`, y una Medium del experimento se reconoce por su *Implementation Plan*.
- En una Complex, la orden de no usar SDD es explícita y se anota en la tarea: «Experimento: vía
  directa con plan».

## El plan (campo *Implementation Plan* de la tarea)

1. **Consulta de catálogos antes de diseñar.**
   - Reglas de negocio: `blueprint/business-rules-index.json` por bounded context y las reglas que toca.
   - Reglas del harness: `blueprint/harness-rules-index.json` por `byPath` de los ficheros previstos.
   - Si hay una contradicción con una regla de negocio, o un VIOLATE de una regla del harness
     `blocking`: PARAR y preguntar (derogar / excepción / justificar que no hay conflicto).
2. **Declaraciones.**
   - Procesos afectados: `<bc>.<id>` y la acción, o `None`.
   - Reglas de negocio: `mantiene` / `deroga` / `extiende` / `Nuevas`, o `None`.
   - Reglas del harness: `COMPLY` / `VIOLATE` / `DEROGATE` con una línea de motivo, o `None`.
3. **Diseño.** Si hay más de un enfoque razonable, al menos dos con sus pros y contras, y el elegido
   con su motivo. Estrategia de test y runner.
4. **Pasos**, con el test que falla antes de cada implementación (TDD).

## Criterios de aceptación de cada tarea

- Cada criterio de **dominio** (un «si / no puede / solo cuando») nombra dónde queda documentado: un
  id de regla (nueva o existente) o una sección de CONTEXT.md.
- Las reglas nuevas se escriben en el mismo PR con `catalyst-business-rules-guard` (sin `promote`).
- Si la tarea toca permisos, anota dónde quedaron documentados (hueco estructural conocido: ninguna
  regla de agregado los enuncia).

## Verificación

- Las puertas de `CLAUDE.md` por tier, sin cambios: TDD, judgment-day, `/code-review`,
  `/security-review` según la superficie.
- La adenda de conformidad (veredicto doble: defectos y conformidad) se aplica también a Complex.
- El juez de conformidad comprueba, además, que la regla o la sección que nombra cada criterio de
  dominio existe en el PR y enuncia ese comportamiento. Un criterio sin sitio es un hallazgo y vuelve
  a implementación.
- En cada Complex, una comprobación en contexto nuevo dice qué requisitos de dominio habría recogido
  una spec y si están en una regla, un proceso, CONTEXT.md o en ninguno. Los requisitos de framework y
  de operación del desarrollador quedan fuera por diseño.

## Qué se mide (igual para el experimento y para el histórico)

- Arreglos posteriores al merge, contados a posteriori: commits `fix` sobre los mismos ficheros en las
  4 semanas siguientes.
- Rondas de judgment-day y hallazgos graves. Cada tarea del experimento anota en sus notas, por ronda,
  cuántos hallazgos graves verificó el orquestador: el «Registro de ejecución» guarda las rondas, no
  la gravedad.
- Tiempo de ciclo.
- Por tier y por vía: directa sin plan (histórico Medium), SDD (histórico Complex), vía nueva.
