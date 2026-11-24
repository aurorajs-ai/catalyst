/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalCreatePositionDto, FiscalPositionDto } from '@api/fiscal/position/index.js';
import { FiscalCreatePositionHandler } from '@app/fiscal/position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] position')
@Controller('fiscal/position/create')
@Auth('fiscal.position.create')
export class FiscalCreatePositionController {
  constructor(private readonly handler: FiscalCreatePositionHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create position' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: FiscalPositionDto,
  })
  async main(
    @Body() payload: FiscalCreatePositionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
