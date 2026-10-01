/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationRulesEngineDestinationCodeDto } from '@api/automation/rules-engine-destination-code/index.js';
import { AutomationRulesEngineMailboxDto } from '@api/automation/rules-engine-mailbox/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class AutomationRulesEngineDestinationCodeMailboxDto {
  @ApiProperty({
    type: String,
    description: 'rulesEngineDestinationCodeId [input here api field description]',
    example: 'a1bcf439-7c36-5e75-a9f0-10ac50ca31f3',
  })
  rulesEngineDestinationCodeId: string;

  @ApiProperty({
    type: () => AutomationRulesEngineDestinationCodeDto,
    description: 'AutomationRulesEngineDestinationCode [input here api field description]',
  })
  rulesEngineDestinationCode?: WrapperType<AutomationRulesEngineDestinationCodeDto>;

  @ApiProperty({
    type: String,
    description: 'mailboxId [input here api field description]',
    example: '5bcf93ee-3887-57ac-8ed4-5c918a23ae52',
  })
  mailboxId: string;

  @ApiProperty({
    type: () => AutomationRulesEngineMailboxDto,
    description: 'AutomationRulesEngineMailbox [input here api field description]',
  })
  mailbox?: WrapperType<AutomationRulesEngineMailboxDto>;
}
