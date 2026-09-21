/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-child.aurora.yaml
 */
import { FixtureCustomFieldChild } from '@api/graphql.js';
import { FixtureGetCustomFieldChildrenService } from '@app/fixture/custom-field-child/application/get/fixture-get-custom-field-children.service.js';
import { FixtureCustomFieldChildFieldSchema } from '@app/fixture/custom-field-child/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureGetCustomFieldChildrenHandler {
  constructor(private readonly getService: FixtureGetCustomFieldChildrenService) {}

  @Format(FixtureCustomFieldChildFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldChild[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
