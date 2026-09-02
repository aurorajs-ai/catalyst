/**
 * Pure derivation logic for the `production-planning/production-order-header` module — no
 * Angular imports, unit-testable in isolation (see `catalyst-project-structure`'s `*.derive.ts`
 * convention).
 */
import { ProductionPlanningProductionOrderHeaderStatusEnum } from '@src/src/app/aurora.types';

/** A campaign can only be provisioned while it is `PENDING` (BR-PROD-HEADER-008). */
export function isProvisionableStatus(
  status: ProductionPlanningProductionOrderHeaderStatusEnum | null | undefined,
): boolean {
  return status === ProductionPlanningProductionOrderHeaderStatusEnum.PENDING;
}

/**
 * Decides whether the detail toolbar's "Provision" button is visible: edit mode only ("new" has
 * no persisted campaign to act on), a provisionable status, and the
 * `productionPlanning.productionOrderHeader.update` permission — the same permission the backend
 * guards the mutation with (mirrors `canShowImpersonateAction`'s session-term pattern in
 * `iam/account/data-access/account.derive.ts`).
 */
export function canProvisionProductionOrderHeader(
  mode: 'new' | 'edit',
  status: ProductionPlanningProductionOrderHeaderStatusEnum | null | undefined,
  hasPermission: boolean,
): boolean {
  return mode === 'edit' && isProvisionableStatus(status) && hasPermission;
}
