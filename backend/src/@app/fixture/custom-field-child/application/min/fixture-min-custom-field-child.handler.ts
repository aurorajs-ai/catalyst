/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureMinCustomFieldChildService } from '@app/fixture/custom-field-child/application/min/fixture-min-custom-field-child.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureMinCustomFieldChildHandler {
  constructor(private readonly minService: FixtureMinCustomFieldChildService) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.minService.main(column, queryStatement, constraint, handlerMeta);
  }
}
