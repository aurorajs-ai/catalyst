/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import {
  ProductionPlanningCreateProductionOrderPositionInput,
  ProductionPlanningProductionOrderPositionStatusEnum,
  ProductionPlanningUpdateProductionOrderPositionByIdInput,
  ProductionPlanningUpdateProductionOrderPositionsInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for ProductionPlanningProductionOrderPosition — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type ProductionPlanningCreateProductionOrderPositionPayload =
  ProductionPlanningCreateProductionOrderPositionInput & {
    status?: ProductionPlanningProductionOrderPositionStatusEnum;
    code?: string;
    totalWeight?: number;
    totalProcessedWeight?: number;
    totalDuration?: number;
  };

export type ProductionPlanningUpdateProductionOrderPositionByIdPayload =
  ProductionPlanningUpdateProductionOrderPositionByIdInput & {
    status?: ProductionPlanningProductionOrderPositionStatusEnum;
    code?: string;
    totalWeight?: number;
    totalProcessedWeight?: number;
    totalDuration?: number;
  };

export type ProductionPlanningUpdateProductionOrderPositionsPayload =
  ProductionPlanningUpdateProductionOrderPositionsInput & {
    status?: ProductionPlanningProductionOrderPositionStatusEnum;
    code?: string;
    totalWeight?: number;
    totalProcessedWeight?: number;
    totalDuration?: number;
  };
