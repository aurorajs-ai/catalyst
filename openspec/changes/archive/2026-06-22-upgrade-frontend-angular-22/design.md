## Context

El frontend (`aurora-front`) corre sobre Angular 21.2, TypeScript 5.9, Node 20, builder
`@angular/build:application` y runner de tests Vitest 4 (`@angular/build:unit-test`).
Angular 22 es GA desde el 3-jun-2026. El código está en buena forma estructural
(standalone, signals, control flow nativo; 138/141 componentes ya declaran
`changeDetection` explícito), por lo que la superficie de migración del propio Angular es
pequeña. La complejidad real es de **toolchain y de ecosistema**, no de código de
aplicación.

Restricciones duras verificadas en `angular.dev/reference/versions`:

```
Angular 21:  TypeScript >=5.9.0 <6.0.0   ·  Node ^20.19 || ^22.12 || ^24
Angular 22:  TypeScript >=6.0.0 <6.1.0   ·  Node ^22.22.3 || ^24.15 || ^26
```

Dos bloqueadores de ecosistema medidos:
- `@spartan-ng/brain@alpha.707` declara peer `<22` **y** Angular 22 introduce un error de
  compilador (*duplicate outputs*: `model()` + `output()` con el mismo nombre) en sus
  primitivos `brn-*` (checkbox/switch/radio/slider). Fix = PR #1428, abierto sin merge.
- `apollo-angular@14` declara peer `^19 || ^20 || ^21` (sin `^22`), pero es un techo
  declarativo, no una rotura de runtime; PR upstream #2405 (bump de peer) abierto.

Contención medida: `@spartan-ng/brain` solo se usa dentro de `libs/ui/` (151 ficheros,
0 en dominio); `apollo-angular` tiene 23 imports, 18 tras el wrapper
`@aurora/modules/graphql` y 5 *escape hatches* contenidos.

## Goals / Non-Goals

**Goals:**
- Frontend compilando y corriendo sobre Angular 22 + TypeScript 6, con la suite Vitest en
  verde y los flujos clave (auth/oauth, data-tables, forms) intactos.
- Árbol de dependencias coherente con los peers de Angular 22.
- Cuantificar el único riesgo de tamaño desconocido (superficie de TS 6) **antes** de
  comprometer el salto completo.

**Non-Goals:**
- Adoptar Signal Forms como refactor activo (cambio posterior; en 22 ya es estable, pero su
  migración es trabajo aparte).
- Tocar plantillas del generador `aurora-catalyst-cli` (no las necesita para v22).
- Rebuild de `@aurorajs.dev/core-front` (se consume `dist/` precompilado, peer `>=19`).
- Mantener un fork/parche local de `@spartan-ng/brain` (se descartó `patch-package`).

## Decisions

### D1 — Cambio atómico Angular 22 + TypeScript 6 (no escalonado)
Los rangos de TS de Angular 21 y 22 son **disjuntos** (`<6.0` vs `>=6.0`): el
`@angular/compiler-cli` de 21 rechaza TS6. Por tanto TS6 **no puede** aterrizar como cambio
previo sobre Angular 21 — va soldado al salto. *Alternativa descartada:* "subir TS6 primero
sobre 21" (técnicamente imposible).

### D2 — Vía A: esperar el alpha de `@spartan-ng/brain`, sin `patch-package`
Se elige esperar a que brain publique un alpha con el PR #1428 mergeado, en lugar de
parchear el brain instalado. *Rationale:* el cambio queda limpio y sin deuda de
mantenimiento; el PR está abierto y spartan saca alphas a diario (ETA días). *Trade-off:*
el cambio vivirá en estado "listo, esperando brain" — no archivable hasta el release.
*Alternativa (Vía B):* `patch-package` sobre brain → cambio autosuficiente pero con deuda
temporal propia; reservada solo como herramienta de medición en el *spike* de TS6
(worktree desechable), no como estrategia de producción.

### D3 — `apollo-angular` vía override temporal `pnpm`
El peer de `apollo-angular@14` no incluye `^22`, pero es techo declarativo sin rotura
(confianza alta). Se añade `pnpm.peerDependencyRules.allowedVersions` para
`apollo-angular → @angular/core: "22"`. *Rationale:* desbloquea ya y el PR upstream #2405
eliminará el override pronto. *Verificación obligatoria:* probar en runtime los 5 *escape
hatches* (`lang.service`, auth adapter, validators IAM `unique-email`/`unique-username`)
además del wrapper.

