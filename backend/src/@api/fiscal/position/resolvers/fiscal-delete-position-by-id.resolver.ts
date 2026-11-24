/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPosition } from '@api/graphql.js';
import { FiscalDeletePositionByIdHandler } from '@app/fiscal/position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.position.delete')
export class FiscalDeletePositionByIdResolver {
  constructor(private readonly handler: FiscalDeletePositionByIdHandler) {}

  @Mutation('fiscalDeletePositionById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FiscalPosition> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
