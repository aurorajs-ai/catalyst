/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalCreatePositionInput, FiscalPosition } from '@api/graphql.js';
import { FiscalCreatePositionHandler } from '@app/fiscal/position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.position.create')
export class FiscalCreatePositionResolver {
  constructor(private readonly handler: FiscalCreatePositionHandler) {}

  @Mutation('fiscalCreatePosition')
  async main(
    @Args('payload') payload: FiscalCreatePositionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FiscalPosition> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
