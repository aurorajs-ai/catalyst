/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import {
  CommonAdministrativeAreaLevel2Dto,
  CommonUpdateAdministrativeAreaLevel2ByIdDto,
} from '@api/common/administrative-area-level-2/index.js';
import { CommonUpdateAdministrativeAreaLevel2ByIdHandler } from '@app/common/administrative-area-level-2/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[common] administrative-area-level-2')
@Controller('common/administrative-area-level-2/update')
@Auth('common.administrativeAreaLevel2.update')
export class CommonUpdateAdministrativeAreaLevel2ByIdController {
  constructor(private readonly handler: CommonUpdateAdministrativeAreaLevel2ByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update administrative-area-level-2 by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: CommonAdministrativeAreaLevel2Dto,
  })
  async main(
    @Body() payload: CommonUpdateAdministrativeAreaLevel2ByIdDto,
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
