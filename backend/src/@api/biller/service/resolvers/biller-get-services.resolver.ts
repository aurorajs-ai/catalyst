/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerService } from '@api/graphql';
import { BillerGetServicesHandler } from '@app/biller/service';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.service.get')
export class BillerGetServicesResolver {
  constructor(private readonly handler: BillerGetServicesHandler) {}

  @Query('billerGetServices')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerService[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
