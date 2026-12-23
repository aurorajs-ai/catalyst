---
scope: project
bounded_contexts: []
last_updated: 2026-12-22
keywords:
  - acl
  - anti-corruption layer
  - double cast
  - as unknown as
  - tipo canónico
  - canonical type
  - api graphql
  - narrowing local
  - localized assertion
  - zod class-validator
  - validación runtime
  - ajv
  - json schema
paths:
  - backend/src/@app/**
  - backend/src/@bridges/**
detect:
  pattern: 'as unknown as'
  message: 'HR-ACL-002 (blocking): double cast prohibido. Importa el tipo canónico del aggregate desde `@api/graphql` o construye un ACL real con zod, class-validator o ajv contra un JSON Schema (validación runtime); nunca un `as ... as` que silencia a TypeScript sin validar nada. Para estrechar un `JSON: any` usa una assertion LOCALIZADA en el punto de uso, no una interface `Raw*` alcanzada por double cast.'
---

# Tipos y ACLs (sin fake casts)

> **Glosario**:
>
> - **ACL (Anti-Corruption Layer)**: capa que traduce y VALIDA en runtime el contrato de otro
>   sistema/BC. Un cast NO es un ACL.
> - **Double cast**: `as unknown as LocalInterface`. Silencia a TypeScript sin validar nada.
> - **Tipo canónico**: en Aurora, `@api/graphql` ES el tipo del aggregate (no un DTO transport-only).
> - **Narrowing local**: type assertion puntual en el punto de uso para estrechar un `JSON: any`.

---

## HR-ACL-001 — Sin ACLs fake via as unknown as double cast

| Campo     | Valor                                                          |
| --------- | -------------------------------------------------------------- |
| Estado    | `derogated`                                                    |
| Severidad | `blocking`                                                     |
| Origen    | auto-memory `feedback_no_fake_acl_double_cast.md` (originSessionId 93db189a). Sustituida por HR-ACL-002 |

### Enunciado

NUNCA usar `as unknown as LocalInterface` para "shape-narrow" un aggregate type. El double cast
PARECE un Anti-Corruption Layer pero NO lo es: no hay validación runtime, solo un cast que silencia a
TypeScript y permite que la interface local DERIVE del aggregate canónico (un campo `string | null`
acaba tipado como `string`, etc.). En Aurora, `@api/graphql` ES el tipo canónico del aggregate (el
propio application service lo devuelve), no un DTO transport-only: se importa directamente de ahí.
Para estrechar un campo `JSON: any` a `Record<string, string[]>` se usa una type assertion
LOCALIZADA en el punto de uso. Si genuinamente necesitas un ACL (contrato de otro BC, sistema
externo, invariantes runtime a imponer), se construye con `zod` / `class-validator` (validación
runtime de verdad), nunca con un cast.

Ejemplo: en `IamAccountLoaderAdapter` (2026-05-25) se había introducido `interface RawIamAccount`
duplicando la shape de `IamAccount` y se alcanzaba vía
`(await findAccount.main(...)) as unknown as RawIamAccount`. Era incorrecto: la interface local
divergía (`clientId: string | null` vs `string`) y no validaba nada. Lo correcto es usar `IamAccount`
de `@api/graphql` directamente.

> **No confundir con la frontera de parseo honesta**: una assertion única como `as TFrontmatter` en
> `scripts/_catalog-runtime/parse.ts` al parsear YAML externo realmente desconocido NO viola esta
> regla — es narrowing legítimo de input genuinamente unknown en la frontera de parseo, distinto de
> fingir un ACL sobre un aggregate ya tipado.

### Casos exhaustivos

| #   | Situación                                                                          | ¿Permitido? | Acción correcta                                                                                          |
| --- | ---------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------- |
| 1   | Consumir un aggregate de Aurora en un adapter o consumer                            | SÍ          | Importar el tipo desde `@api/graphql` (`IamAccount`, `OAuthClient`, …). Es el tipo canónico.             |
| 2   | Estrechar un campo `JSON: any` a una shape concreta                                 | SÍ          | Assertion local en el punto de uso: `(account.dPermissions ?? {}) as Record<string, string[]>`.          |
| 3   | Declarar `interface RawXxx` local + alcanzarla con `as unknown as`                  | **NO**      | Usar el tipo canónico de `@api/graphql`. El double cast es un red flag; si lo escribes, busca otra vía.  |
| 4   | Necesitas un ACL real (otro BC, sistema externo, invariantes runtime)               | SÍ          | Construirlo con `zod` / `class-validator` (validación runtime), no con un cast.                          |

### Anchor patterns

Un futuro guard debe vigilar:

- La secuencia `as unknown as` en cualquier archivo bajo `backend/src/@app/**` o
  `backend/src/@bridges/**`: red flag casi siempre indicativo de un fake ACL.
- Interfaces locales con prefijo `Raw` (`RawIamAccount`, `RawOAuthClient`, …) que dupliquen la shape
  de un aggregate ya disponible en `@api/graphql`.
- Excepción a NO marcar: una assertion única en una frontera de parseo de input externo realmente
  unknown (p. ej. `as TFrontmatter` sobre YAML crudo). No es violación.

### Reglas relacionadas

- **HR-MODES-001** (derogated) — mismo principio de fondo, cubierto por las golden rules 2 y 3
  de `CLAUDE.md` (arreglar donde nace; YAGNI): consumir el tipo canónico y estrechar en el punto de
  uso; la interface local es generalización defensiva prematura.
- **HR-ACL-002** — regla que la sustituye.
- **HR-PORTS-001** — los adapters cross-layer también consumen el tipo canónico del aggregate, no una
  shape local.

### Derogación

2026-12-22: sustituida por HR-ACL-002, que mantiene la misma prohibición y admite además `ajv` como
validador runtime real (change `add-agent-manager`).

---

## HR-ACL-002 — Sin ACLs fake via as unknown as double cast

| Campo     | Valor                                                          |
| --------- | -------------------------------------------------------------- |
| Estado    | `active`                                                       |
| Severidad | `blocking`                                                     |
| Origen    | auto-memory `feedback_no_fake_acl_double_cast.md` (originSessionId 93db189a); change `add-agent-manager`, design D7. Sustituye a HR-ACL-001 |

### Enunciado

NUNCA usar `as unknown as LocalInterface` para "shape-narrow" un aggregate type. El double cast
PARECE un Anti-Corruption Layer pero NO lo es: no hay validación runtime, solo un cast que silencia a
TypeScript y permite que la interface local DERIVE del aggregate canónico (un campo `string | null`
acaba tipado como `string`, etc.). En Aurora, `@api/graphql` ES el tipo canónico del aggregate (el
propio application service lo devuelve), no un DTO transport-only: se importa directamente de ahí.
Para estrechar un campo `JSON: any` a `Record<string, string[]>` se usa una type assertion
LOCALIZADA en el punto de uso. Si genuinamente necesitas un ACL (contrato de otro BC, sistema
externo, invariantes runtime a imponer), se construye con `zod`, `class-validator` o `ajv`
(validando contra un JSON Schema): validación runtime de verdad, nunca un cast.

Ejemplo: en `IamAccountLoaderAdapter` (2026-05-25) se había introducido `interface RawIamAccount`
duplicando la shape de `IamAccount` y se alcanzaba vía
`(await findAccount.main(...)) as unknown as RawIamAccount`. Era incorrecto: la interface local
divergía (`clientId: string | null` vs `string`) y no validaba nada. Lo correcto es usar `IamAccount`
de `@api/graphql` directamente.

> **No confundir con la frontera de parseo honesta**: una assertion única como `as TFrontmatter` en
> `scripts/_catalog-runtime/parse.ts` al parsear YAML externo realmente desconocido NO viola esta
> regla — es narrowing legítimo de input genuinamente unknown en la frontera de parseo, distinto de
> fingir un ACL sobre un aggregate ya tipado.

### Casos exhaustivos

| #   | Situación                                                                          | ¿Permitido? | Acción correcta                                                                                          |
| --- | ---------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------- |
| 1   | Consumir un aggregate de Aurora en un adapter o consumer                            | SÍ          | Importar el tipo desde `@api/graphql` (`IamAccount`, `OAuthClient`, …). Es el tipo canónico.             |
| 2   | Estrechar un campo `JSON: any` a una shape concreta                                 | SÍ          | Assertion local en el punto de uso: `(account.dPermissions ?? {}) as Record<string, string[]>`.          |
| 3   | Declarar `interface RawXxx` local + alcanzarla con `as unknown as`                  | **NO**      | Usar el tipo canónico de `@api/graphql`. El double cast es un red flag; si lo escribes, busca otra vía.  |
| 4   | Necesitas un ACL real (otro BC, sistema externo, invariantes runtime)               | SÍ          | Construirlo con `zod`, `class-validator` o `ajv` contra un JSON Schema (validación runtime), no con un cast. |

### Anchor patterns

Un futuro guard debe vigilar:

- La secuencia `as unknown as` en cualquier archivo bajo `backend/src/@app/**` o
  `backend/src/@bridges/**`: red flag casi siempre indicativo de un fake ACL.
- Interfaces locales con prefijo `Raw` (`RawIamAccount`, `RawOAuthClient`, …) que dupliquen la shape
  de un aggregate ya disponible en `@api/graphql`.
- Excepción a NO marcar: una assertion única en una frontera de parseo de input externo realmente
  unknown (p. ej. `as TFrontmatter` sobre YAML crudo). No es violación.

### Reglas relacionadas

- **HR-MODES-001** (derogated) — mismo principio de fondo, cubierto por las golden rules 2 y 3
  de `CLAUDE.md` (arreglar donde nace; YAGNI): consumir el tipo canónico y estrechar en el punto de
  uso; la interface local es generalización defensiva prematura.
- **HR-ACL-001** (derogated) — regla a la que sustituye; no admitía `ajv`.
- **HR-PORTS-001** — los adapters cross-layer también consumen el tipo canónico del aggregate, no una
  shape local.
