/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittance } from '@api/graphql';
import { BillerGetRemittancesHandler } from '@app/biller/remittance';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.remittance.get')
export class BillerGetRemittancesResolver {
  constructor(private readonly handler: BillerGetRemittancesHandler) {}

  @Query('billerGetRemittances')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerRemittance[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
