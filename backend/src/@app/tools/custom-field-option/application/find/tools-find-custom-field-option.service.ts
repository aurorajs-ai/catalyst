/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import { ToolsCustomFieldOption } from '@api/graphql.js';
import { ToolsDrizzleCustomFieldOptionRepository } from '@app/tools/custom-field-option/infrastructure/drizzle/tools-drizzle-custom-field-option.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindCustomFieldOptionService {
  constructor(private readonly repository: ToolsDrizzleCustomFieldOptionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldOption> {
    const customFieldOption = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return customFieldOption;
  }
}
