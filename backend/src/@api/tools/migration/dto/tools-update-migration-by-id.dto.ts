/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsUpdateMigrationByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the migration record. UUID v4 format, generated automatically on creation. Primary key for the migrations table.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the migration. Typically follows a convention like "create_users_table" or "add_email_to_customers". Maximum 128 characters. Must be descriptive of the migration\'s purpose.',
  })
  name?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates if this migration is currently active in the system. FALSE by default. When TRUE, the migration is eligible for execution. Use to temporarily disable problematic migrations without deletion.',
  })
  isActive?: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'Tracks whether the migration has been successfully executed. FALSE by default. Set to TRUE after successful execution. Used to prevent duplicate migrations and track deployment state.',
  })
  isExecuted?: boolean;

  @ApiProperty({
    type: Number,
    description:
      'Display and execution order. Lower numbers execute first. NULL allowed for migrations without specific ordering requirements. Unsigned to prevent negative values. Useful for controlling migration sequence beyond version.',
  })
  executionOrder?: number;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the migration was executed. NULL indicates not yet executed. Automatically set when isExecuted changes to TRUE. Used for audit trail and execution history.',
  })
  executedAt?: string;
}
