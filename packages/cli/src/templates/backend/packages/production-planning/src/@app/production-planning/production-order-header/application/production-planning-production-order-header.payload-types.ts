/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import {
  ProductionPlanningCreateProductionOrderHeaderInput,
  ProductionPlanningProductionOrderHeaderStatusEnum,
  ProductionPlanningUpdateProductionOrderHeaderByIdInput,
  ProductionPlanningUpdateProductionOrderHeadersInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for ProductionPlanningProductionOrderHeader — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type ProductionPlanningCreateProductionOrderHeaderPayload =
  ProductionPlanningCreateProductionOrderHeaderInput & {
    code?: string;
    status?: ProductionPlanningProductionOrderHeaderStatusEnum;
    totalWeight?: number;
    totalProcessedWeight?: number;
    totalDuration?: number;
  };

export type ProductionPlanningUpdateProductionOrderHeaderByIdPayload =
  ProductionPlanningUpdateProductionOrderHeaderByIdInput & {
    code?: string;
    status?: ProductionPlanningProductionOrderHeaderStatusEnum;
    totalWeight?: number;
    totalProcessedWeight?: number;
    totalDuration?: number;
  };

export type ProductionPlanningUpdateProductionOrderHeadersPayload =
  ProductionPlanningUpdateProductionOrderHeadersInput & {
    code?: string;
    status?: ProductionPlanningProductionOrderHeaderStatusEnum;
    totalWeight?: number;
    totalProcessedWeight?: number;
    totalDuration?: number;
  };
