---
bounded_contexts:
  - o-auth
  - hub
aggregates:
  - o-auth/application
  - hub/app
last_updated: 2026-06-11
keywords:
  - secret hasheado
  - bcrypt hash
  - enmascarado
  - masked secret
  - bcrypt.compare
  - tipo password
  - password type
  - idempotencia del seeder
  - seeder idempotency
  - migración de secretos
  - secret migration
  - masked overwrite guard
  - guarda contra sobreescritura enmascarada
  - OAuthApplication
  - autenticación de cliente
  - client authentication
  - invalid_client
  - dummy compare
  - timing equalization
paths:
  - cliter/o-auth/application.aurora.yaml
  - backend/src/@app/o-auth/application/domain/o-auth-application.field-schema.ts
  - backend/src/@app/o-auth/application/application/create/o-auth-create-application.handler.ts
  - backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.ts
  - backend/src/@app/o-auth/application/application/find/**
  - backend/src/@app/o-auth/application/application/get/**
  - backend/src/@app/o-auth/application/application/paginate/**
  - backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.ts
  - backend/src/@api/o-auth/o-auth-bootstrap.seeder.ts
  - backend/test/oauth-bootstrap-seeder-idempotency.e2e-spec.ts
---

# Reglas de OAuthApplication

> **Glosario**:
>
> - **`OAuthApplication`**: entidad del bounded context `o-auth` que representa una aplicación cliente registrada (portadora del `client_id` público y el `secret` bcrypt-hasheado).
> - **`type: 'password'`**: tipo de campo Aurora que activa hashing en escritura (vía `@ApplySchema`) y enmascarado en lectura (vía `@Format`). Se comporta igual que `IamUser.password`.
> - **`@ApplySchema`**: decorador Aurora en los handlers de escritura (`OAuthCreateApplicationHandler`, `OAuthUpdateApplicationByIdHandler`) que aplica el pipeline del field schema al payload antes de persistir. Para campos de tipo `password`, llama al handler bcrypt (coste 10).
> - **`@Format`**: decorador Aurora en los handlers de lectura (find, find-by-id, get, paginate) que enmascara los campos de tipo `password` a `undefined` antes de serializar la respuesta.
> - **`Obj.diff`**: utilidad Aurora que compara payload vs. registro persistido y devuelve solo las claves que cambian. Un campo cuyo valor en el payload es `undefined` (resultado del enmascarado) no aparece en el diff y, por tanto, no se escribe.
> - **dummy compare**: comparación bcrypt contra un hash fijo sin preimage conocido, ejecutada en el camino "aplicación no encontrada" para igualar el tiempo de respuesta con el camino "secreto incorrecto" y evitar ataques de temporización que revelarían si un `code` existe.
> - **BOOTSTRAP_OAUTH_APP_SECRET**: constante/env del seeder — el **plaintext** que el frontend envía como `client_secret`. El handler lo hashea al crearlo; el seeder usa `bcrypt.compare` para detectar deriva en arranques sucesivos.

---

## BR-OAUTH-APPLICATION-001 — El secret de OAuthApplication se persiste bcrypt-hasheado, se enmascara en lectura y solo se compara, nunca se devuelve legible

| Campo     | Valor                                                                                               |
| --------- | --------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                            |
| Severidad | `blocking`                                                                                          |
| Origen    | openspec/changes/archive/2026-06-11-add-oauth-application-secret-hashing/proposal.md               |

### Enunciado

El campo `secret` de `OAuthApplication` se persiste **siempre** como un hash bcrypt (coste 10, mediante el type handler `password` de `@ApplySchema` en los handlers de escritura), se **enmascara** a `undefined` en toda ruta de lectura (mediante `@Format`), y solo se **compara** — nunca se devuelve legible. La única entrega del plaintext es el credential bundle one-time del registro (BR-HUB-APP-003). Toda autenticación de cliente usa `bcrypt.compare(presentedPlaintext, storedHash)`; el camino "aplicación no encontrada" ejecuta un dummy compare para igualar el timing. El seeder es idempotente: usa `bcrypt.compare` para detectar deriva antes de escribir, de modo que un segundo arranque con el hash ya correcto no reescribe. Secretos previos almacenados en plaintext (antes del cambio) dejan de autenticar: `bcrypt.compare` contra un valor no-hash devuelve false; la única ruta de migración es el re-registro o el reconcile-on-boot del seeder para la app central.

### Diagrama de cascada

```
Escritura (create/update):
  payload.secret (plaintext)
    │
    ▼ @ApplySchema({ schema: OAuthApplicationFieldSchema, operation: 'create' | 'update' })
    │  → password type handler: bcrypt.hash(plaintext, 10)
    ▼
  o_auth_application.secret = '$2b$10$...'  (hash en DB)

Lectura (find/find-by-id/get/paginate):
  o_auth_application.secret = '$2b$10$...'
    │
    ▼ @Format(OAuthApplicationFieldSchema)
    │  → password type handler: secret → undefined
    ▼
  response.secret = undefined  (enmascarado, fuera del JSON)

Autenticación de cliente (todo grant):
  args.clientSecret (plaintext presentado)  +  application.secret (hash en DB)
    │
    ▼ bcrypt.compare(clientSecret, storedHash)
    ├── true  → autenticado → continúa el grant
    └── false → throw InvalidClientError

Camino not-found (timing equivalence):
  código no existe
    │
    ▼ bcrypt.compare(clientSecret, DUMMY_BCRYPT_HASH)  (work done ≈ camino real)
    ▼ throw InvalidClientError  (indistinguible de wrong-secret)

Seeder (reconcile-on-boot):
  existing.secret (hash en DB)  +  BOOTSTRAP_OAUTH_APP_SECRET (plaintext)
    │
    ▼ bcrypt.compare(plaintext, storedHash)
    ├── true  → sin escritura (idempotente)
    └── false → updateApplicationByIdHandler.main({ secret: plaintext })
                  │
                  ▼ @ApplySchema hashea plaintext → actualiza hash en DB
```

### Casos exhaustivos

| # | Operación | Payload / Condición | Resultado |
| - | --------- | ------------------- | --------- |
| 1 | create via `OAuthCreateApplicationHandler` | `secret: 'plaintext'` | persiste `$2b$10$...` (hash bcrypt); plaintext nunca en DB |
| 2 | update via `OAuthUpdateApplicationByIdHandler` con secret nuevo | `secret: 'new-plaintext'` | persiste nuevo hash bcrypt; el hash anterior deja de funcionar |
| 3 | update sin secret (form omite el campo) | `secret: undefined` (enmascarado) | `Obj.diff` excluye el campo; hash persistido intacto |
| 4 | lectura (find/find-by-id/get/paginate) | cualquier `OAuthApplication` | `secret === undefined` en respuesta; no aparece en JSON |
| 5 | bcrypt.compare — plaintext correcto | plaintext === preimage del hash almacenado | `compare` true → autenticado |
| 6 | bcrypt.compare — plaintext incorrecto | plaintext ≠ preimage del hash almacenado | `compare` false → `InvalidClientError` |
| 7 | camino not-found (código inexistente) | ningún `OAuthApplication` con ese `code` | dummy compare ejecutado → `InvalidClientError` (timing ≈ caso 6) |
| 8 | secreto legacy en plaintext (pre-cambio) | `bcrypt.compare(plaintext, legacyPlaintext)` siempre false | autenticación falla (fail-closed); requiere re-registro o reconcile |
| 9 | seeder primer arranque (sin app existente) | `BOOTSTRAP_OAUTH_APP_SECRET = 'aurora-dev-secret'` | crea app con plaintext; handler hashea → `$2b$10$...` en DB |
| 10 | seeder segundo arranque (hash ya correcto) | `bcrypt.compare(plaintext, storedHash)` true | sin escritura; hash en DB sin cambios |
| 11 | seeder reconcile (hash legacy o derive) | `bcrypt.compare(plaintext, storedHash)` false | exactamente una escritura via `OAuthUpdateApplicationByIdHandler`; el siguiente arranque es no-op |

### Implementa

- `cliter/o-auth/application.aurora.yaml` — campo `secret` declarado `type: password`; activa el type handler en toda la cadena
- `backend/src/@app/o-auth/application/domain/o-auth-application.field-schema.ts:34` — `{ name: 'secret', type: 'password', nullable: false, maxLength: 255 }` — field schema que hace efectivos `@ApplySchema` y `@Format`
- `backend/src/@app/o-auth/application/application/create/o-auth-create-application.handler.ts:24` — `@ApplySchema({ schema: OAuthApplicationFieldSchema, operation: 'create' })` hashea el plaintext en create
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.ts:25` — `@ApplySchema({ schema: OAuthApplicationFieldSchema, operation: 'update' })` hashea el plaintext en update
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.ts:41` — `Obj.diffAtomic(payload, application)` excluye `secret: undefined` del delta → guarda contra masked-overwrite
- `backend/src/@app/o-auth/application/application/find/o-auth-find-application.handler.ts:16` — `@Format(OAuthApplicationFieldSchema)` enmascara secret en find
- `backend/src/@app/o-auth/application/application/get/o-auth-get-applications.handler.ts:16` — `@Format(OAuthApplicationFieldSchema)` enmascara secret en get
- `backend/src/@app/o-auth/application/application/paginate/o-auth-paginate-applications.handler.ts:16` — `@Format(OAuthApplicationFieldSchema)` enmascara secret en paginate
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.ts:41` — `oAuthAuthenticateApplication()`: `bcrypt.compare(clientSecret, application.secret)` en camino real; `bcrypt.compare(clientSecret, DUMMY_BCRYPT_HASH)` en camino not-found para igualar timing
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.ts:107` — `bcrypt.compare(BOOTSTRAP_OAUTH_APP_SECRET, existing.secret)` para detectar deriva; escritura vía `OAuthUpdateApplicationByIdHandler` (lleva `@ApplySchema`)
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.ts:121` — create vía `OAuthCreateApplicationHandler` con plaintext; handler hashea

### Tests

- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.spec.ts:'(a) returns the application when presented plaintext matches the stored bcrypt hash'`
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.spec.ts:'(b) throws InvalidClientError when bcrypt.compare returns false (wrong plaintext)'`
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.spec.ts:'(c) throws InvalidClientError for unknown code — indistinguishable from wrong secret'`
- `backend/src/@app/o-auth/shared/functions/o-auth-authenticate-application.function.spec.ts:'(d) the not-found path (null return) performs a bcrypt comparison (timing-equivalent to a real compare)'`
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'(a) creates application via handler with the PLAINTEXT secret on a fresh boot'`
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'(b) second boot: bcrypt.compare(plaintext, stored) true → NO update written (no double-hash)'`
- `backend/src/@api/o-auth/o-auth-bootstrap.seeder.spec.ts:'(c) drifted/legacy secret: bcrypt.compare false → exactly ONE update through the UPDATE HANDLER'`
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.spec.ts:'(D6-a) updating name without touching secret — service must NOT receive secret in the delta'`
- `backend/src/@app/o-auth/application/application/update/o-auth-update-application-by-id.handler.spec.ts:'(D6-b) updating with a new explicit secret — service receives the new value (bcrypt hashed by @Sanitize)'`
- `backend/test/oauth-bootstrap-seeder-idempotency.e2e-spec.ts:'step 1 — stored secret begins with $2b$ (bcrypt prefix)'` (crown-jewel e2e)
- `backend/test/oauth-bootstrap-seeder-idempotency.e2e-spec.ts:'step 2 — password grant with configured plaintext returns access_token + refresh_token'`
- `backend/test/oauth-bootstrap-seeder-idempotency.e2e-spec.ts:'step 3 — second boot issues NO DB write (idempotency: stored hash unchanged)'`
- `backend/test/oauth-bootstrap-seeder-idempotency.e2e-spec.ts:'step 4 — password grant still succeeds after second boot (hash not rotated)'`

### Reglas relacionadas

- **BR-HUB-APP-003** — la entrega one-time del plaintext en el credential bundle (provisión de satélites) es el único momento en que el plaintext sale del sistema; esta regla complementa que, desde ese momento, solo existe el hash en DB.
- **BR-HUB-APP-001** — la transacción de provisión llama a `OAuthCreateApplicationHandler`, que lleva `@ApplySchema`; esta regla cubre lo que sucede con el `secret` en esa misma llamada.
- **BR-HUB-APP-007** — el reorden de apps del launchpad no toca el modelo de OAuthApplication; sin impacto en esta regla.
- **BR-OAUTH-AUTHCODE-003** — la verificación de cliente en el authorization-code grant pasa por `oAuthAuthenticateApplication` (misma función cubierta aquí).
