# Proposal: gate-frontend-barrel-exports-by-excluded-files

## Why

Los barrels (`index.ts`) que emite el generador frontend reexportan los ficheros
generados de forma INCONDICIONAL, ignorando la lista `excludedFiles` del módulo.

`excludedFiles` es la lista de ficheros que el módulo NO debe generar. El generador
ya respeta esa lista en el momento de ESCRIBIR ficheros (el gate de escritura
`isFilePathAllowed` en `src/generator/utils/path-allowed.ts` no escribe lo excluido).
Pero el barrel que reexporta esos mismos ficheros nunca adoptó ese gate: sigue
emitiendo la línea `export ... from './<fichero>'` aunque el `<fichero>` no se haya
escrito. Resultado: un `import` colgante a un fichero inexistente → **build roto**
(TS2307: `Cannot find module`).

El lado BACKEND ya resolvió exactamente este problema: cada línea de export en sus
barrels (`@app/__module_name__/index.ts.eta`, `@api/__module_name__/index.ts.eta`)
está gateada por `it.filters.isAllowPath(...)`, así que un fichero excluido no se
reexporta. Los barrels frontend nunca adoptaron ese gate. Esta propuesta cierra ese
hueco con el alcance MÍNIMO: solo las dos roturas observadas en la práctica.

**El caso real (`iam/user`).** El módulo `iam/user` tiene en su `excludedFiles` los
ficheros de feature personalizados (`user-detail.component.ts`, `user-form.component.ts`,
`user-list.component.ts`, `user-list-actions-cell.component.ts`) y `user.columns.ts`.
El generador correctamente NO los escribe, pero `features/index.ts` y el `index.ts`
del módulo los siguen reexportando → el módulo no compila tras regenerar.

## What Changes

### Las dos roturas a corregir (ESTE es el alcance acordado)

1. **`features/index.ts.eta`** — hoy emite hasta 5 líneas de `export`
   (list, detail, form, form-embed, list-actions-cell), gateadas SOLO por los flags
   `isDialog` / `supportsEmbed`, nunca por `excludedFiles`. Cada línea de export DEBE
   omitirse cuando su `*.component.ts` correspondiente está en `excludedFiles`.

2. **`__module_name__/index.ts.eta` línea 7** — `export * from './<mod>.columns'` es
   incondicional; DEBE omitirse cuando `<mod>.columns.ts` está en `excludedFiles`.

### El mecanismo: un helper nuevo de matching por sufijo

Las entradas de `excludedFiles` son rutas RELATIVAS-AL-REPO completas
(`src/app/domains/admin/bounded-contexts/iam/user/features/user-detail.component.ts`),
mientras que dentro del `.eta` solo se conoce el NOMBRE PELADO del fichero
(`user-detail.component.ts`). El gate de barrels del backend, `isAllowPath`, usa
comparación EXACTA, así que no casaría un nombre pelado contra una ruta completa. Se
introduce un helper nuevo, aditivo, que hace matching por `endsWith` (la misma
semántica que el gate de ESCRITURA `isFilePathAllowed` ya usa) — ver `design.md` D1/D2.

## Capabilities

### New Capabilities

(ninguna — no se añade una capability nueva del generador. El cambio refuerza una
regla de emisión existente bajo `frontend-module-generator`: que el barrel sea
coherente con los ficheros realmente escritos.)

### Modified Capabilities

- `frontend-module-generator`: se AÑADE un requisito que fija que la emisión de
  barrels frontend DEBE omitir la reexportación de cualquier fichero presente en
  `excludedFiles` del módulo. Cubre las dos superficies de esta propuesta:
  `features/index.ts` (las cinco líneas de export de feature) y el `index.ts` del
  módulo (la línea `export * from './<mod>.columns'`). Esto cierra el drift
  barrel↔ficheros-escritos: lo que el barrel reexporta coincide con lo que el
  generador realmente escribe.

## Impact

**Superficie codegen afectada** (`.eta`, regenera en cada `generate`):

- `src/templates/codegen/frontend/module/__module_name__/features/index.ts.eta`
  — cada una de las 5 líneas de export se gatea por el nuevo helper contra el
  `*.component.ts` correspondiente.
- `src/templates/codegen/frontend/module/__module_name__/index.ts.eta` (línea 7)
  — la línea `export * from './<mod>.columns'` se gatea por el nuevo helper contra
  `<mod>.columns.ts`.

**Superficie de código afectada** (helper nuevo):

- `src/generator/domain/property-filters.ts` — se AÑADE una función exportada
  (matching por sufijo de un nombre pelado contra `schema.excludedFiles`), junto a
  `isAllowPath`. Al estar el módulo entero expuesto como `it.filters` (`import * as
  filters` en `template-engine.ts`), la función queda disponible en los `.eta` sin
  más wiring.

**Spec afectada:**

- `openspec/specs/frontend-module-generator/spec.md` — un requisito AÑADIDO (la
  emisión de barrels frontend omite exports de ficheros excluidos), insertado junto
  a los requisitos de barrel existentes (Module barrel + features barrel,
  ~líneas 3403-3443).

**Tests afectados:**

- Test unitario NUEVO del helper (Mocha + Chai), TDD-first: rojo→verde.
- Posible ajuste/adición en los tests de render del codegen de barrels frontend si
  alguno asume la emisión incondicional. La fase de apply lo identifica.

**Efecto en consumidores (regeneración en el repo solución):**

- Tras adoptar este change y aplicar `pnpm build`, regenerar `iam/user` (que tiene
  los features y `columns` excluidos) emite barrels SIN las líneas colgantes →
  el módulo compila. Resolución de `.origin` esperada: `catalyst origin accept` por
  fichero (el diff es la eliminación de las líneas de export colgantes).

## Non-goals (FUERA DE ALCANCE — decidido con el usuario)

Lo siguiente queda EXPLÍCITAMENTE fuera de esta propuesta:

- **`data-access/index.ts.eta`** y los re-exports de directorio del `index.ts` del
  módulo (`export * from './features'`, `export * from './data-access'`). Razón: un
  barrel vacío (todos sus miembros excluidos) es TypeScript VÁLIDO y no rompe el
  build, así que hoy no existe ninguna rotura ahí. Esta propuesta solo cierra
  roturas REALES observadas, no generaliza el gate a toda la cadena de barrels.

- **Cambiar la semántica de `isAllowPath` / `isPathAllowedByExclusions`** a
  `endsWith`. `isAllowPath` (y por tanto los barrels del backend) dependen de su
  comparación EXACTA actual; mutarla arriesga regresar la emisión backend. Se añade
  un helper aditivo, no se muta el existente (ver `design.md` D2).

- **Generalizar el gate a otros barrels frontend** no listados arriba (p. ej. el
  barrel `@aurora/*`, sub-barrels de componentes). Solo las dos superficies con
  rotura observada.
