---
bounded_contexts:
  - tools
aggregates:
  - tools/assistant-usage-policy
last_updated: 2026-12-23
keywords:
  - política de uso del asistente
  - assistant usage policy
  - límite mensual de tokens
  - monthly token limit
  - límite efectivo
  - effective limit
  - límite del agente
  - agent limit
  - rol sin política
  - role without policy
paths:
  - blueprint/tools/assistant-usage-policy.module.yaml
  - backend/src/@app/tools/assistant-usage-policy/**
  - backend/src/@api/tools/assistant-usage-policy/**
  - backend/src/@app/tools/assistant-usage/application/quota/**
  - frontend/src/app/domains/admin/apps/tools/assistant-usage-policy/**
---

# Reglas de Política de uso del asistente

> **Glosario**:
>
> - **Política de uso (`tools/assistant-usage-policy`)**: fila única por rol que fija `monthlyTokenLimit`, los tokens mensuales que puede gastar en el asistente una cuenta con ese rol.
> - **Límite efectivo de una cuenta**: el límite que el asistente aplica a una cuenta concreta, derivado de las políticas de sus roles. No se guarda en ninguna parte: se calcula en cada pregunta.
> - **Límite del agente**: el límite mensual de tokens del agente `tools/assistant`; suma las llamadas de todas las cuentas y lo comprueba la ejecución del agente, después del límite de la cuenta.

---

## BR-TOOLS-ASSISTANT-USAGE-POLICY-002 — El límite mensual de una cuenta es el mayor entre las políticas de sus roles; sin política solo rige el límite del agente

| Campo      | Valor                                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                                            |
| Severidad  | `blocking`                                                                                                          |
| Origen     | openspec/changes/archive/2026-12-23-add-agent-manager/proposal.md; sustituye a la primera regla de esta política    |
| Efecto en  | tools/assistant-usage (veredicto `ACCOUNT_LIMIT` de la comprobación de cuota)                                       |

### Enunciado

El límite mensual de tokens de una cuenta es el mayor `monthlyTokenLimit` entre las políticas de los roles que tiene. Un rol sin política no aporta límite; si ningún rol de la cuenta tiene política, la cuenta no tiene límite propio y solo rige el límite mensual del agente del asistente.

### Casos exhaustivos

| # | Roles de la cuenta | Resultado |
| - | ------------------ | --------- |
| 1 | Un rol con política | El límite efectivo es el de esa política |
| 2 | Varios roles, todos con política | El límite efectivo es el mayor de ellos; un rol con límite bajo no restringe a quien tiene otro más alto |
| 3 | Un rol con política y otro sin política | El rol sin política no aporta límite: el efectivo es el de la política existente |
| 4 | Ningún rol con política | Sin límite propio: la comprobación de cuota no consulta el consumo de la cuenta y solo rige el límite del agente |
| 5 | La cuenta no tiene roles | Sin límite propio; no se leen políticas |
| 6 | El mayor límite efectivo es 0 | La cuenta queda bloqueada desde el primer token (`ACCOUNT_LIMIT`) |
| 7 | Una política es 0 y otro rol de la cuenta tiene un límite mayor | Gana el mayor: el 0 no bloquea a la cuenta |
| 8 | Se borra un rol que tenía política | Su política se borra con él (clave foránea con `onDelete: cascade`) y deja de aportar límite |
| 9 | Se intenta crear una segunda política para el mismo rol | Se rechaza: `roleId` es único |

### Implementa

- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.ts` — `effectiveLimit()`: lee las políticas de los roles de la cuenta y devuelve el máximo, o `null` sin roles o sin políticas (casos 1-7); `check()`: un `null` no comprueba el consumo de la cuenta (caso 4).
- `blueprint/tools/assistant-usage-policy.module.yaml` — `roleId` único con clave foránea real a `IamRole` (casos 8, 9).

### Tests

- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.spec.ts:'does no per-account check when no role has a policy'`
- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.spec.ts:'does not read policies for an account without roles'`
- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.spec.ts:'reads the policies of the principal roles'`
- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.spec.ts:'uses the MAXIMUM limit among the policies of the roles'`
- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.spec.ts:'a limit of 0 blocks the account from the first token'`
- `backend/src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.spec.ts:'a role with limit 0 does not block an account whose other role has a higher limit'`
- `backend/test/acceptance/tools/assistant-usage-policy.e2e-spec.ts:'removes the policy of the deleted role'`
- `backend/test/acceptance/tools/assistant-usage-policy.e2e-spec.ts:'refuses a second policy for the same role and leaves the existing one unchanged'`

### Reglas relacionadas

- **BR-TOOLS-ASSISTANT-USAGE-014** — consume el límite efectivo para rechazar la pregunta antes de llamar al proveedor.
- **BR-TOOLS-AGENT-008** — el límite mensual del agente.
