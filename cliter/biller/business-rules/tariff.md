---
bounded_contexts:
  - biller
aggregates:
  - biller/tariff
last_updated: 2026-09-04
keywords:
  - siembra por tarifa faltante
  - seeded per missing default
  - id fijo por defecto
  - fixed default id
  - base de datos fuente de verdad
  - database is the source of truth
paths:
  - cliter/biller/tariff.aurora.yaml
  - backend/src/@app/biller/tariff/**
  - backend/src/@app/biller/shared/services/biller-tariff.seed.ts
  - backend/src/@app/biller/shared/services/biller-tariff.seeder.ts
  - backend/src/@app/biller/shared/services/biller-tariff.seeder.spec.ts
  - frontend/src/app/domains/admin/apps/biller/tariff/**
---

# Reglas de Tariff (biller)

> **Glosario**:
>
> - **Tarifa por defecto**: una de las dos filas (`Tarifa anual`, `Tarifa por uso`) declaradas en
>   `BILLER_DEFAULT_TARIFFS` con un `id` fijo (UUID constante en el código, no generado). El id
>   fijo es lo que permite decidir, fila a fila, si esa tarifa concreta ya existe.
> - **Siembra por fila faltante**: en cada arranque, el sembrador crea solo las tarifas por
>   defecto cuyo id todavía no está en la tabla. No es "sembrar una vez y no volver a tocar la
>   tabla": es "comprobar cada default, en cada arranque, y crear el que falte".

---

## BR-BILLER-004 — En cada arranque, el sembrador crea cada tarifa por defecto que falte en la tabla, decidiendo fila a fila contra el id fijo del default, sin tocar nunca una fila ya existente

| Campo     | Valor                                                                    |
| --------- | ------------------------------------------------------------------------- |
| Estado    | `active`                                                                   |
| Severidad | `blocking`                                                                 |
| Origen    | `openspec/changes/archive/2026-09-04-add-biller-master-data/proposal.md`  |

> **[CORRECCIÓN 2026-09-04]**: el `proposal.md` archivado describe esta regla como "el maestro de
> tarifas se siembra únicamente cuando la tabla está vacía". Esa redacción quedó superada
> **durante las propias rondas de revisión del change**, antes de llegar a implementación: el
> contrato final —y el que implementa el código— no comprueba si la tabla completa está vacía,
> sino que decide **fila a fila, contra el id fijo de cada default**, cuál falta y solo crea esa.
> Esta corrección documental no es una derogación (la regla activa nace ya con el contrato
> correcto); es una nota para que un lector futuro no se quede con la redacción obsoleta del
> proposal archivado.

### Enunciado

En cada arranque de la aplicación, `BillerTariffSeeder` lee las tarifas existentes y, para cada
una de las tarifas por defecto declaradas (`BILLER_DEFAULT_TARIFFS`, cada una con un id fijo),
comprueba si ese id concreto ya existe en la tabla. Si existe, no la toca —desde la primera fila,
la base de datos es la única fuente de verdad para ese registro—; si falta, la crea. Un fallo al
crear un default se registra en el log y no bloquea ni el arranque ni la creación de los demás
defaults que sí falten; el default que falló se reintentará en un arranque posterior porque su id
seguirá ausente de la tabla.

### Diagrama de cascada

```
onApplicationBootstrap()
  │
  ▼
getTariffsHandler.main()  ── throws ──▶ log error, return (arranque continúa sin sembrar nada)
  │ ok
  ▼
existingIds = Set(ids de las tarifas leídas)
  │
  ▼  para cada default en BILLER_DEFAULT_TARIFFS
  existingIds.has(default.id) ?
    │
    ├─ sí ──▶ skip (nunca se sobrescribe una fila existente)
    └─ no ──▶ createTariffHandler.main(default)
                │
                ├─ ok      ──▶ log info, continúa con el siguiente default
                └─ throws  ──▶ log error, continúa con el siguiente default
                               (el id sigue ausente ⇒ se reintenta en el próximo arranque)
```

### Casos exhaustivos

| # | Estado de la tabla antes del arranque                                          | `get` de tarifas | `create` de un default | Resultado                                                                          |
| - | -------------------------------------------------------------------------------- | ----------------- | ------------------------ | -------------------------------------------------------------------------------------- |
| 1 | Vacía                                                                             | ok                 | ok                       | Se crean las dos tarifas por defecto (una `ANNUAL`, una `PAY_PER_USE`)                |
| 2 | Ya contiene el default `ANNUAL`, falta el `PAY_PER_USE`                          | ok                 | ok                       | Se crea únicamente el `PAY_PER_USE` que faltaba; el `ANNUAL` existente no se toca      |
| 3 | Contiene los dos defaults **más** una fila personalizada (creada por un operador) | ok                 | —                        | No se escribe nada: los dos ids fijos ya están presentes; la fila personalizada tampoco se toca |
| 4 | Cualquiera (irrelevante)                                                          | **falla**          | —                        | Error registrado en el log; el arranque continúa; no se intenta crear ningún default en este boot |
| 5 | Vacía                                                                             | ok                 | **falla para uno de los dos defaults** | Error registrado en el log solo para el que falló; el otro default sí se crea; el arranque no se interrumpe |

### Implementa

- `backend/src/@app/biller/shared/services/biller-tariff.seeder.ts:29-56` —
  `onApplicationBootstrap()`: lectura de existentes (líneas 30-38, con `try/catch` que registra y
  retorna sin sembrar si falla), `Set` de ids existentes (línea 40), bucle sobre
  `BILLER_DEFAULT_TARIFFS` con `skip` si el id ya existe (líneas 42-45) y `try/catch` por fila
  alrededor de cada `create` (líneas 47-54).
- `backend/src/@app/biller/shared/services/biller-tariff.seed.ts:10-27` — `BILLER_DEFAULT_TARIFFS`:
  los dos defaults con id fijo (UUID constante en el código), uno por cada `feeMode`.
- `cliter/biller/tariff.aurora.yaml:15` y `:17-21` — la descripción del agregado ("Each default
  tariff is created at boot when its row is still missing, deciding row by row on the default's
  fixed id ... no boot ever overwrites or re-creates a default that already exists") y la
  declaración de `id` ("The seeder assigns fixed UUIDs to its defaults so a re-created database
  reproduces the same ids").

### Tests

- `backend/src/@app/biller/shared/services/biller-tariff.seeder.spec.ts` — 5 tests, uno por caso
  de la tabla anterior:
  1. `'creates one row per default tariff when the table is empty'` (caso 1)
  2. `'creates only the missing default when the table already holds the other one'` (caso 2)
  3. `'writes nothing when every default already exists, even alongside a custom row'` (caso 3)
  4. `'never crashes boot: a throwing get handler is logged and swallowed, no defaults are created'` (caso 4)
  5. `'never crashes boot: a throwing create handler is logged per failing row, remaining defaults still seed'` (caso 5)

### Reglas relacionadas

- **BR-BILLER-001** — vive en `device.md`. El importe que se cobrará en el aniversario del
  dispositivo lo fija la tarifa asignada (`device.tariffId`); esta regla (004) es la que garantiza
  que esa tarifa por defecto exista sin que un arranque posterior la duplique ni la pise.
- **BR-BILLER-003** — vive en `transit.md`. Comparte la disciplina de precisión decimal
  (`decimal[12,2]`, sin `float`) pero por un invariante independiente.
