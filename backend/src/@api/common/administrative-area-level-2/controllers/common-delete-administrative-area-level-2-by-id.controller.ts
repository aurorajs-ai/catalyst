/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import { CommonAdministrativeAreaLevel2Dto } from '@api/common/administrative-area-level-2/index.js';
import { CommonDeleteAdministrativeAreaLevel2ByIdHandler } from '@app/common/administrative-area-level-2/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[common] administrative-area-level-2')
@Controller('common/administrative-area-level-2/delete')
@Auth('common.administrativeAreaLevel2.delete')
export class CommonDeleteAdministrativeAreaLevel2ByIdController {
  constructor(private readonly handler: CommonDeleteAdministrativeAreaLevel2ByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete administrative-area-level-2 by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: CommonAdministrativeAreaLevel2Dto,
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
