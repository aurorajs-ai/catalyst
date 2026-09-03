/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransit } from '@api/graphql';
import { BillerDeleteTransitByIdHandler } from '@app/biller/transit';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.transit.delete')
export class BillerDeleteTransitByIdResolver {
  constructor(private readonly handler: BillerDeleteTransitByIdHandler) {}

  @Mutation('billerDeleteTransitById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerTransit> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
