---
scope: project
bounded_contexts: []
last_updated: 2026-05-28
keywords:
  - solution mode
  - modo solución
  - framework mode
  - modo framework
  - yagni
  - fix targeted
  - parche específico
  - loop defensivo
  - defensive workaround
  - catalyst-dev-mode
paths:
  - backend/src/@app/**
  - frontend/src/app/**
---

# Modos de desarrollo (Solution vs Framework)

> **Glosario**:
>
> - **Solution mode**: modo de desarrollo del proyecto (conmutable con `/catalyst-dev-mode`).
>   Mentalidad "shortest path": consumir el framework, no diseñar para hipotéticos.
> - **Framework mode**: modo para tocar el codegen o el package upstream. Mentalidad de diseño
>   general (PR upstream, cambio de template).
> - **YAGNI**: "You Aren't Gonna Need It" — no construir generalidad que no tiene caso de uso visible.

---

## HR-MODES-001 — Solution mode = YAGNI sobre el campo afectado

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                            |
| Severidad | `informational`                                                        |
| Origen    | auto-memory `feedback_solution_mode_yagni.md` (originSessionId fd21ff72); derogada 2026-09-24, ver `### Derogación` |

### Enunciado

En **Solution mode**, cuando un campo concreto sufre un bug, el fix es ESPECÍFICO a ese campo, no un
loop defensivo genérico "por si en el futuro aparece otro caso similar". Generalizar a "todos los
campos del mismo tipo por si acaso" añade superficie de bug y desorienta a un futuro lector que ve un
guard genérico sin caso de uso visible. Si el bug es upstream y reaparecerá en más sitios, el camino
correcto es **Framework mode**: un PR al package upstream o un cambio en el codegen, NO un workaround
defensivo replicado en cada handler. YAGNI aplica específicamente a workarounds locales, casts, loops
"por si acaso" y helpers prematuros.

Ejemplo concreto: ante el bug de `Obj.diff` (sparse-array) sobre `scopeOptions`, el fix correcto
fueron 3 líneas dirigidas al campo afectado, no un loop genérico sobre todas las keys del payload:

```ts
if ('scopeOptions' in dataToUpdate) {
  dataToUpdate['scopeOptions'] = payload.scopeOptions;
}
```

El fix genérico ("todos los arrays escalares por si acaso") habría sido trabajo de Framework mode:
arreglar `Obj.diff` en el paquete framework, `packages/core-back`.

### Casos exhaustivos

| #   | Situación                                                              | ¿Permitido? | Acción correcta                                                                                       |
| --- | ---------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------- |
| 1   | Bug que afecta a un solo campo concreto                                  | SÍ          | Parchear ese campo por nombre, aunque "pique" que vengan más; mínimo número de líneas.                |
| 2   | Bug upstream que reaparecerá en más sitios                              | SÍ          | Cambiar a Framework mode: PR al package upstream o cambio en el codegen. No workaround por handler.   |
| 3   | Loop defensivo "por si acaso" sobre todos los campos en Solution mode    | **NO**      | Limitar el fix al campo afectado. La generalización es Framework mode, no Solution mode.              |

### Anchor patterns

Un futuro guard (o reviewer) debe vigilar:

- Loops sobre `Object.keys(...)` / `Object.entries(...)` con `Array.isArray` + `JSON.stringify`
  añadidos en un handler para "defender cualquier futuro caso" sin un caso de uso presente.
- Helpers o guards nuevos cuya única justificación en el PR sea "por si en el futuro…".
- Diffs que crecen mucho más allá del campo nombrado en el bug report mientras el modo activo es
  Solution.

### Reglas relacionadas

- **HR-ACL-002** — corolario en tipos: consumir el tipo canónico y estrechar en el punto de uso; las
  abstracciones defensivas (interfaces locales, double casts) son el mismo anti-patrón de
  generalización prematura.

### Derogación

2026-09-24: el modo de desarrollo (Framework/Solution) se retira del harness — medido redundante.
Seis sesiones headless tomaron la misma decisión trabajando en Framework, en Solution y sin modo
activo, citando en los tres casos las golden rules 2 (arreglar donde nace, sin red de seguridad) y 3
(YAGNI) de `CLAUDE.md`. El archivo `.catalyst-dev-mode` no era leído por ningún guard, dispatcher, CI
ni hook que decidiera nada a partir de él: solo inyectaba un texto de mindset en el hook
`SessionStart` y en la status line. La sustancia de esta regla — un fix dirigido al campo afectado; un
problema nacido upstream se arregla upstream, nunca con un workaround defensivo por handler — queda
cubierta por las golden rules 2 y 3 de `CLAUDE.md`. No se crea una HR sustituta.
