---
id: T-100
title: >-
  Afinar judgment-day y reasignar las puertas de revisión por tier según la
  medición sobre T-82
status: Done
assignee: []
created_date: '2026-09-15 22:15'
updated_date: '2026-09-15 22:49'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
dependencies: []
references:
  - 'https://github.com/avvale/aurora-catalyst/pull/221'
priority: medium
type: enhancement
ordinal: 90000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: judgment-day solo arregla lo que confirman ambos jueces y re-juzga con dos jueces sobre todo el objetivo tras cada arreglo. Medido el 2026-09-15/16 sobre el diff de T-82 (sin puertas previas): los dos defectos graves los vio UN solo juez cada uno (tenantId obsoleto en re-parent, update en bloque sin guarda de businessPartnerId) y la regla los habría descartado; el único hallazgo en que coincidieron era el de menor impacto. Los jueces (2 agentes, 1,7M tokens, 9 min) cazaron 3 de 5 defectos reales; /code-review low 0/5 (0,2M), medium 1/5 + 4 de calidad (17 agentes, 4,5M, 11 min), high 3/5 + 6 de calidad (26 agentes, 9,2M, 23 min). Ningún nivel de code-review vio el agujero de seguridad. Además jd-judge-a/b.md prohíben emitir skill_resolution y ambos jueces devolvieron none con rutas inyectadas (deriva frente a catalyst-delegation).

Cambio: (1) en judgment-day sustituir la regla de coincidencia por verificación del orquestador de cada hallazgo severo, re-juzgar con UN juez acotado a los hunks arreglados, y pasar los criterios de aceptación como criterio de revisión; (2) alinear jd-judge-a/b.md con el contrato de delegación; (3) reasignar las puertas por tier en CLAUDE.md y openspec/config.yaml: Medium directo = un juez ciego con los AC como checklist + /code-review medium; Medium SDD = un juez; Complex = dos jueces ronda 1; /code-review high solo en modo framework; dos jueces también en Medium si toca autorización, tenants o fronteras de datos. Medición completa en la memoria del proyecto (project_judgment_day_vs_code_review_measured_t82).

Test command: pnpm test:skills-index

Files to touch:
- .claude/skills/judgment-day/SKILL.md
- .claude/skills/judgment-day/references/prompts-and-formats.md
- .claude/agents/jd-judge-a.md
- .claude/agents/jd-judge-b.md
- .claude/skills/REGISTRY.md
- CLAUDE.md
- openspec/config.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 judgment-day SKILL.md y prompts-and-formats.md: la regla 'solo lo que confirman ambos' desaparece; cada hallazgo CRITICAL o WARNING real lo verifica el orquestador contra el código antes de arreglarlo, lo firme uno o dos jueces; un hallazgo marcado como razonamiento estático se mide antes de actuar
- [x] #2 judgment-day: el re-juicio tras un arreglo lo hace UN juez acotado a los hunks cambiados más el libro de hallazgos congelado; solo se relanzan dos si el arreglo tocó una frontera de autorización
- [x] #3 judgment-day: el prompt del juez recibe los criterios de aceptación de la tarea (o los requisitos del delta spec) como criterio de revisión, exige distinguir deterministic de static-analysis y prohíbe citar comentarios de código como prueba; nombres y convenciones salen de los criterios
- [x] #4 jd-judge-a.md y jd-judge-b.md admiten las dos líneas skill_resolution y status DESPUÉS del JSON, con la severidad alineada con prompts-and-formats.md, sin contradecir catalyst-delegation
- [x] #5 CLAUDE.md (Quality Gates by Task Weight) y openspec/config.yaml recogen la nueva tabla: Medium directo = un juez ciego con los AC como checklist + /code-review medium; Medium SDD = un juez; Complex = dos jueces en ronda 1; /code-review high solo en modo framework; dos jueces en Medium si toca autorización, tenants o fronteras de datos; la puerta de seguridad no cambia
- [x] #6 REGISTRY.md regenerado con catalyst-update-skill-registry y pnpm test:skills-index en verde
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios de aceptación (rama task/T-100, commit 37cd50075, PR #221):

- AC1: .claude/skills/judgment-day/SKILL.md líneas 26-32 (Hard Rules: verificación del orquestador de cada hallazgo severo, resultados verified/refuted/unverifiable, medición de los hallazgos static-analysis) y references/prompts-and-formats.md tabla de veredicto con columnas Reported by y Verification.
- AC2: SKILL.md línea 32 y paso 6 de Execution Steps; prompts-and-formats.md sección Re-judgment prompt: un juez sobre los hunks cambiados más el libro congelado, dos si el arreglo tocó una frontera de autorización o de datos.
- AC3: prompts-and-formats.md secciones Acceptance criteria to judge against y Evidence discipline; criterio TEST QUALITY añadido; Naming/conventions eliminado de Review Criteria; un solo formato de salida (JSON de la definición del agente).
- AC4: .claude/agents/jd-judge-a.md y jd-judge-b.md líneas 37-40 emiten skill_resolution y status tras el JSON con los enumerados de catalyst-delegation; idénticos salvo la letra; jd-fix-agent.md alineado con el mismo contrato y vocabulario verified.
- AC5: CLAUDE.md tabla Quality Gates by Task Weight líneas 183-185 y párrafos Verification gate y Conformity addendum; openspec/config.yaml líneas 256-264 (puerta FINAL). La puerta de seguridad no cambia.
- AC6: .claude/skills/REGISTRY.md fila judgment-day igual a la descripción del frontmatter; pnpm test:skills-index 21 de 21.

Verificación: un juez ciego en contexto fresco con los seis criterios como checklist encontró seis incoherencias reales (formato doble de salida, contrato antiguo en el agente de arreglo, disparador del re-juicio incompleto, ambigüedad de code-review high en config.yaml, campo Skill Resolution antiguo), todas verificadas y corregidas; re-juicio acotado con un juez: un resto de vocabulario confirmed en jd-fix-agent.md, corregido. pnpm test:packager 225 de 225; espejo del packager regenerado (ocho copias en packages/cli/src/templates/monorepo). pnpm hr:lint-barrels reporta 51 hallazgos preexistentes en ficheros que el diff no toca. Prettier no aplica a los ficheros tocados.

Fuera de alcance, anotado en la PR: la copia global ~/.claude/skills/judgment-day sombrea a la del proyecto al invocarla por Skill; el fork de /code-review no entrega su informe hasta que se le pide.

## Registro de ejecución

- **Modo:** supervisada — el cambio toca CLAUDE.md y .claude/, rutas duras que el despachador no admite
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #221
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-15 22:49
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
