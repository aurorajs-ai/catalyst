/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-1.module.yaml
 */
import {
  CommonAdministrativeAreaLevel1Dto,
  CommonUpdateAdministrativeAreaLevel1ByIdDto,
} from '@api/common/administrative-area-level-1/index.js';
import { CommonUpdateAdministrativeAreaLevel1ByIdHandler } from '@app/common/administrative-area-level-1/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[common] administrative-area-level-1')
@Controller('common/administrative-area-level-1/update')
@Auth('common.administrativeAreaLevel1.update')
export class CommonUpdateAdministrativeAreaLevel1ByIdController {
  constructor(private readonly handler: CommonUpdateAdministrativeAreaLevel1ByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update administrative-area-level-1 by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: CommonAdministrativeAreaLevel1Dto,
  })
  async main(
    @Body() payload: CommonUpdateAdministrativeAreaLevel1ByIdDto,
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
