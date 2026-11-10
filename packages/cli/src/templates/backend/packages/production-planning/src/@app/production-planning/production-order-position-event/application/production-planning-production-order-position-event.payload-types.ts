/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import {
  ProductionPlanningCreateProductionOrderPositionEventInput,
  ProductionPlanningProductionOrderPositionEventStatusEnum,
  ProductionPlanningUpdateProductionOrderPositionEventByIdInput,
  ProductionPlanningUpdateProductionOrderPositionEventsInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for ProductionPlanningProductionOrderPositionEvent — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type ProductionPlanningCreateProductionOrderPositionEventPayload =
  ProductionPlanningCreateProductionOrderPositionEventInput & {
    status?: ProductionPlanningProductionOrderPositionEventStatusEnum;
    totalDuration?: number;
  };

export type ProductionPlanningUpdateProductionOrderPositionEventByIdPayload =
  ProductionPlanningUpdateProductionOrderPositionEventByIdInput & {
    status?: ProductionPlanningProductionOrderPositionEventStatusEnum;
    totalDuration?: number;
  };

export type ProductionPlanningUpdateProductionOrderPositionEventsPayload =
  ProductionPlanningUpdateProductionOrderPositionEventsInput & {
    status?: ProductionPlanningProductionOrderPositionEventStatusEnum;
    totalDuration?: number;
  };
