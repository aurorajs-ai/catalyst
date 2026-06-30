import { Inject, Injectable, Optional } from '@nestjs/common';

import { AURORA_REPORT } from './aurora-report.token';
import type { ReportCube } from './report-cube.types';

/**
 * Holds all registered `ReportCube` definitions, received via DI inversion
 * through the `AURORA_REPORT` string token.
 *
 * No cube is imported directly — each BC registers its own cubes via
 * `provideReport(cube, cubes)` in its module, passing a shared accumulator array.
 * The accumulator pattern is used because NestJS does NOT aggregate `multi: true`
 * providers for string or Symbol tokens — last provider wins, not an array.
 * `provideReport` pushes each cube onto the shared array and always provides
 * the same array reference, so `@Inject(AURORA_REPORT)` receives all cubes.
 *
 * `@Optional()` makes the constructor still work when no BC has registered any cube.
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 */
@Injectable()
export class ReportRegistry {
  private readonly cubeMap: Map<string, ReportCube>;

  constructor(
    @Optional()
    @Inject(AURORA_REPORT)
    cubes: ReportCube[] | null,
  ) {
    // NestJS delivers null (not []) when no multi-provider is registered and @Optional is used.
    this.cubeMap = new Map((cubes ?? []).map((c) => [c.key, c]));
  }

  /**
   * Returns the cube registered under `key`, or `undefined` if not found.
   */
  findByKey(key: string): ReportCube | undefined {
    return this.cubeMap.get(key);
  }

  /**
   * Returns all registered cubes (useful for catalog listing).
   */
  listAll(): ReportCube[] {
    return Array.from(this.cubeMap.values());
  }
}
