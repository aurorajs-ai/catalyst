import { Query, Resolver } from '@nestjs/graphql';
import { CoreGetFallbackLangHandler } from '../handlers/index.js';

@Resolver()
export class CoreGetFallbackLangResolver {
  constructor(private readonly handler: CoreGetFallbackLangHandler) {}

  @Query('coreGetFallbackLang')
  main() {
    return this.handler.main();
  }
}
