---
bounded_contexts:
  - o-auth
aggregates:
  - o-auth/credential
last_updated: 2026-08-31
keywords:
  - impersonación
  - impersonation
  - act claim
  - actor claim
  - suplantación de cuenta
  - account impersonation
  - grantType IMPERSONATION
  - auditoría de credenciales
  - credential audit trail
  - impersonatorAccountId
paths:
  - backend/src/@app/o-auth/credential/**
  - backend/src/@app/o-auth/flows/application/impersonate-token/**
  - backend/src/@app/o-auth/flows/domain/impersonation-privilege-denylist.ts
  - backend/src/@api/o-auth/flows/controllers/o-auth-create-impersonate-token.controller.ts
  - backend/src/@api/o-auth/flows/resolvers/o-auth-create-impersonate-token.resolver.ts
---

# Reglas de OAuth Credential

> **Glosario**:
>
> - **OAuthCredential**: fila de auditoría (nunca un almacén de secretos) que registra cada emisión de tokens, incluida la impersonación.
> - **impersonación**: sesión de soporte/administración que actúa como otra cuenta a través de un flujo dedicado, nunca por `POST /api/oauth/token`.

---

---

## BR-OAUTH-CREDENTIAL-001 — Vetos anti-escalada de la impersonación (objetivo con

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `proposed`                                                             |
| Severidad | `blocking`                                                             |
<!-- [VERIFICAR] ajustar Severidad a `informational` si aplica -->

| Origen    | `openspec/changes/archive/2026-08-31-add-account-impersonation/proposal.md`                |

### Enunciado

<!-- [VERIFICAR] Redacta una o dos frases en español describiendo la regla. -->

### Casos exhaustivos

<!-- [VERIFICAR] Define las columnas y enumera los casos relevantes. -->

| #   | <columna 1> | Resultado |
| --- | ----------- | --------- |
| 1   | ...         | ...       |

### Implementa

<!-- [VERIFICAR] Cita paths reales del código que implementan esta regla. -->

- `backend/src/@app/<bc>/<agg>/.../<file>.ts:<line>` — <qué hace en el flujo>

### Tests

<!-- [VERIFICAR] Cita los tests linkeables. -->

---

## BR-OAUTH-CREDENTIAL-002 — El token de impersonación es solo access token, de TTL

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `proposed`                                                             |
| Severidad | `blocking`                                                             |
<!-- [VERIFICAR] ajustar Severidad a `informational` si aplica -->

| Origen    | `openspec/changes/archive/2026-08-31-add-account-impersonation/proposal.md`                |

### Enunciado

<!-- [VERIFICAR] Redacta una o dos frases en español describiendo la regla. -->

### Casos exhaustivos

<!-- [VERIFICAR] Define las columnas y enumera los casos relevantes. -->

| #   | <columna 1> | Resultado |
| --- | ----------- | --------- |
| 1   | ...         | ...       |

### Implementa

<!-- [VERIFICAR] Cita paths reales del código que implementan esta regla. -->

- `backend/src/@app/<bc>/<agg>/.../<file>.ts:<line>` — <qué hace en el flujo>

### Tests

<!-- [VERIFICAR] Cita los tests linkeables. -->

---

## BR-OAUTH-CREDENTIAL-003 — Toda impersonación deja fila de auditoría con

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `proposed`                                                             |
| Severidad | `blocking`                                                             |
<!-- [VERIFICAR] ajustar Severidad a `informational` si aplica -->

| Origen    | `openspec/changes/archive/2026-08-31-add-account-impersonation/proposal.md`                |

### Enunciado

<!-- [VERIFICAR] Redacta una o dos frases en español describiendo la regla. -->

### Casos exhaustivos

<!-- [VERIFICAR] Define las columnas y enumera los casos relevantes. -->

| #   | <columna 1> | Resultado |
| --- | ----------- | --------- |
| 1   | ...         | ...       |

### Implementa

<!-- [VERIFICAR] Cita paths reales del código que implementan esta regla. -->

- `backend/src/@app/<bc>/<agg>/.../<file>.ts:<line>` — <qué hace en el flujo>

### Tests

<!-- [VERIFICAR] Cita los tests linkeables. -->

