/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerCharge } from '@api/graphql';
import { BillerFindChargeByIdHandler } from '@app/biller/charge';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.charge.get')
export class BillerFindChargeByIdResolver {
  constructor(private readonly handler: BillerFindChargeByIdHandler) {}

  @Query('billerFindChargeById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerCharge> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
