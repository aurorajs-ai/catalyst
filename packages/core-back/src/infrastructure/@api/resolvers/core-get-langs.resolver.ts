import { Query, Resolver } from '@nestjs/graphql';
import { CoreGetLangsHandler } from '../handlers/index.js';

@Resolver()
export class CoreGetLangsResolver {
  constructor(private readonly handler: CoreGetLangsHandler) {}

  @Query('coreGetLangs')
  async main() {
    return await this.handler.main();
  }
}
