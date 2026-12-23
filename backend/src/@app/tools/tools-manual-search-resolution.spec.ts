import { AuthenticationJwtGuard } from '@aurora/modules/authentication/infrastructure/guards/index.js';
import { ManualModule, ManualSearchHandler } from '@aurora/modules/manual/index.js';
import { Inject, Injectable, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';

// A stand-in for the voice turn: a provider of a module outside `manual` that injects the manual
// search. It resolves only while `ManualModule` exports `ManualSearchHandler`, and it reaches the
// manual through its own barrel, never the `@aurora/modules` root barrel (HR-MODGRAPH-001).
@Injectable()
class SearchConsumer {
  constructor(@Inject(ManualSearchHandler) readonly search: ManualSearchHandler) {}
}

// The manual resolvers carry the auth guards, which read `ConfigService` (global in the app).
@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }), ManualModule],
  providers: [SearchConsumer],
})
class ConsumerModule {}

describe('ManualModule export for the tools module', () => {
  it('lets a provider of another module inject ManualSearchHandler', async () => {
    const moduleRef = await Test.createTestingModule({ imports: [ConsumerModule] })
      // Its dependencies are global in the app, and resolution is all that this spec tests.
      .overrideGuard(AuthenticationJwtGuard)
      .useValue({ canActivate: () => true })
      .compile();

    expect(moduleRef.get(SearchConsumer).search).toBeInstanceOf(ManualSearchHandler);

    await moduleRef.close();
  });
});
