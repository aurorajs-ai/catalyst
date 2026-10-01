/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationUpdateRulesEngineMailboxByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the mailbox. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the mailbox owner or team shown in the admin screens and in the destination snapshot handed to actions.',
  })
  name?: string;

  @ApiProperty({
    type: String,
    description:
      'Email address of the mailbox. Unique: one row per address, so a destination code can never list the same address twice through two rows.',
  })
  email?: string;
}
