/**
 * Key-value keys owned by the `production-planning` BC (consumed via the `tools`
 * key-value port — see skill `catalyst-tools`). Ported verbatim from legacy
 * `aurora/backend/src/@app/production-planning/shared/types.ts` — a constant enum
 * without logic, exempt from TDD (design decision D5).
 */
export enum ProductionPlanningKeysEnum {
  PRODUCTION_PLANNING_OPERATOR_ROLE_ID = 'PRODUCTION_PLANNING_OPERATOR_ROLE_ID',
}
