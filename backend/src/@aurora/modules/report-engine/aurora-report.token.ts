/**
 * DI token for the `ReportCube[]` array delivered to `ReportRegistry`.
 *
 * Cubes are registered via `ReportEngineModule.forFeature(cubes)` in the
 * importing module. This co-locates the token and ReportRegistry in the same
 * DI scope, so the registry receives the cubes correctly (NestJS encapsulation
 * prevents cross-module token visibility otherwise).
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 */
export const AURORA_REPORT = 'AURORA_REPORT' as const;
