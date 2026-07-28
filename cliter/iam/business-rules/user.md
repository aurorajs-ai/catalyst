---
bounded_contexts:
  - iam
aggregates:
  - iam/user
last_updated: 2026-07-26
keywords:
  - campos sensibles
  - sensitive fields
  - enmascarado
  - masked read
  - tipo secret
  - secret type
  - twoFactorAuthenticationSecret
  - rememberToken
  - secreto TOTP
  - TOTP secret
  - lectura cruda por repositorio
  - raw repository read
  - IamUser
paths:
  - cliter/iam/user.aurora.yaml
  - backend/src/@app/iam/user/domain/iam-user.field-schema.ts
  - backend/src/@app/iam/user/application/find/**
  - backend/src/@app/iam/user/application/get/**
  - backend/src/@app/iam/user/application/paginate/**
  - backend/src/@app/iam/user/application/update/iam-update-user-by-id.handler.ts
---

# Reglas de IamUser

> **Glosario**:
>
> - **`type: 'secret'`**: tipo de campo Aurora (core-back v3+) que enmascara a `undefined` en lectura (vía `@Format`) SIN transformar en escritura — el valor persiste byte-idéntico (verbatim). Es el análogo solo-lectura de `type: 'password'` (que además bcrypt-hashea en escritura).
> - **`@Format`**: decorador Aurora en los handlers de lectura (find, find-by-id, get, paginate) que enmascara los campos de tipo `secret`/`password` a `undefined` antes de serializar; recursa por las entradas `relation` del field schema, de modo que las cargas anidadas (p. ej. `account.user{}`) también se enmascaran.
> - **Lectura cruda por repositorio**: patrón para flujos internos que necesitan el valor real (p. ej. verificación TOTP futura): leer vía servicio/repositorio sin `@Format`, igual que `IamFindUserByUsernamePasswordService` lee el hash de `password` para el `bcrypt.compare` del login.
> - **`isMaskedReadProperty`** (CLI): predicado del codegen que excluye los campos `secret` y `password` de los fragments GraphQL y las columnas de listado emitidos; los formularios solo excluyen `secret` (los inputs de `password` se conservan — el write-side no cambia).

---

## BR-IAM-USER-001 — Los campos sensibles del usuario se enmascaran en toda lectura y solo se leen crudos server-side vía repositorio

| Campo     | Valor                                                                                    |
| --------- | ---------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                 |
| Severidad | `blocking`                                                                               |
| Origen    | `aurora-catalyst-cli/openspec/changes/archive/2026-07-26-add-secret-property-type/proposal.md` (cross-repo) |

### Enunciado

Los campos sensibles de `IamUser` (`twoFactorAuthenticationSecret`, `rememberToken`) se declaran
`type: secret` y se enmascaran a `undefined` en **toda** lectura de API mediante `@Format` —
incluidos `Pagination.rows` y las cargas anidadas por relación (`account.user{}`, por recursión del
field schema). Se persisten **verbatim** (sin hash: el secreto TOTP exige el valor crudo para el
cálculo HMAC de RFC 6238 — diferencia deliberada con BR-OAUTH-APPLICATION-001, que hashea porque
`bcrypt.compare` le basta). Cualquier flujo interno que necesite el valor real lo lee crudo
server-side vía repositorio, nunca a través de un handler formateado. Ninguna superficie de lectura
generada por el CLI selecciona estos campos: los fragments GraphQL y las columnas omiten los types
`secret` y `password`; los formularios omiten solo `secret` (los inputs de `password` se conservan —
la escritura por API sigue abierta).

### Casos exhaustivos

| # | Operación / camino                                              | Resultado                                                              |
| - | --------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 1 | Lectura API (`find`/`findById`/`get`)                           | `twoFactorAuthenticationSecret` y `rememberToken` → `undefined`        |
| 2 | `paginate` (`Pagination.rows`)                                  | Enmascarados también (`@Format` mapea sobre `rows`)                    |
| 3 | Carga anidada `account.user{}` (cualquier read de `iam/account`) | Enmascarados por recursión de la entrada `relation` del field schema  |
| 4 | Escritura (`updateById`/`update`) con valor nuevo               | Persiste byte-idéntico (sin trim, sin hash); validación varchar normal |
| 5 | Lectura interna vía repositorio (flujo TOTP/remember futuro)    | Valor crudo disponible (patrón del compare de `password` en el login)  |
| 6 | Fragment / columna frontend generados                           | Campo ausente de la selección y del listado                            |
| 7 | Formulario generado                                             | Sin control para `secret`; `password` sí emite su input de escritura   |

### Diagrama de cascada

```
Escritura (update):
  payload.twoFactorAuthenticationSecret (raw)
    │
    ▼ @ApplySchema(IamUserFieldSchema)
    │  → secret type handler: validate (varchar-espejo), SIN sanitize
    ▼
  iam_user.two_factor_authentication_secret = valor VERBATIM  (BD)

Lectura (find/find-by-id/get/paginate, y account.user{} por recursión):
  iam_user.two_factor_authentication_secret = valor
    │
    ▼ @Format(IamUserFieldSchema)
    │  → secret type handler: format() → undefined
    ▼
  response.twoFactorAuthenticationSecret = undefined  (fuera del JSON)

Flujo interno (verificación TOTP / remember-me, cuando se implemente):
  servicio → repositorio (SIN @Format) → valor crudo → cálculo HMAC / compare
```

### Implementa

- `packages/core-back/src/modules/type-handlers/handlers/secret.type-handler.ts` — handler `secret`:
  `validate` espejo de varchar (sin floor de longitud), sin `sanitize`, `format()` → `undefined`
  incondicional; registrado en `shared/type-handler.mapper.ts` (18.º handler).
- `backend/src/@app/iam/user/domain/iam-user.field-schema.ts:74-84` — los dos campos con
  `type: 'secret'` (generado desde `cliter/iam/user.aurora.yaml`).
- `@Format(IamUserFieldSchema)` en los cuatro read handlers de `iam/user`
  (`find/iam-find-user.handler.ts`, `find/iam-find-user-by-id.handler.ts`,
  `get/iam-get-users.handler.ts`, `paginate/iam-paginate-users.handler.ts`).
- CLI `aurora-catalyst-cli/src/generator/domain/property-predicates.ts` — `isMaskedReadProperty`
  aplicado en los gates de `__module_name__.graphql.ts.eta` (fragment propio + subselecciones de
  relación) y `__module_name__.columns.ts.eta`.

### Tests

- `backend/test/acceptance/iam/user-sensitive-fields-masking.e2e-spec.ts` — e2e contra el pipeline
  real: persistencia verbatim (espacios incluidos, con `password` bcrypt como contraste),
  enmascarado en `find`/`paginate` REST, enmascarado recursivo en `account.user{}`, y guardas
  401/403.
- `backend/src/@app/iam/user/domain/iam-user.field-schema.spec.ts` — guard de regresión: asierta
  `type: 'secret'` en ambos campos y `type: 'password'` en `password`.
- `packages/core-back/src/modules/type-handlers/handlers/secret.type-handler.spec.ts` — contrato del
  handler (11 casos), más los escenarios contrastivos en `functions/sanitize-record.function.spec.ts`
  (secret verbatim con whitespace preservado mientras `password` se hashea) y
  `functions/format-record.functions.spec.ts` (enmascarado plano y por recursión de relación).
- `aurora-catalyst-cli/test/codegen/frontend/secret-property-omission.test.ts` — omisión en
  fragment/columnas (secret y password) y asimetría de forms.
