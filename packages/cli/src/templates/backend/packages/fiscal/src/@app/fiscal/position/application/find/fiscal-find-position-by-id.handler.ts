/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPosition } from '@api/graphql.js';
import { FiscalFindPositionByIdService } from '@app/fiscal/position/application/find/fiscal-find-position-by-id.service.js';
import { FiscalPositionFieldSchema } from '@app/fiscal/position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FiscalFindPositionByIdHandler {
  constructor(private readonly findByIdService: FiscalFindPositionByIdService) {}

  @Format(FiscalPositionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalPosition> {
    const position = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!position) {
      throw new NotFoundException(`FiscalPosition with id: ${id}, not found`);
    }

    return position;
  }
}
