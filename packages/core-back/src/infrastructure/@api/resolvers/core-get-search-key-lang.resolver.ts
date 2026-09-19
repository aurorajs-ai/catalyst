import { Query, Resolver } from '@nestjs/graphql';
import { CoreGetSearchKeyLangHandler } from '../handlers/index.js';

@Resolver()
export class CoreGetSearchKeyLangResolver {
  constructor(private readonly handler: CoreGetSearchKeyLangHandler) {}

  @Query('coreGetSearchKeyLang')
  main() {
    return this.handler.main();
  }
}
