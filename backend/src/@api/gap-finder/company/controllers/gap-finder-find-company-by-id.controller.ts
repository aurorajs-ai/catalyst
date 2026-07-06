/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompanyDto } from '@api/gap-finder/company';
import { GapFinderFindCompanyByIdHandler } from '@app/gap-finder/company';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] company')
@Controller('gap-finder/company/find')
@Auth('gapFinder.company.get')
export class GapFinderFindCompanyByIdController {
  constructor(private readonly handler: GapFinderFindCompanyByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find company by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderCompanyDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
