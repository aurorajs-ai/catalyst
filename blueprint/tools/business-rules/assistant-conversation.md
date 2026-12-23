---
bounded_contexts:
  - tools
aggregates:
  - tools/assistant-conversation
last_updated: 2026-12-23
keywords:
  - conversación del asistente
  - assistant conversation
  - turno
  - turn
  - retención
  - retention
  - borrado definitivo
  - hard delete
  - permiso de lectura
  - read permission
paths:
  - blueprint/tools/assistant-conversation.module.yaml
  - backend/src/@app/tools/assistant-conversation/**
  - backend/src/@api/tools/assistant-conversation/**
  - backend/src/@app/tools/tools.seed.ts
  - frontend/src/app/domains/admin/apps/tools/assistant-conversation/**
---

# Reglas de Conversación del asistente

> **Glosario**:
>
> - **Turno (`tools/assistant-conversation`)**: una fila por pregunta que el asistente envió al proveedor, con la pregunta, la respuesta y las señales de calidad. La pregunta y la respuesta pueden contener datos personales o de negocio.
> - **Retención**: número de días que se conserva un turno, guardado en key-value `tools.assistant.conversationRetentionDays`.
> - **Permiso de lectura de turnos**: `tools.assistantConversation.get`. Es distinto de `tools.assistant.access`, que abre la sección «Asistente» del menú, y de los permisos de las pantallas de configuración del asistente.

---

## BR-TOOLS-ASSISTANT-CONVERSATION-001 — Los turnos se borran de forma definitiva al superar la retención configurada, y leerlos exige un permiso propio

| Campo      | Valor                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                                |
| Severidad  | `blocking`                                                                                              |
| Origen     | openspec/changes/archive/2026-11-03-add-help-center-assistant/proposal.md                               |

### Enunciado

Un trabajo diario borra de forma definitiva los turnos más antiguos que los días de retención configurados en key-value; si no hay un valor válido configurado, no borra ninguno. Leer los turnos exige el permiso `tools.assistantConversation.get`, distinto del que permite preguntar (`tools.assistant.ask`) y de los que configuran el asistente (sus claves key-value y `tools.assistantUsagePolicy.*`).

### Casos exhaustivos

| # | Situación                                                                                      | Resultado                                                                                                  |
| - | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 1 | Hay valor de retención numérico y turnos creados antes del corte (ahora menos los días)        | Esos turnos se borran con `DELETE` real; los más recientes no se tocan                                     |
| 2 | El valor de retención es `null` o no existe                                                    | No se abre transacción y no se borra ningún turno                                                          |
| 3 | El valor no es un número finito, o es negativo                                                 | Igual que el caso 2: no se borra nada                                                                      |
| 4 | El administrador cambia el valor                                                               | Se aplica en la siguiente ejecución, sin despliegue (la clave se lee en cada ejecución)                    |
| 5 | Varias instancias ejecutan el trabajo a la vez                                                 | Solo una purga por ejecución (cerrojo consultivo propio de PostgreSQL); las demás no borran                |
| 6 | Una cuenta con `tools.assistantConversation.get` pide los turnos                               | Los recibe                                                                                                 |
| 7 | Una cuenta con `tools.assistant.ask` pero sin `tools.assistantConversation.get` pide turnos    | Se rechaza como prohibido                                                                                  |
| 8 | Se intenta crear, actualizar o borrar turnos por la API generada                               | No existe esa operación (excluidas en el módulo); las únicas escrituras son valorar la respuesta y notificar la acción abierta, con `tools.assistant.ask` y limitadas a la cuenta del turno |

### Implementa

- `backend/src/@app/tools/assistant-conversation/shared/services/tools-assistant-conversation-retention.service.ts:49-77` — `purge` (trabajo diario a las 04:00 UTC): lee la retención, valida el valor, toma el cerrojo y borra con `DELETE` real (casos 1-5).
- `backend/src/@app/tools/assistant-conversation/shared/services/tools-assistant-conversation-retention.service.ts:52-54` — un valor no numérico, no finito o negativo no borra nada (casos 2, 3).
- `backend/src/@api/tools/assistant-conversation/resolvers/tools-paginate-assistant-conversations.resolver.ts:12` — `@Auth('tools.assistantConversation.get')`, igual en el resto de lecturas de resolvers y controladores (casos 6, 7).
- `backend/src/@app/tools/tools.seed.ts:424-476` — declara `tools.assistant.*` y `tools.assistantConversation.*` como permisos distintos, sin roles concedidos (caso 7).
- `blueprint/tools/assistant-conversation.module.yaml:153-161` — `excludedOperations`: sin escrituras generadas (caso 8).

### Tests

- `backend/src/@app/tools/assistant-conversation/shared/services/tools-assistant-conversation-retention.service.spec.ts:'deletes the turns created before the cutoff of the configured days'`
- `backend/src/@app/tools/assistant-conversation/shared/services/tools-assistant-conversation-retention.service.spec.ts:'reads the key on every run so a changed value applies without a deploy'`
- `backend/src/@app/tools/assistant-conversation/shared/services/tools-assistant-conversation-retention.service.spec.ts:'deletes nothing and opens no transaction when the retention is %s'`
- `backend/src/@app/tools/assistant-conversation/shared/services/tools-assistant-conversation-retention.service.spec.ts:'takes the advisory lock of its own inside the transaction before deleting'`
- `backend/src/@app/tools/assistant-conversation/shared/services/tools-assistant-conversation-retention.service.spec.ts:'skips the purge when another instance holds the lock'`
- Casos 6-8: sin test unitario del permiso ni de las operaciones excluidas.

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-USAGE-014** — el handler de la pregunta crea el turno que esta regla acaba borrando.
