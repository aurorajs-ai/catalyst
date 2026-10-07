/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import {
  ProductionPlanningProductionOrderPositionEventStatusEnum,
  ProductionPlanningProductionOrderPositionEventTypeStopEnum,
} from '@api/graphql.js';
import { IamAccountDto } from '@api/iam/account/index.js';
import { ProductionPlanningEquipmentDto } from '@api/production-planning/equipment/index.js';
import { ProductionPlanningIssueTypeDto } from '@api/production-planning/issue-type/index.js';
import { ProductionPlanningProcessDto } from '@api/production-planning/process/index.js';
import { ProductionPlanningProductionOrderPositionDto } from '@api/production-planning/production-order-position/index.js';
import { ProductionPlanningRoomDto } from '@api/production-planning/room/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningProductionOrderPositionEventDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the production order position. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the production order position. Auto-incremented, used for human-readable references and ordering within the production order.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      "Reference to the parent production order position. Links this event to its parent position, enabling hierarchical tracking of production batches. Fixed at creation (createOnly): the update handler cascades duration and weight deltas to the event's stored lot, so moving an event to another position would corrupt the totals of both lots and their campaigns.",
    example: '3da76aec-d9a3-5d90-ba00-e545d8430b20',
  })
  productionOrderPositionId: string;

  @ApiProperty({
    type: () => ProductionPlanningProductionOrderPositionDto,
    description: 'ProductionPlanningProductionOrderPosition [input here api field description]',
  })
  productionOrderPosition?: WrapperType<ProductionPlanningProductionOrderPositionDto>;

  @ApiProperty({
    type: String,
    description:
      'Reference to the IAM account representing the operator who performed this event. Cross-bounded-context relationship to the iam bounded context, used for operator attribution and traceability of production activity.',
    example: '2416bff4-0667-5c51-bfa8-728f9a07454f',
  })
  accountId?: string;

  @ApiProperty({
    type: () => IamAccountDto,
    description: 'IamAccount [input here api field description]',
  })
  account?: WrapperType<IamAccountDto>;

  @ApiProperty({
    enum: ProductionPlanningProductionOrderPositionEventStatusEnum,
    description:
      'Current workflow status of the production order position. PENDING: Initial state, awaiting resource allocation. IN_PROGRESS: Currently being manufactured. ON_HOLD: Temporarily paused due to issues or resource constraints. DONE: Production completed for this batch. Note: Position status is a subset of header status; provisioning and cancellation are managed at parent order level.',
  })
  status: ProductionPlanningProductionOrderPositionEventStatusEnum;

  @ApiProperty({
    type: String,
    description:
      'Reference to the production process type being performed in this event(e.g., initial weighing, compacting, granulating, sieving, mixing,grinding, primary/secondary packaging, cleaning, assembly, maintenance).Determines whether weighing is required before starting and whetherequipment is needed.',
    example: '49564a60-990b-569c-ab00-bf6abcc4aa9c',
  })
  processId: string;

  @ApiProperty({
    type: () => ProductionPlanningProcessDto,
    description: 'ProductionPlanningProcess [input here api field description]',
  })
  process?: WrapperType<ProductionPlanningProcessDto>;

  @ApiProperty({
    type: String,
    description:
      'UUID for room that the production order position is assigned to. Used for scheduling and resource allocation.',
    example: '6e6d63b7-fc0f-5a9b-bbec-8c4e7cb152ff',
  })
  roomId?: string;

  @ApiProperty({
    type: () => ProductionPlanningRoomDto,
    description: 'ProductionPlanningRoom [input here api field description]',
  })
  room?: WrapperType<ProductionPlanningRoomDto>;

  @ApiProperty({
    type: String,
    description:
      'UUID for equipment that the production order position is assigned to. Used for scheduling, resource allocation, and tracking equipment utilization.',
    example: 'e25c11b9-b239-5667-b9db-8ee3aa9d5d34',
  })
  equipmentId?: string;

  @ApiProperty({
    type: () => ProductionPlanningEquipmentDto,
    description: 'ProductionPlanningEquipment [input here api field description]',
  })
  equipment?: WrapperType<ProductionPlanningEquipmentDto>;

  @ApiProperty({
    type: String,
    description:
      'Actual date when production started for this specific position/batch. NULL indicates production has not yet begun. Set when position transitions to in-progress status.',
  })
  startAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Actual date when production completed for this specific position/batch. NULL indicates production is not yet finished. Must be after startDate when both are set.',
  })
  endAt?: string;

  @ApiProperty({
    enum: ProductionPlanningProductionOrderPositionEventTypeStopEnum,
    description:
      'Types of justification for completion of the production process. WORK_STOP: Production stopped due to end of shift or scheduled downtime. ISSUE: A problem has been identified that requires attention. PROCESS_COMPLETED: Production process completed for this batch. OTHER: Any other status not covered by the above options. Used for reporting and analysis of production performance and issues.',
  })
  typeStop: ProductionPlanningProductionOrderPositionEventTypeStopEnum;

  @ApiProperty({
    type: String,
    description:
      'Reference to the type of issue that motivated this event finalization.Only meaningful when typeStop = ISSUE and the operator picked a predefinedissue type; in other branches (or when the operator selected "Otras") itremains null and the qualitative reason lives in observations. Enablesstructured reporting and grouping of stoppages by issue type instead ofrelying on free-form observations text.',
    example: '4671c146-8bc4-5442-8828-e16ca44876e2',
  })
  issueTypeId?: string;

  @ApiProperty({
    type: () => ProductionPlanningIssueTypeDto,
    description: 'ProductionPlanningIssueType [input here api field description]',
  })
  issueType?: WrapperType<ProductionPlanningIssueTypeDto>;

  @ApiProperty({
    type: Number,
    description:
      'Total duration of the production process for this position in seconds. NULL indicates not yet calculated or production not started. Calculated as difference between endAt and startAt at finalize time. Used for performance analysis and future batch planning.',
  })
  totalDuration?: number;

  @ApiProperty({
    type: Number,
    description:
      'Actual total weight produced for this position in the smallest unit (e.g., grams). NULL indicates production has not been completed or weighed. Updated upon completion or during production progress tracking.',
  })
  totalWeight?: number;

  @ApiProperty({
    type: String,
    description:
      'Free-form text field for recording any observations, notes, or comments related to this production order position. Can include details about issues encountered, quality notes, or other relevant information for operators and planners.',
  })
  observations?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the production order position was created. Automatically set by the system on record creation.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update to the production order position. Automatically updated by the system on any field modification.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means active record. When set, record is excluded from normal queries. Used for audit trail and potential recovery.',
  })
  deletedAt?: string;
}