### D4 — Medición antes del salto (gates del encuadre)
Tarea 0 = `tsc --noEmit` con TS6 (plain `tsc`, **no** `ngc`) para cuantificar errores de TS
puro; tarea 1 = compat de Vitest 4 / `@angular/build:unit-test` en 22. *Rationale:* la
superficie de TS6 es la única incógnita de tamaño; encuadrar sin ella es construir sin
conocer la carga del terreno. *Límite conocido:* `tsc --noEmit` no chequea templates
(`strictTemplates` requiere `ngc`, clavado a TS5.9 en 21) → da media foto; el resto aflora
en el primer build real en 22.

### D5 — Harness Rules: COMPLY en las cuatro que gobiernan rutas frontend
- `HR-CODEGEN-001` (blocking): si los *schematics* de `ng update` modifican un archivo
  generado, se edita **en sitio** y `.origin` reconcilia — **nunca** un *shadow module*.
  Los 2 componentes que reciben `OnPush` explícito son hand-written, no generados.
- `HR-PORTS-001` (blocking): no se introducen nuevas dependencias cross-layer
  `@aurora ↔ app`; los `inject(Apollo)` existentes en `@aurora` no se tocan.
- `HR-BARRELS-001` / `HR-MODES-001` (informational): ediciones puntuales por barrels
  públicos, sin deep-imports ni generalización prematura.

### D6 — Estrategia de test y runner
Este cambio está **dominado por dependencias y configuración**; la única lógica
hand-written es mecánica (2 anotaciones `changeDetection: OnPush`, sin nueva lógica), por lo
que TDD no aplica (exención de la guía: dep bumps + config). La red de seguridad es la
**suite Vitest existente como regresión** + build de producción verde + smoke manual de
flujos clave. Runner: `pnpm --filter aurora-front test`. Build de verificación:
`pnpm --filter aurora-front build`.

## Risks / Trade-offs

- **[Superficie de TS 6 desconocida]** → Mitigación: D4, *spike* `tsc --noEmit` como tarea
  0; si los errores son masivos, se re-evalúa el encuadre (posible *slicing* del cambio).
- **[Vitest 4 puede no soportar el builder de Angular 22]** → Mitigación: tarea 1 verifica
  compat antes del salto; una migración que rompe el runner es tan bloqueante como una que
  no compila.
- **[`experimentalDecorators: true` bajo TS6]** → Mitigación: TS6 podría endurecer
  decoradores legacy; verificar en el primer type-check con TS6.
- **[`apollo-angular` forzado en 22 falla en runtime]** → Mitigación: D3, probar los 5
  *escape hatches* + flujos auth/oauth; fallback = esperar merge del PR #2405.
- **[El alpha de brain tarda más de lo previsto]** → Mitigación: el cambio queda "listo,
  esperando" sin bloquear otro trabajo; si urge, escalar a Vía B (patch-package).
- **[`ng update` *schematics* tocan archivos generados]** → Mitigación: D5/HR-CODEGEN-001,
  editar en sitio + reconciliar `.origin`, nunca shadow module.

## Migration Plan

1. **Medición** (no requiere Angular 22): tarea 0 *spike* TS6 (`tsc --noEmit` en worktree) +
   tarea 1 compat Vitest/builder. Si la superficie de TS6 es grande, replantear el slicing.
2. **Espera del gate**: monitorizar el alpha de `@spartan-ng/brain` con el PR #1428.
3. **Prep paralelizable**: dejar listos los bumps de deps y el override de apollo; subir
   Node de CI/local a `>=22.22.3`.
4. **Cutover** (cuando brain publique): `ng update @angular/core@22 @angular/cli@22`, bumps
   CDK/embla/ng-icons/transloco, override apollo, anotar `OnPush` en los 2 componentes,
   resolver lo que afloren los *schematics*; build verde + Vitest verde.
5. **Verificación**: smoke de flujos clave (login/oauth, data-tables, forms).
6. **Rollback**: el trabajo vive en rama; revertir `package.json` + `pnpm-lock.yaml` y
   restaurar la versión de Node del entorno. Sin migración de datos ni estado persistente.

## Open Questions

- ✅ RESUELTA — Superficie de TS6: el spike `tsc --noEmit` con `typescript@6.0.3` dio **0
  errores** en src+libs → el cambio sigue **atómico**. Housekeeping menor: el nuevo default
  `types: []` de TS6 afecta a `tsconfig.spec.json` (tarea 4.8).
- ✅ RESUELTA — Vitest/builder: `@angular/build@22` declara peer `vitest@^4.0.8`; el setup
  actual sobrevive sin bump.
- ✅ RESUELTA — `experimentalDecorators`: seguro bajo TS6; Angular 22 lo sigue usando en su
  propio tsconfig.
- ⏳ ABIERTA (externa) — versión/fecha exacta del alpha de `@spartan-ng/brain` con el PR #1428.
