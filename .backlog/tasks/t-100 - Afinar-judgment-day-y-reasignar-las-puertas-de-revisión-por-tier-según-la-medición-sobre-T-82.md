---
id: T-100
title: >-
  Afinar judgment-day y reasignar las puertas de revisión por tier según la
  medición sobre T-82
status: In Progress
assignee: []
created_date: '2026-09-15 22:15'
updated_date: '2026-09-15 22:15'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
dependencies: []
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
- [ ] #1 judgment-day SKILL.md y prompts-and-formats.md: la regla 'solo lo que confirman ambos' desaparece; cada hallazgo CRITICAL o WARNING real lo verifica el orquestador contra el código antes de arreglarlo, lo firme uno o dos jueces; un hallazgo marcado como razonamiento estático se mide antes de actuar
- [ ] #2 judgment-day: el re-juicio tras un arreglo lo hace UN juez acotado a los hunks cambiados más el libro de hallazgos congelado; solo se relanzan dos si el arreglo tocó una frontera de autorización
- [ ] #3 judgment-day: el prompt del juez recibe los criterios de aceptación de la tarea (o los requisitos del delta spec) como criterio de revisión, exige distinguir deterministic de static-analysis y prohíbe citar comentarios de código como prueba; nombres y convenciones salen de los criterios
- [ ] #4 jd-judge-a.md y jd-judge-b.md admiten las dos líneas skill_resolution y status DESPUÉS del JSON, con la severidad alineada con prompts-and-formats.md, sin contradecir catalyst-delegation
- [ ] #5 CLAUDE.md (Quality Gates by Task Weight) y openspec/config.yaml recogen la nueva tabla: Medium directo = un juez ciego con los AC como checklist + /code-review medium; Medium SDD = un juez; Complex = dos jueces en ronda 1; /code-review high solo en modo framework; dos jueces en Medium si toca autorización, tenants o fronteras de datos; la puerta de seguridad no cambia
- [ ] #6 REGISTRY.md regenerado con catalyst-update-skill-registry y pnpm test:skills-index en verde
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
