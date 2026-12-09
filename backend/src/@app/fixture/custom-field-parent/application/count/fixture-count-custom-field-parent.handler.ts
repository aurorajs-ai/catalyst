/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCountCustomFieldParentService } from '@app/fixture/custom-field-parent/application/count/fixture-count-custom-field-parent.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureCountCustomFieldParentHandler {
  constructor(private readonly countService: FixtureCountCustomFieldParentService) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.countService.main(queryStatement, constraint, handlerMeta);
  }
}
