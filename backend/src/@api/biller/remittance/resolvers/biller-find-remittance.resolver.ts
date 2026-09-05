/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittance } from '@api/graphql';
import { BillerFindRemittanceHandler } from '@app/biller/remittance';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.remittance.get')
export class BillerFindRemittanceResolver {
  constructor(private readonly handler: BillerFindRemittanceHandler) {}

  @Query('billerFindRemittance')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerRemittance> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
