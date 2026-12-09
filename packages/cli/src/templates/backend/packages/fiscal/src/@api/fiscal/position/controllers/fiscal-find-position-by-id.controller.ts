/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPositionDto } from '@api/fiscal/position/index.js';
import { FiscalFindPositionByIdHandler } from '@app/fiscal/position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] position')
@Controller('fiscal/position/find')
@Auth('fiscal.position.get')
export class FiscalFindPositionByIdController {
  constructor(private readonly handler: FiscalFindPositionByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find position by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: FiscalPositionDto,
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
