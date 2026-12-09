/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import { ToolsUpdateCustomFieldOptionByIdInput } from '@api/graphql.js';
import { ToolsDrizzleCustomFieldOptionRepository } from '@app/tools/custom-field-option/infrastructure/drizzle/tools-drizzle-custom-field-option.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsUpdateCustomFieldOptionByIdService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldOptionRepository) {}

  async main(
    payload: ToolsUpdateCustomFieldOptionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
