/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderInvestmentIdeaDto } from '@api/gap-finder/investment-idea';
import { GapFinderDeleteInvestmentIdeaByIdHandler } from '@app/gap-finder/investment-idea';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] investment-idea')
@Controller('gap-finder/investment-idea/delete')
@Auth('gapFinder.investmentIdea.delete')
export class GapFinderDeleteInvestmentIdeaByIdController {
  constructor(private readonly handler: GapFinderDeleteInvestmentIdeaByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete investment-idea by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderInvestmentIdeaDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
