/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerServiceDto } from '@api/biller/service';
import { BillerFindServiceHandler } from '@app/biller/service';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] service')
@Controller('biller/service/find')
@Auth('biller.service.get')
export class BillerFindServiceController {
  constructor(private readonly handler: BillerFindServiceHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find service according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BillerServiceDto,
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
