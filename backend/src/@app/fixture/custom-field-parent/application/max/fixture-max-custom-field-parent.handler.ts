/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureMaxCustomFieldParentService } from '@app/fixture/custom-field-parent/application/max/fixture-max-custom-field-parent.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureMaxCustomFieldParentHandler {
  constructor(private readonly maxService: FixtureMaxCustomFieldParentService) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.maxService.main(column, queryStatement, constraint, handlerMeta);
  }
}
