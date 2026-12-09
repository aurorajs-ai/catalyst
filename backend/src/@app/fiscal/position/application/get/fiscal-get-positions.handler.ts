/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPosition } from '@api/graphql.js';
import { FiscalGetPositionsService } from '@app/fiscal/position/application/get/fiscal-get-positions.service.js';
import { FiscalPositionFieldSchema } from '@app/fiscal/position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalGetPositionsHandler {
  constructor(private readonly getService: FiscalGetPositionsService) {}

  @Format(FiscalPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalPosition[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
