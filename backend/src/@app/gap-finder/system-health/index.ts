/**
 * Hand-maintained — gap-finder `system-health` protocol-flow (V8 "Salud del sistema",
 * add-gap-finder-system-health, design D5). Read handler `SystemHealthHandler` aggregates
 * sources + crons + pipeline health server-side; `RefreshSourceHealthHandler` reruns the
 * healthcheck executor on-demand and returns the updated `sources[]`.
 */
export * from './application';
export * from './domain';
