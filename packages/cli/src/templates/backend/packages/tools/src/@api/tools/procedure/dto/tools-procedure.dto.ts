/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsProcedureTypeEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsProcedureDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the procedure. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incremented numeric identifier. Used for sorting and quick lookups. Guaranteed to be sequential and unique.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Name of the stored procedure, function, or trigger. Must match the actual database object name for proper tracking. Example: calculate_order_total or trigger_audit_log.',
  })
  name: string;

  @ApiProperty({
    enum: ToolsProcedureTypeEnum,
    description:
      'Type of database object. FUNCTION: Returns a value and can be used in SELECT statements. PROCEDURE: Executes actions without returning a value. TRIGGER: Automatically fires on table events (INSERT/UPDATE/DELETE).',
  })
  type: ToolsProcedureTypeEnum;

  @ApiProperty({
    type: Number,
    description:
      'Per-procedure correlative revision number (1,2,3…), not semver; the highest version is the desired deployed state.',
  })
  version: number;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates if this procedure version is currently active in the database. Only one version per procedure name should be active.',
  })
  isActive: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates if the upScript has been executed against the database. Set automatically by the run-scripts API endpoint.',
  })
  isExecuted: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates if the procedure was modified after initial execution. Detected via hash comparison. Used to trigger re-deployment.',
  })
  isUpdated: boolean;

  @ApiProperty({
    type: String,
    description:
      'SQL script to create or update the stored procedure/function/trigger. Contains the full CREATE OR REPLACE statement. Executed when deploying the procedure. Seeder-only: not writable via the CRUD API (security hardening SR-1.1).',
  })
  upScript?: string;

  @ApiProperty({
    type: String,
    description:
      'SQL script to remove or revert the stored procedure/function/trigger. Typically a DROP statement. Used for rollback scenarios. Seeder-only: not writable via the CRUD API (security hardening SR-1.1).',
  })
  downScript?: string;

  @ApiProperty({
    type: Number,
    description:
      'Execution order within the same version. Lower numbers execute first. Used when multiple procedures have dependencies.',
  })
  sort?: number;

  @ApiProperty({
    type: String,
    description:
      'SHA-256 hash of the upScript content. Used to detect changes between local script and deployed version. Triggers isUpdated flag when mismatch detected.',
  })
  hash?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the upScript was successfully executed. Automatically set by the run-scripts endpoint.',
  })
  executedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of last hash verification against deployed database object. Updated by check-script endpoint.',
  })
  checkedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when this procedure record was created in the system.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when this procedure record was last modified. Automatically updated on any field change.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. When set, the procedure is marked for removal but kept for audit trail.',
  })
  deletedAt?: string;
}
