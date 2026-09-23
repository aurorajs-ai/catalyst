/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-child.aurora.yaml
 */
import { FixtureSumCustomFieldChildService } from '@app/fixture/custom-field-child/application/sum/fixture-sum-custom-field-child.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureSumCustomFieldChildHandler {
  constructor(private readonly sumService: FixtureSumCustomFieldChildService) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.sumService.main(column, queryStatement, constraint, handlerMeta);
  }
}
