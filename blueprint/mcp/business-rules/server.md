---
bounded_contexts:
  - mcp
aggregates:
  - mcp/server
last_updated: 2026-12-15
keywords:
  - MCP
  - Model Context Protocol
  - mcp.access
  - permiso MCP
  - MCP permission
  - '403'
  - forbidden
  - conector
  - custom connector
paths:
  - blueprint/packages/mcp.yaml
  - backend/src/@app/mcp/**
  - backend/src/@api/mcp/**
---

# Reglas del servidor MCP

> **Glosario**:
>
> - **MCP (Model Context Protocol)**: protocolo con el que un cliente de IA (por ejemplo, un
>   conector de Claude) descubre y llama a herramientas de un servidor. En Aurora, el endpoint
>   `/mcp` expone tres herramientas de solo lectura.

---

## BR-MCP-SERVER-001 — El acceso al endpoint MCP exige el permiso `mcp.access`; con un token válido para el MCP pero sin el permiso, la respuesta es 403 (nunca 401) y no se ejecuta ninguna herramienta

| Campo     | Valor                                                                      |
| --------- | -------------------------------------------------------------------------- |
| Estado    | `active`                                                                   |
| Severidad | `blocking`                                                                 |
| Origen    | `openspec/changes/archive/2026-12-14-add-read-only-mcp-server/proposal.md` |

### Enunciado

Una petición a `/mcp` con un token válido emitido para el recurso MCP solo se atiende si la cuenta
tiene el permiso `mcp.access`. Sin él, la respuesta es 403 `forbidden` y no se ejecuta ninguna
herramienta; nunca 401, porque el token es válido y un 401 hace que el cliente MCP reinicie el flujo
OAuth en bucle.

### Casos exhaustivos

| # | Situación                                                                 | Resultado                                                    |
| - | ------------------------------------------------------------------------- | ------------------------------------------------------------ |
| 1 | Token válido con `aud` = URL del MCP y la cuenta tiene `mcp.access`       | Se atiende la petición                                       |
| 2 | Token válido con `aud` = URL del MCP; la cuenta tiene otros permisos      | 403 `forbidden`; no se ejecuta ninguna herramienta           |
| 3 | Token válido con `aud` = URL del MCP; lista de permisos vacía             | 403 `forbidden`                                              |
| 4 | Token válido con `aud` = URL del MCP; sin snapshot de permisos            | 403 `forbidden`                                              |
| 5 | Token con otra `aud`, con o sin `mcp.access`                              | 401 `invalid_token`: la audiencia se juzga antes que el permiso (BR-OAUTH-ACCESSTOKEN-008) |
| 6 | Token ausente, revocado o caducado                                        | 401 de la autenticación; el permiso no llega a evaluarse     |
| 7 | La instalación no declara el MCP                                          | 404 antes de autenticar                                      |

### Implementa

- `backend/src/@app/mcp/domain/mcp-access-permission.ts:6` — `MCP_ACCESS_PERMISSION = 'mcp.access'`.
- `backend/src/@api/mcp/mcp.module.ts:50` — declara el permiso a IAM, que lo recoge en el arranque.
- `backend/src/@api/mcp/infrastructure/mcp.guard.ts:35` — `McpGuard.canActivate`: 404 sin
  configuración, autenticación, audiencia (401) y, por último, el permiso (403, línea 52).

### Tests

- `backend/src/@api/mcp/infrastructure/mcp.guard.spec.ts` — `refuses with 403 an account that %s,
  even with a valid MCP token` (casos 2, 3 y 4) y `judges the audience before the permission: a
  wrong audience stays a 401` (caso 5).
- `backend/src/@api/mcp/controllers/mcp.controller.spec.ts` — `does not run the controller when the
  guard refuses`.
- `backend/test/acceptance/mcp/mcp-server.e2e-spec.ts` — `answers 403, not 401, to a valid MCP token
  of an account without mcp.access, and runs no tool`.

### Reglas relacionadas

- BR-OAUTH-ACCESSTOKEN-008 — la audiencia del token se comprueba antes que este permiso.
- BR-OAUTH-ACCESSTOKEN-003 — validación del token contra su fila en cada petición.
