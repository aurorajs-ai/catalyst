/**
 * Port: IProductionPlanningOperatorAccountReader
 *
 * Read port consumed by `production-planning`'s `get-operator-accounts` handler to list
 * `iam` accounts holding a given role (the "operator" role, configured at runtime via the
 * `tools` key-value port — see `ProductionPlanningKeysEnum.PRODUCTION_PLANNING_OPERATOR_ROLE_ID`).
 *
 * The DTO below is a MINIMAL projection shaped to what the planner/dashboard actually need
 * (id, username, email, name, surname) — NOT the full `IamAccount` graphql model. The adapter
 * (consumer side, HR-BRIDGES-003 E3: `@bridges/production-planning/operator-account/adapters/iam-operator-account-reader.adapter.ts`)
 * translates iam's internal model into this shape; only the adapter breaks if iam's model changes.
 *
 * See `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` — read port variant.
 */
export interface ProductionPlanningOperatorAccount {
  id: string;
  username: string;
  email: string | null;
  name: string | null;
  surname: string | null;
}

export interface IProductionPlanningOperatorAccountReader {
  /**
   * Returns every active `iam` account holding the given role id, projected to the
   * minimal `ProductionPlanningOperatorAccount` shape. Empty array if none match.
   */
  findByRoleId(roleId: string): Promise<ProductionPlanningOperatorAccount[]>;
}
