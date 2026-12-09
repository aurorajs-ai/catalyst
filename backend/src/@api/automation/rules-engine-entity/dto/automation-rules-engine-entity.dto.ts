/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationRulesEngineEntityDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the rules-engine entity. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all entity records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Aggregate name of the consuming entity (for example "FixtureStatefulItem"), the same string as the entity\'s state machine when it has one. Unique: a consuming entity registers once, and the evaluator resolves the entity by this value. Written only by the consumer\'s registration and fixed at creation (createOnly).',
  })
  entityType: string;

  @ApiProperty({
    type: String,
    description:
      "Human-readable name of the entity shown in the admin screens. Seeded by the consumer's registration and freely editable afterwards: once the row exists the registration never overwrites it.",
  })
  label: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the entity was created. Automatically set by the system. Part of the audit trail.',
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
