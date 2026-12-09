/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import {
  CommonAdministrativeAreaLevel3Dto,
  CommonUpdateAdministrativeAreaLevel3ByIdDto,
} from '@api/common/administrative-area-level-3/index.js';
import { CommonUpdateAdministrativeAreaLevel3ByIdHandler } from '@app/common/administrative-area-level-3/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[common] administrative-area-level-3')
@Controller('common/administrative-area-level-3/update')
@Auth('common.administrativeAreaLevel3.update')
export class CommonUpdateAdministrativeAreaLevel3ByIdController {
  constructor(private readonly handler: CommonUpdateAdministrativeAreaLevel3ByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update administrative-area-level-3 by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: CommonAdministrativeAreaLevel3Dto,
  })
  async main(
    @Body() payload: CommonUpdateAdministrativeAreaLevel3ByIdDto,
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
