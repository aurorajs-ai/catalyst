/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPaginatePartnerReplicasHandler } from '@app/partner/partner-replica';
import { Auth } from '@aurora/decorators';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[partner] partner-replica')
@Controller('partner/partner-replicas/paginate')
@Auth('partner.partnerReplica.get')
export class PartnerPaginatePartnerReplicasController {
  constructor(private readonly handler: PartnerPaginatePartnerReplicasHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate partner-replicas' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: QueryStatement })
  @ApiQuery({ name: 'constraint', type: QueryStatement })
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
