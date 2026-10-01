/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationRulesEngineMailboxDto } from '@api/automation/rules-engine-mailbox/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class AutomationRulesEngineDestinationCodeDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the destination code. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all destination code records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Business identifier of the destination, unique. Resolved by exact text match (the same rule as the EQUALS operator), so an item field holding "1" resolves the destination coded "1" and no other.',
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the destination shown in the admin screens and handed to actions in the destination snapshot.',
  })
  name: string;

  @ApiProperty({
    type: () => [AutomationRulesEngineMailboxDto],
    description:
      'Many-to-many relationship defining the mailboxes that receive what is sent to this destination code. Managed through the automation_rules_engine_destination_code_mailbox pivot table. A mailbox deleted from its own screen leaves an orphan pivot row that resolves to nothing. NULL or empty means the destination has no recipients.',
  })
  mailboxes?: WrapperType<AutomationRulesEngineMailboxDto>[];

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the destination code was created. Automatically set by the system. Part of the audit trail.',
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
