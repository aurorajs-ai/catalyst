import { Inject, Injectable, Optional } from '@nestjs/common';

import { AURORA_REPORT } from './aurora-report.token.js';
import type { ReportCube } from './report-cube.types.js';

/**
 * Holds all registered `ReportCube` definitions, received via DI inversion
 * through the `AURORA_REPORT` string token.
 *
 * No cube is imported directly — each BC registers its cubes by importing
 * `ReportEngineModule.forFeature([...cubes])`. That dynamic module provides both
 * `AURORA_REPORT` (the cubes array) and this registry in the SAME DI scope, so the
 * registry resolves the cubes. (Providing `AURORA_REPORT` in the consumer module
 * while the registry lives in the engine module does NOT work — NestJS encapsulation
 * hides the importing module's providers from the imported module.)
 *
 * `@Optional()` makes the constructor still work when no cube has been registered.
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
