/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import {
  GapFinderInvestmentIdeaDto,
  GapFinderUpdateInvestmentIdeaByIdDto,
} from '@api/gap-finder/investment-idea';
import { GapFinderUpdateInvestmentIdeaByIdHandler } from '@app/gap-finder/investment-idea';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] investment-idea')
@Controller('gap-finder/investment-idea/update')
@Auth('gapFinder.investmentIdea.update')
export class GapFinderUpdateInvestmentIdeaByIdController {
  constructor(private readonly handler: GapFinderUpdateInvestmentIdeaByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update investment-idea by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderInvestmentIdeaDto,
  })
  async main(
    @Body() payload: GapFinderUpdateInvestmentIdeaByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
