/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import { ToolsDrizzleCustomFieldOptionRepository } from '@app/tools/custom-field-option/infrastructure/drizzle/tools-drizzle-custom-field-option.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteCustomFieldOptionByIdService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldOptionRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const customFieldOption = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(customFieldOption.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
