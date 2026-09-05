/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittance } from '@api/graphql';
import { BillerFindRemittanceByIdHandler } from '@app/biller/remittance';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.remittance.get')
export class BillerFindRemittanceByIdResolver {
  constructor(private readonly handler: BillerFindRemittanceByIdHandler) {}

  @Query('billerFindRemittanceById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerRemittance> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
