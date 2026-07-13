/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { ProductionPlanningProductionOrderHeaderStatusEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningUpdateProductionOrderHeaderByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the production order header. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Reference to the production center where this order will be manufactured. Links to ProductionPlanningProductionCenter entity. Each order belongs to exactly one production center.',
    example: 'ab29e897-5286-56a9-b9be-125c0c7060f1',
  })
  productionCenterId?: string;

  @ApiProperty({
    enum: ProductionPlanningProductionOrderHeaderStatusEnum,
    description:
      'Current workflow status of the production order. PENDING: Initial state, awaiting approval or provisioning. PROVISIONED: Materials and resources allocated, ready to begin. CANCELLED: Order terminated, no production will occur. IN_PROGRESS: Currently being manufactured. ON_HOLD: Temporarily paused, awaiting resolution. DONE: Production finished and delivered.',
  })
  status?: ProductionPlanningProductionOrderHeaderStatusEnum;

  @ApiProperty({
    type: String,
    description:
      'Reference to the product being manufactured in this production order. Links to ProductionPlanningProduct entity for product specifications.',
    example: 'e28fbbae-9bdf-5f6e-afab-10da4848212e',
  })
  productId?: string;

  @ApiProperty({
    type: String,
    description:
      'Estimated date when production is planned to begin. NULL indicates not yet scheduled. Used for capacity planning and resource allocation.',
  })
  estimatedStartDate?: string;

  @ApiProperty({
    type: String,
    description:
      'Estimated date when production is planned to complete. NULL indicates not yet scheduled. Must be after estimatedStartDate when both are set.',
  })
  estimatedEndDate?: string;

  @ApiProperty({
    type: String,
    description:
      'Actual date and time when production started. NULL indicates production has not yet begun. Set when production order transitions to in-progress status.',
  })
  startDate?: string;

  @ApiProperty({
    type: String,
    description:
      'Actual date and time when production completed. NULL indicates production is not yet finished. Must be after startDate when both are set.',
  })
  endDate?: string;

  @ApiProperty({
    type: Number,
    description:
      'Total estimated weight for this production order in the smallest unit (e.g., grams). NULL indicates weight has not been estimated yet. Used for material planning and logistics preparation.',
  })
  totalEstimatedWeight?: number;

  @ApiProperty({
    type: Number,
    description:
      'Actual total weight produced in the smallest unit (e.g., grams). NULL indicates production has not been completed or weighed. Updated upon completion or during production progress tracking.',
  })
  totalWeight?: number;

  @ApiProperty({
    type: Number,
    description:
      'Weight produced during the compacting/granulating processing stage, accumulated across all positions of this order, in the smallest unit (e.g., grams). NULL indicates this processing stage has not yet produced output. Accumulated from position-level events during finish-production, distinct from totalWeight (initial weighing stage).',
  })
  totalProcessedWeight?: number;

  @ApiProperty({
    type: Number,
    description:
      'Total duration of the production process in seconds. NULL indicates not yet calculated or production not started. Calculated as difference between endDate and startDate, accumulated from position-level events. Used for performance analysis and future planning.',
  })
  totalDuration?: number;
}
