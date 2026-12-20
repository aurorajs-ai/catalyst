/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import { ToolsDrizzleCustomFieldGroupRepository } from '@app/tools/custom-field-group/infrastructure/drizzle/tools-drizzle-custom-field-group.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsDeleteCustomFieldGroupByIdService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldGroupRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const customFieldGroup = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!customFieldGroup) throw new NotFoundException('ToolsCustomFieldGroup not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
