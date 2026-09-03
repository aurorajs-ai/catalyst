/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerCharge } from '@api/graphql';
import { BillerGetChargesHandler } from '@app/biller/charge';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.charge.get')
export class BillerGetChargesResolver {
  constructor(private readonly handler: BillerGetChargesHandler) {}

  @Query('billerGetCharges')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerCharge[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
