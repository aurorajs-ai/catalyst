/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import { AuditingDataChange } from '@api/graphql.js';
import { AuditingFindDataChangeByIdService } from '@app/auditing/data-change/application/find/auditing-find-data-change-by-id.service.js';
import { AuditingDataChangeFieldSchema } from '@app/auditing/data-change/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AuditingFindDataChangeByIdHandler {
  constructor(private readonly findByIdService: AuditingFindDataChangeByIdService) {}

  @Format(AuditingDataChangeFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AuditingDataChange> {
    const dataChange = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!dataChange) {
      throw new NotFoundException(`AuditingDataChange with id: ${id}, not found`);
    }

    return dataChange;
  }
}
