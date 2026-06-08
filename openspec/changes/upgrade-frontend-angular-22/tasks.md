## 1. Medición — gates del encuadre (no requiere Angular 22) ✅ COMPLETADA

- [x] 1.1 Spike TS6 (`tsc --noEmit` con `typescript@6.0.3`, no-mutating): **0 errores** en 711 ficheros (src + libs). Esfuerzo de TS puro = LOW.
- [x] 1.2 Compat Vitest 4 / `@angular/build:unit-test`: **sobrevive as-is** — `@angular/build@22` declara peer `vitest@^4.0.8` (tenemos exacto) + `typescript >=6.0 <6.1`. Sin bump del runner.
- [x] 1.3 `experimentalDecorators: true`: **seguro** — TS6 no lo deprecia y Angular 22 lo sigue usando en su propio tsconfig.
- [x] 1.4 DECISIÓN de encuadre: el cambio **sigue ATÓMICO** — la incógnita de TS6 se resolvió en ~0; sin argumento para trocear.

## 2. Gate externo — Spartan (bloquea el cutover)

- [ ] 2.1 Monitorizar el alpha de `@spartan-ng/brain` con el PR #1428 mergeado (peer `>=22` + fix de *duplicate outputs* en `brn-*`). No iniciar la sección 4 hasta que esté publicado (Vía A, sin `patch-package`).

## 3. Prep paralelizable (sin Angular 22 aún)

- [ ] 3.1 Subir Node de CI y entorno local a `>=22.22.3` (o `^24.15` / `^26`).
- [ ] 3.2 Dejar preparada la entrada `pnpm.peerDependencyRules.allowedVersions` para `apollo-angular` sobre `@angular/core@22`, marcada como **temporal** (retirar tras el merge del PR #2405).

## 4. Cutover a Angular 22 (cuando brain publique)

- [ ] 4.1 `ng update @angular/core@22 @angular/cli@22` y aplicar los *schematics* automáticos.
- [ ] 4.2 Subir `typescript` al rango `>=6.0 <6.1`. El spike 1.1 dio 0 errores de TS puro en src+libs → no se espera resolución masiva; atención a 4.8–4.10.
- [ ] 4.3 Bumps de ecosistema: `@angular/cdk@22`, `embla-carousel-angular@22`, `@ng-icons/*@33.x`, `@jsverse/transloco@8.3`; subir `@spartan-ng/brain` al alpha compatible.
- [ ] 4.4 Anotar `changeDetection: ChangeDetectionStrategy.OnPush` explícito en `@aurora/components/data-table/head-selection.component.ts` y `row-selection.component.ts` (hand-written; OnPush pasa a default en 22).
- [ ] 4.5 Resolver lo que afloren los *schematics* en archivos generados: editar **en sitio** y reconciliar `.origin` (HR-CODEGEN-001) — nunca un *shadow module*.
- [ ] 4.6 Build de producción verde: `pnpm --filter aurora-front build`.
- [ ] 4.7 Suite Vitest verde (red de regresión del salto): `pnpm --filter aurora-front test`.
- [ ] 4.8 Configurar `types` explícito en `tsconfig.spec.json` (TS6 cambia el default a `types: []`: los `@types/*` globales dejan de auto-inyectarse; los tests perderían `node`/globals del runner si no se declaran). Descubierto en el spike 1.x.
- [ ] 4.9 Auditar `moduleResolution` en los tsconfig transitivos (TS6 depreca `node`/elimina `classic`); confirmar `bundler`.
- [ ] 4.10 Verificar `noUncheckedSideEffectImports` (nuevo default TS6) sobre `import 'zone.js'` en `main.ts` — genera warnings, no errores; confirmar comportamiento.

## 5. Verificación de flujos clave (smoke manual)

- [ ] 5.1 Auth/OAuth: login + flujo OAuth; verificar los 5 *escape hatches* de `apollo-angular` (`lang.service`, auth adapter, validators IAM `unique-email`/`unique-username`).
- [ ] 5.2 Data-tables: ordenar, filtrar, paginar y selección (`head-selection`/`row-selection`).
- [ ] 5.3 Forms: crear y editar un registro de dominio; validación, envío y estado de control sin regresiones.

## 6. Limpieza post-upstream

- [ ] 6.1 Cuando el PR #2405 de `apollo-angular` mergee y publique, retirar el override temporal de 3.2 y subir `apollo-angular` a la versión con peer `^22`.

## 7. Verificación final — fresh context (NO el implementador)

- [ ] 7.1 `judgment-day` sobre el diff completo (blind dual review → fix → re-judge), por ser un cambio **Complex**. Debe juzgar también que el smoke de flujos cubra regresiones reales, no solo que compile.
