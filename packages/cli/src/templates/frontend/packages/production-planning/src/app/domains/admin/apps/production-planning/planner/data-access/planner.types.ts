/** Shape of the `get-operator-accounts` port DTO (see backend `ProductionPlanningOperatorAccountDto`). */
export interface PlannerOperatorAccount {
  id: string;
  username: string;
  email: string | null;
  name: string | null;
  surname: string | null;
}

/** Wire shape of an assigned account row — `name`/`surname` live on the eager-loaded `user` relation; the resolver flattens them into `PlannerOperatorAccount`. */
export interface PlannerPositionAccountWire {
  id: string;
  username: string;
  email: string | null;
  user: { name: string | null; surname: string | null } | null;
}

/** Position shape the planner board consumes — `getPositionsForPlannerQuery` rows after the resolver flattens `accounts[].user`. */
export interface PlannerPositionRaw {
  id: string;
  code: string | null;
  status: string;
  batch: string | null;
  totalWeight: number | null;
  totalProcessedWeight: number | null;
  accounts: PlannerOperatorAccount[];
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
