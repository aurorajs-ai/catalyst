/**
 * Key-value keys owned by the `production-planning` BC (consumed via the `tools`
 * key-value port — see skill `catalyst-tools`). Key values follow the
 * `<bc>.<area>.<name>` norm. A constant enum without logic, exempt from TDD
 * (design decision D5).
 */
export enum ProductionPlanningKeysEnum {
  PRODUCTION_PLANNING_OPERATOR_ROLE_ID = 'productionPlanning.operatorAccount.roleId',
}
