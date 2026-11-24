/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPositionDto } from '@api/fiscal/position/index.js';
import { FiscalFindPositionHandler } from '@app/fiscal/position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] position')
@Controller('fiscal/position/find')
@Auth('fiscal.position.get')
export class FiscalFindPositionController {
  constructor(private readonly handler: FiscalFindPositionHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find position according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: FiscalPositionDto,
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
