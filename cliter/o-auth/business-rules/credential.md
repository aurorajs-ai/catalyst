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

- `backend/src/@app/o-auth/flows/application/impersonate-token/o-auth-create-impersonate-token.handler.ts` — evalúa los tres vetos (cadena, auto, objetivo privilegiado) antes de delegar en el servicio
- `backend/src/@app/o-auth/flows/domain/impersonation-privilege-denylist.ts` — la deny-list, su FLOOR no anulable y el predicado `permissionGrantsPrivilege`
- `backend/src/@app/o-auth/flows/domain/errors/impersonation-target-privileged.error.ts` — el rechazo del veto V1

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

- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts` — emite un único access token y no persiste refresh token
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.ts` — aplica `JWT_IMPERSONATION_TTL_SECONDS` a los tokens con claim `act`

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

- `backend/src/@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts` — escribe la fila con `grantType: 'IMPERSONATION'`, ambas cuentas, ip y user-agent truncados
- `backend/src/@app/o-auth/credential/domain/o-auth-credential.field-schema.ts` — declara el enum con `IMPERSONATION` y la columna `impersonatorAccountId`

### Tests

<!-- [VERIFICAR] Cita los tests linkeables. -->

