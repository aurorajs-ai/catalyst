/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsMigrationDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the migration record. UUID v4 format, generated automatically on creation. Primary key for the migrations table.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier for ordering and quick lookups. Unique across all migrations. Used for sorting migrations chronologically by creation order.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the migration. Typically follows a convention like "create_users_table" or "add_email_to_customers". Maximum 128 characters. Must be descriptive of the migration\'s purpose.',
  })
  name: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates if this migration is currently active in the system. FALSE by default. When TRUE, the migration is eligible for execution. Use to temporarily disable problematic migrations without deletion.',
  })
  isActive: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'Tracks whether the migration has been successfully executed. FALSE by default. Set to TRUE after successful execution. Used to prevent duplicate migrations and track deployment state.',
  })
  isExecuted: boolean;

  @ApiProperty({
    type: String,
    description:
      'SQL or script content for applying the migration (forward). NULL if not yet defined. Contains the commands to upgrade the database schema or data. Unlimited length for complex migrations. Seeder-only: not writable via the CRUD API (security hardening SR-1.1).',
  })
  upScript?: string;

  @ApiProperty({
    type: String,
    description:
      'SQL or script content for reverting the migration (rollback). NULL if not yet defined. Contains the commands to rollback changes made by upScript. Essential for safe migration rollbacks. Seeder-only: not writable via the CRUD API (security hardening SR-1.1).',
  })
  downScript?: string;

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

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the migration record was created. NULL allowed. Standard audit field for tracking when the migration was registered in the system.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update to the migration record. NULL allowed. Standard audit field for tracking modifications to migration metadata.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means active record. When set, migration is excluded from normal queries but preserved for audit trail. Enables safe deletion with recovery capability.',
  })
  deletedAt?: string;
}
