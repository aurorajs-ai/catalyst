/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { ProductionPlanningProductionOrderPositionStatusEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningUpdateProductionOrderPositionByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the production order position. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Reference to the parent production order header. Links this position to its parent order, enabling hierarchical tracking of production batches.',
    example: '35fb65d6-8bb0-51ac-b78b-323de64b539b',
  })
  productionOrderHeaderId?: string;

  @ApiProperty({
    enum: ProductionPlanningProductionOrderPositionStatusEnum,
    description:
      'Current workflow status of the production order position. PENDING: Initial state, awaiting resource allocation. IN_PROGRESS: Currently being manufactured. ON_HOLD: Temporarily paused due to issues or resource constraints. DONE: Production completed for this batch. Note: Position status is a subset of header status; provisioning and cancellation are managed at parent order level.',
  })
  status?: ProductionPlanningProductionOrderPositionStatusEnum;

  @ApiProperty({
    type: String,
    description:
      'Batch or lot number assigned to this production position. Used for traceability, quality control, and regulatory compliance. NULL indicates batch not yet assigned.',
  })
  batch?: string;

  @ApiProperty({
    type: Array,
    description:
      'Array of rooms are assigned to this production order position. A position can use multiple rooms during production (e.g., mixing in one room, packaging in another). NULL or empty indicates no rooms assigned yet. Used for tracking resource allocation and production flow across facilities.',
  })
  roomIds?: string[];

  @ApiProperty({
    type: Object,
    description:
      'Equipments pieces are assigned to this production order position. A position can use multiple equipment items during production (e.g., mixer, dryer, packaging machine). NULL or empty indicates no equipment assigned yet. Used for tracking resource allocation, scheduling, and production capacity planning.Snapshot del momento de asignación: la lista de `equipmentProcesses` se copia desde `equipment.processes` al asignar el equipo al position y NO se sincroniza automáticamente si los procesos del `equipment` cambian después. Para refrescar el snapshot, reasignar el equipo al position.Shape del JSON (TypeScript):```tstype PositionEquipments = Array<{ equipmentId: string; equipmentName: string; equipmentFormatId: string | null; equipmentFormatName: string | null; equipmentProcesses: Array<{ id: string; name: string; rowId: number; isWeightRequired: boolean; isEquipmentRequired: boolean; }>;}>;```',
  })
  equipments?: any;

  @ApiProperty({
    type: String,
    description:
      'Actual date when production started for this specific position/batch. NULL indicates production has not yet begun. Set when position transitions to in-progress status.',
  })
  startDate?: string;

  @ApiProperty({
    type: String,
    description:
      'Actual date when production completed for this specific position/batch. NULL indicates production is not yet finished. Must be after startDate when both are set.',
  })
  endDate?: string;

  @ApiProperty({
    type: Number,
    description:
      'Total estimated weight for this position in the smallest unit (e.g., grams). NULL indicates weight has not been estimated yet. Used for material planning specific to this batch.',
  })
  totalEstimatedWeight?: number;

  @ApiProperty({
    type: Number,
    description:
      'Actual total weight produced for this position in the smallest unit (e.g., grams). NULL indicates production has not been completed or weighed. Updated upon completion or during production progress tracking.',
  })
  totalWeight?: number;

  @ApiProperty({
    type: Number,
    description:
      'Total weight processed in kilograms for this position. NULL indicates processing has not been completed or measured. Used for calculating processing efficiency and yield rates.',
  })
  totalKilosProcessed?: number;

  @ApiProperty({
    type: Number,
    description:
      'Total duration of the production process for this position in seconds. NULL indicates not yet calculated or production not started. Calculated as difference between endAt and startAt at finalize time, accumulated across events. Used for performance analysis and future batch planning.',
  })
  totalDuration?: number;

  @ApiProperty({
    type: [String],
    description:
      'Many-to-many relationship with IAM accounts representing operators assigned to this production order position. Each position can have multiple operators working on it, and each operator can be assigned to multiple positions. Used for workforce management, shift tracking, and production responsibility assignment.',
  })
  accountIds?: string[];
}
