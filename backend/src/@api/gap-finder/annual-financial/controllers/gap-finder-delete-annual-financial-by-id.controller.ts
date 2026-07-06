/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancialDto } from '@api/gap-finder/annual-financial';
import { GapFinderDeleteAnnualFinancialByIdHandler } from '@app/gap-finder/annual-financial';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] annual-financial')
@Controller('gap-finder/annual-financial/delete')
@Auth('gapFinder.annualFinancial.delete')
export class GapFinderDeleteAnnualFinancialByIdController {
  constructor(private readonly handler: GapFinderDeleteAnnualFinancialByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete annual-financial by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderAnnualFinancialDto,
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
