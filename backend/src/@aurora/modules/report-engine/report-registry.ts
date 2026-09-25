import { Injectable, OnModuleInit } from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';

import { ReportCubeContribution } from './report-cube-contribution.js';
import type { ReportCube } from './report-cube.types.js';

/**
 * The SINGLE cube registry (design D13). Owned by `ReportEngineModule.forRoot()`,
 * imported ONCE by the reporting `@api` module.
 *
 * Cubes never arrive by DI injection of an array — each BC contributes its cubes by
 * importing `ReportEngineModule.forFeature([...cubes])` in its OWN `@api` module, which
 * provides a `ReportCubeContribution` scoped to that module. This registry collects
 * every contribution from the WHOLE application graph in `onModuleInit`, via
 * `DiscoveryService.getProviders()` — the same mechanism as
 * `@aurora/modules/handler-registry/keyed-handler-registry.ts`. No DI import relationship
 * is required between a contributing module and this one: Discovery scans the entire
 * `ModulesContainer`, not just providers visible through the import graph.
 *
 * Two cubes sharing a `key`, even from different bounded contexts, fail the boot — the
 * per-cube shape checks already ran in `forFeature` (`validateCubeRegistration`); this is
 * the cross-BC uniqueness check that only the union can see.
 *
 * Ordering guarantee: NestJS instantiates every provider of every module before calling
 * any lifecycle hook, and calls `onModuleInit` on ALL modules before `onApplicationBootstrap`
 * on any. So whatever runs from `onApplicationBootstrap` (the system-report loader) or later
 * (request handling) always reads the complete union.
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 */
@Injectable()
export class ReportRegistry implements OnModuleInit {
  private cubeMap = new Map<string, ReportCube>();

  constructor(private readonly discovery: DiscoveryService) {}

  onModuleInit(): void {
    const cubeMap = new Map<string, ReportCube>();

    for (const wrapper of this.discovery.getProviders()) {
      const instance: unknown = wrapper.instance;
      if (!(instance instanceof ReportCubeContribution)) continue;

      for (const cube of instance.cubes) {
        if (cubeMap.has(cube.key)) {
          throw new Error(
            `[ReportRegistry] Duplicate cube key "${cube.key}": more than one bounded context ` +
              `registered a cube under the same key via ReportEngineModule.forFeature(). Cube ` +
              `keys MUST be unique across the whole application.`,
          );
        }
        cubeMap.set(cube.key, cube);
      }
    }

    this.cubeMap = cubeMap;
  }

  /**
   * Returns the cube registered under `key`, or `undefined` if not found.
   */
  findByKey(key: string): ReportCube | undefined {
    return this.cubeMap.get(key);
  }

  /**
   * Returns all registered cubes (useful for catalog listing and the system-report loader).
   */
  listAll(): ReportCube[] {
    return Array.from(this.cubeMap.values());
  }
}
