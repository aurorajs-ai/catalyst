/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationStateMachineMachineDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the state machine. UUID v4 format, generated automatically on creation. Referenced by categories, states, transitions and history rows.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all state machine records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Aggregate name of the consuming entity this machine drives (for example "FixtureStatefulItem"). Together with field it is unique: an entity has at most one machine per state field, and the registrar, the reader and the transition port resolve the machine by the pair. Written only by the consumer\'s registration and fixed at creation (createOnly).',
  })
  entityType: string;

  @ApiProperty({
    type: String,
    description:
      'Name of the consuming entity\'s column that stores the state of this machine (for example "stateId"). The consumer always declares it: the framework infers no default. Together with entityType it identifies the machine, so one entity can hold several machines, one per field, and a transition in one never changes another. Written only by the consumer\'s registration and fixed at creation (createOnly).',
  })
  field: string;

  @ApiProperty({
    type: String,
    description:
      "Human-readable name of the machine shown in the admin screens. Seeded by the consumer's registration and freely editable afterwards: once the row exists the registration never overwrites it.",
  })
  label: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the machine was registered. Automatically set by the system. Part of the audit trail.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update. Automatically updated by the system on each modification. Part of the audit trail.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Legacy soft delete timestamp kept for schema consistency. Deletes in this platform are physical and no code reads or writes this column.',
  })
  deletedAt?: string;
}
