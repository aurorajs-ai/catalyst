/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationRulesEngineDestinationCodeDto } from '@api/automation/rules-engine-destination-code/index.js';
import { AutomationDeleteRulesEngineDestinationCodesHandler } from '@app/automation/rules-engine-destination-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-destination-code')
@Controller('automation/rules-engine-destination-codes/delete')
@Auth('automation.rulesEngineDestinationCode.delete')
export class AutomationDeleteRulesEngineDestinationCodesController {
  constructor(private readonly handler: AutomationDeleteRulesEngineDestinationCodesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete rules-engine-destination-codes in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [AutomationRulesEngineDestinationCodeDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
