/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { ToolsUpdateCustomFieldOptionByIdInput } from '@api/graphql';
import { ToolsDrizzleCustomFieldOptionRepository } from '@app/tools/custom-field-option';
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
