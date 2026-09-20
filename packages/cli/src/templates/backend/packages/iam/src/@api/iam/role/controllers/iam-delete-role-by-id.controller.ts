/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { IamRoleDto } from '@api/iam/role/index.js';
import { IamDeleteRoleByIdHandler } from '@app/iam/role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] role')
@Controller('iam/role/delete')
@Auth('iam.role.delete')
export class IamDeleteRoleByIdController {
  constructor(private readonly handler: IamDeleteRoleByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete role by id' })
  @ApiOkResponse({ description: 'The record has been deleted successfully.', type: IamRoleDto })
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
