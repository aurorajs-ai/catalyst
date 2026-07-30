---
paths:
  - "backend/**/*.spec.ts"
  - "backend/**/*.e2e-spec.ts"
---

# Estás en un test del backend

Lee **`backend/.claude/skills/catalyst-backend-testing/SKILL.md`** antes de escribir aserciones.

El gotcha específico de catalyst, y el que más tests rompe: `@ApplySchema` / `@Format` /
`@Sanitize` / `@EmitEvent` envuelven `descriptor.value`, así que **se ejecutan también dentro de
`TestingModule`**. Consecuencias concretas:

- `@Sanitize` hashea con bcrypt un campo `type: 'password'` **antes** de que corra `main()`. El
  mock del service recibe el hash, no el texto plano.
- `@Format` enmascara el valor de retorno: `expect(result.password).toBeDefined()` **falla** en un
  read handler.
- `@EmitEvent` lee `this.eventEmitter`: sin `{ provide: EventEmitter2, useValue: { emit: jest.fn() } }`
  en `providers`, el emit revienta o se fuga a un bus real.

Los handlers de catalyst tienen `main()`, no `execute()`.

Ubicación (la gobierna `backend/.claude/skills/catalyst-project-structure/SKILL.md`): los `.spec.ts`
unitarios van colocados junto al fichero que prueban; los e2e de un BC en
`backend/test/acceptance/<bc>/`, y solo `app.e2e-spec.ts` se queda en la raíz de `test/`. Dentro de
un e2e, importa por los alias `@` — nunca `../src/…`.

Nota: **crear** un fichero de test nuevo es un `Write` sin `Read` previo, así que esta rule no
dispara en ese caso. Al leer el handler bajo prueba dispara `scope-backend.md`, que también apunta
aquí.
