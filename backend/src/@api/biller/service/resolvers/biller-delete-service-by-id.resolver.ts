/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerService } from '@api/graphql';
import { BillerDeleteServiceByIdHandler } from '@app/biller/service';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.service.delete')
export class BillerDeleteServiceByIdResolver {
  constructor(private readonly handler: BillerDeleteServiceByIdHandler) {}

  @Mutation('billerDeleteServiceById')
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
