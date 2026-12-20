/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import { ToolsDrizzleCustomFieldOptionRepository } from '@app/tools/custom-field-option/infrastructure/drizzle/tools-drizzle-custom-field-option.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsDeleteCustomFieldOptionByIdService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldOptionRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const customFieldOption = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!customFieldOption) throw new NotFoundException('ToolsCustomFieldOption not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
