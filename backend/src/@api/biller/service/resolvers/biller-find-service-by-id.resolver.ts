/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerService } from '@api/graphql';
import { BillerFindServiceByIdHandler } from '@app/biller/service';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.service.get')
export class BillerFindServiceByIdResolver {
  constructor(private readonly handler: BillerFindServiceByIdHandler) {}

  @Query('billerFindServiceById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerService> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
