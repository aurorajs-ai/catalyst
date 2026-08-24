/** Shape of the `get-operator-accounts` port DTO (see backend `ProductionPlanningOperatorAccountDto`). */
export interface PlannerOperatorAccount {
  id: string;
  username: string;
  email: string | null;
  name: string | null;
  surname: string | null;
}

/** Raw position shape as selected by `getPositionsForPlannerQuery` — a deliberate subset of `ProductionPlanningProductionOrderPosition`. */
export interface PlannerPositionRaw {
  id: string;
  code: string | null;
  status: string;
  batch: string | null;
  totalWeight: number | null;
  totalProcessedWeight: number | null;
  accounts: Array<{ id: string; username: string; email: string | null }>;
  productionOrderHeaderId: string;
  productionOrderHeader: {
    id: string;
    productionCenterId: string;
    totalEstimatedWeight: number | null;
    totalProcessedWeight: number | null;
    estimatedEndDate: string | null;
    productionCenter: { id: string; name: string } | null;
    product: { id: string; name: string; reference: string | null } | null;
  };
}

export interface PlannerProductionCenter {
  id: string;
  name: string;
}

export interface PlannerData {
  positions: PlannerPositionRaw[];
  operatorAccounts: PlannerOperatorAccount[];
  productionCenters: PlannerProductionCenter[];
}
