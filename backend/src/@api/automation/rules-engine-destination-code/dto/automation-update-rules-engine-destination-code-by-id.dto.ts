/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationUpdateRulesEngineDestinationCodeByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the destination code. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Business identifier of the destination, unique. Resolved by exact text match (the same rule as the EQUALS operator), so an item field holding "1" resolves the destination coded "1" and no other.',
  })
  code?: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the destination shown in the admin screens and handed to actions in the destination snapshot.',
  })
  name?: string;

  @ApiProperty({
    type: [String],
    description:
      'Many-to-many relationship defining the mailboxes that receive what is sent to this destination code. Managed through the automation_rules_engine_destination_code_mailbox pivot table. A mailbox deleted from its own screen leaves an orphan pivot row that resolves to nothing. NULL or empty means the destination has no recipients.',
  })
  mailboxIds?: string[];
}
