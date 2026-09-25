import type { ReportCube } from './report-cube.types.js';

/**
 * Marker class a BC's `ReportEngineModule.forFeature([cubes])` provides to carry its
 * contributed cubes into the single registry.
 *
 * `ReportRegistry.onModuleInit` walks `DiscoveryService.getProviders()` and keeps every
 * provider whose instance is `instanceof ReportCubeContribution` — the SAME discovery
 * mechanism as `@aurora/modules/handler-registry/keyed-handler-registry.ts`. Being a class
 * (not a string token) is what makes the `instanceof` check possible: a string-tokened
 * provider gives Discovery no type to narrow on.
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 */
export class ReportCubeContribution {
  constructor(readonly cubes: readonly ReportCube[]) {}
}
