import type { OrderClause, QueryStatement } from '.';

/**
 * Type-level regression anchor for the Aurora Query DSL shapes — NOT a spec
 * file on purpose.
 *
 * The equivalent negative assertions used to live as `@ts-expect-error` lines
 * inside `query-statement.spec.ts`, but that test runs through the
 * Angular unit-test builder (`@angular/build:unit-test`, esbuild-based
 * transform) which strips types before execution — `@ts-expect-error` is a
 * `tsc` directive, so it was NEVER type-checked there and the "test" always
 * passed regardless of whether the DSL types actually rejected the legacy
 * shapes (decorative coverage, F4 round1 ITEM 4).
 *
 * This file lives under `src/@aurora/` as a plain `.ts` module (excluded from
 * `tsconfig.spec.json`, included by `tsconfig.app.json`), so it IS
 * type-checked — by `ng build` (AOT requires full program type information)
 * and by `tsc -p tsconfig.app.json --noEmit`. Confirmed empirically: deleting
 * one `@ts-expect-error` below while keeping its invalid line makes `tsc -p
 * tsconfig.app.json --noEmit` fail with a real `TS2322`; keeping the directive
 * while widening the type it guards makes `tsc` fail with "Unused
 * '@ts-expect-error' directive" — both directions are live, not decorative.
 *
 * No runtime behavior, no exports — this module exists purely to be
 * type-checked. `void` on each binding satisfies `noUnusedLocals`.
 */

// @ts-expect-error — bracketed operator keys ('[iLike]') are not DSL leaves
const bracketedWhere = { name: { '[iLike]': '%x%' } } satisfies QueryStatement['where'];
void bracketedWhere;

// @ts-expect-error — Sequelize order arrays ([['col','DIR']]) are not [{field,dir}]
const arrayOrder = [['name', 'ASC']] satisfies OrderClause[];
void arrayOrder;

// @ts-expect-error — 'ASC'/'DESC' uppercase directions are not part of the DSL
const upperDirOrder = [{ field: 'name', dir: 'ASC' }] satisfies OrderClause[];
void upperDirOrder;
