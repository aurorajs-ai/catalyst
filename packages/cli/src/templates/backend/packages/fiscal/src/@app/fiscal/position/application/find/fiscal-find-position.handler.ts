/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPosition } from '@api/graphql.js';
import { FiscalFindPositionService } from '@app/fiscal/position/application/find/fiscal-find-position.service.js';
import { FiscalPositionFieldSchema } from '@app/fiscal/position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FiscalFindPositionHandler {
  constructor(private readonly findService: FiscalFindPositionService) {}

  @Format(FiscalPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalPosition> {
    const position = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!position) {
      throw new NotFoundException(`FiscalPosition not found`);
    }

    return position;
  }
}
