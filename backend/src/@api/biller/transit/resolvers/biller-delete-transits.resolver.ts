/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransit } from '@api/graphql';
import { BillerDeleteTransitsHandler } from '@app/biller/transit';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.transit.delete')
export class BillerDeleteTransitsResolver {
  constructor(private readonly handler: BillerDeleteTransitsHandler) {}

  @Mutation('billerDeleteTransits')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerTransit[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
