/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ToolsPaginateProceduresService } from '@app/tools/procedure/application/paginate/tools-paginate-procedures.service';
import { ToolsProcedureFieldSchema } from '@app/tools/procedure/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateProceduresHandler {
  constructor(private readonly paginateService: ToolsPaginateProceduresService) {}

  @Format(ToolsProcedureFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
