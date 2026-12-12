---
id: doc-18
title: 'Capa ontológica: objetos, reglas, acciones y procesos'
type: other
created_date: '2026-12-12T20:02:14Z'
updated_date: '2026-12-12T20:02:17Z'
---
Decisiones del milestone **m-38 «Capa ontológica»**, tomadas en sesión el 2026-12-12. Tareas: T-490, T-491.
Página de concepto en las docs: `concepts/workflow/ontology` (describe solo el estado actual; este documento guarda el razonamiento y lo pendiente).

## 1. Objetivo

Que una persona de negocio, o un agente, consulte y actúe sobre los objetos de una aplicación sin conocer el modelo técnico. Es la idea de la ontología de Palantir: objetos, relaciones, acciones con tipo, permisos y reglas, como una capa semántica sobre el almacenamiento.

## 2. Las cuatro capas

```
PROCESO  (intención)        goal + secuencia de acciones      blueprint/<bc>/processes.yaml
   | ordena
ACCIÓN   (qué hace el usuario)  crear / abrir                 blueprint/<bc>/actions.yaml
   | la gobiernan
REGLA    (qué debe cumplirse)                                 blueprint/<bc>/business-rules/*.md
   | sobre
OBJETO   (datos y relaciones)                                 blueprint/<bc>/*.module.yaml
```

| Capa | Pregunta que responde |
|---|---|
| Objeto | ¿Qué datos hay y cómo se relacionan? |
| Regla | ¿Qué debe cumplirse siempre, y por qué? |
| Acción | ¿Qué puede hacer el usuario, y en qué pantalla? |
| Proceso | ¿Para qué objetivo trabaja el usuario, y en qué orden? |

- Una regla se une sobre todo a la acción: su campo «Trigger en» nombra un objeto y una operación.
- Un proceso recibe la mayoría de sus reglas a través de sus acciones. Solo declara en `rules:` las que cruzan varios pasos (ejemplo: BR-PROD-HEADER-013, acumulados de lote y campaña, en tradichem).

## 3. Decisiones

| # | Decisión | Motivo | Estado |
|---|---|---|---|
| D1 | Las reglas de negocio siguen en prosa. No se pasan a YAML ni a DMN, y la prosa no se genera | Una tabla DMN no expresa invariantes de comportamiento (bloqueos, transacciones, deltas). Las tablas «Casos exhaustivos» son `Situación \| Resultado` en texto libre. La prosa da intención a la persona y al agente | Decidida |
| D2 | Las reglas derogadas salen del fichero de su agregado y quedan como lápida en el índice | 125 de 370 reglas derogadas en catalyst ocupan 1,5 MB de 3,6 MB (43 %). Las sucesoras repiten el título de la anterior | T-490 |
| D3 | Las reglas del framework se copian en cada app y se alinean con el upgrade | Medido: iag7 tiene las mismas reglas de framework que catalyst | Decidida, sin cambios |
| D4 | Los conflictos entre reglas no se detectan con DMN. Si hace falta, se cruzan las reglas activas que comparten «Efecto en» y la auditoría semántica revisa solo esas parejas | DMN detecta solapes dentro de una tabla, no entre reglas distintas | Aplazada, sin incidente |
| D5 | `processes.yaml` se queda como está, salvo D6 | Sirve como índice del manual y mapa del flujo. Ningún código en ejecución lo lee. Cita 55 de 245 reglas activas | Decidida |
| D6 | Un paso de proceso referencia el id de una acción, no una pantalla | El paso y la acción nombran la misma pantalla con dos identificadores (`screen: fiscal.tax` y `route: /fiscal/tax`). 32 de 41 pasos coinciden con una acción; 9 necesitan una acción `open` nueva | T-491 |
| D7 | `actions.yaml` se queda como está | Es el único artefacto de los tres que se usa en ejecución: el asistente ofrece las acciones filtradas por permiso (BR-TOOLS-ASSISTANT-USAGE-004) | Decidida |

## 4. Lo que falta para la capa ontológica

Ninguna pieza tiene hoy una demanda concreta. Se convierten en tareas cuando se decida que el asistente o un agente puede actuar sobre los objetos.

| Pieza | Hoy | Falta |
|---|---|---|
| Objetos con nombre de negocio | `*.module.yaml` tiene descripciones técnicas, solo en inglés | Etiquetas de negocio por objeto y por campo, en cada idioma |
| Acción ejecutable | La acción lleva a una pantalla y rellena opciones fijas; nunca guarda | Parámetros con tipo, precondición (regla o estado del motor), efecto (comando del backend) y permiso |
| Catálogo para el agente | El YAML no está disponible en ejecución | Catálogo generado desde el YAML (objetos, relaciones, acciones, reglas). El modelo propone y el backend valida y ejecuta con la sesión del usuario |

Dependencia: una acción ejecutable necesita el motor de reglas para saber si se puede ejecutar (por ejemplo, la máquina de estados admite la transición).

## 5. Cuándo revisar

- Un flujo de usuario se rompe sin que nadie lo detecte → el proceso pasa a ser la unidad del test de extremo a extremo.
- El asistente tiene que responder «¿cómo hago X?» → guía el proceso por sus acciones (requiere D6).
- Un cliente pide el mapa de sus flujos → el proceso pasa a ser documentación para negocio.
- Se decide que un agente actúa sobre los objetos → las tres piezas de §4.

## 6. Hallazgo sin tarea

El criterio «Procesos y reglas de negocio revisados» está marcado en 126 tareas; en 119 se dejó el texto de la plantilla sin rellenar (`sin cambios | actualizados <ids>`). No hay incidente detrás, así que no hay tarea.
