import type { Provider } from '@nestjs/common';

import type { ReportCube } from './report-cube.types';
import { validateCubeRegistration } from './report-cube.validator';

/**
 * DI token for the `ReportCube[]` array delivered to `ReportRegistry`.
 *
 * NestJS does NOT support Angular-style `multi: true` provider aggregation.
 * Multiple providers registered under the same token (string, symbol, or class)
 * are silently overwritten — only the last one is delivered.
 *
 * The pattern used here: `provideReport(cube)` pushes to a module-scoped
 * accumulator array at module class-definition time (synchronous, before DI
 * resolves), then returns a single `useValue` provider pointing at that array.
 * Because every `provideReport` call in the same module shares the same array
 * reference, the registry receives the fully-populated array once DI resolves.
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 */
export const AURORA_REPORT = 'AURORA_REPORT' as const;

/**
 * Mutable accumulator shared within one module's `providers: []` definition.
 * Each `provideReport` call pushes its cube here and returns a provider that
 * points to the same array reference.
 *
 * One accumulator per call-site module is sufficient because NestJS evaluates
 * each module's `providers` array once at module compile time.
 *
 * Usage: call `createReportAccumulator()` once at the top of each module file,
 * then spread `...provideReport(cube, cubes)` into the providers array.
 */
export function createReportAccumulator(): ReportCube[] {
  return [];
}

/**
 * Registers a `ReportCube` into the `cubes` accumulator and returns a NestJS
 * provider that delivers the array to `ReportRegistry` via `AURORA_REPORT`.
 *
 * Call `createReportAccumulator()` once per module and pass the result as
 * `cubes` to every `provideReport` call in that module:
 *
 * @example
 * ```ts
 * const cubes = createReportAccumulator();
 * @Module({
 *   providers: [
 *     ...provideReport(myCube, cubes),
 *     ...provideReport(anotherCube, cubes),
 *   ],
 * })
 * export class MyBcModule {}
 * ```
 */
export function provideReport(cube: ReportCube, cubes: ReportCube[]): Provider[] {
  validateCubeRegistration(cube);
  cubes.push(cube);
  return [{ provide: AURORA_REPORT, useValue: cubes }];
}
