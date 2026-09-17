---
id: T-112
title: 'Grafo de dependencias del tablero (generado, no editar)'
status: To Do
assignee: []
created_date: '2026-09-17 10:53'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:board'
dependencies: []
type: chore
ordinal: 1
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Vista generada desde el campo dependencies de cada tarea abierta. No editar a mano y no encolar: la fuente es el front matter, esto solo lo pinta. Cada flecha significa que la tarea no empieza hasta que la de arriba tenga su PR mergeado.

PRUEBA DE PINTADO — variante A, texto plano:

— Cadenas —
◐ T-110 [In Progress]
   └▶ ○ T-106 [To Do]
      └▶ ○ T-108 [To Do]
         └▶ ○ T-107 [To Do]
   └▶ ○ T-107 [To Do] (ya listada)
   └▶ ○ T-109 [To Do]
      └▶ ○ T-108 [To Do] (ya listada)
— Libres (sin enlaces abiertos) —
T-111

PRUEBA DE PINTADO — variante B, bloque de código:

```
— Cadenas —
◐ T-110 [In Progress]
   └▶ ○ T-106 [To Do]
      └▶ ○ T-108 [To Do]
         └▶ ○ T-107 [To Do]
   └▶ ○ T-107 [To Do] (ya listada)
   └▶ ○ T-109 [To Do]
      └▶ ○ T-108 [To Do] (ya listada)
— Libres (sin enlaces abiertos) —
T-111
```
<!-- SECTION:DESCRIPTION:END -->
