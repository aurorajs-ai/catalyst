/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationRulesEngineMailboxDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the mailbox. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all mailbox records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the mailbox owner or team shown in the admin screens and in the destination snapshot handed to actions.',
  })
  name: string;

  @ApiProperty({
    type: String,
    description:
      'Email address of the mailbox. Unique: one row per address, so a destination code can never list the same address twice through two rows.',
  })
  email: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the mailbox was created. Automatically set by the system. Part of the audit trail.',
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
