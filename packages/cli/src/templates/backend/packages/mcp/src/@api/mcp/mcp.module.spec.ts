import {
  AudienceConfinementService,
  AuthenticationModule,
  BROWSER_SESSION_RESOLVER,
} from '@aurora/modules/authentication/index.js';
import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { McpModule } from './mcp.module.js';

// The real AuthenticationModule needs the cache, the account loader and key files: out of scope for
// a wiring spec. The stub exports the one provider McpModule consumes from it.
@Module({ providers: [AudienceConfinementService], exports: [AudienceConfinementService] })
class AuthenticationModuleStub {}

// The application binds the session port in the @Global() BridgesModule; the guard needs it.
@Global()
@Module({
  providers: [{ provide: BROWSER_SESSION_RESOLVER, useValue: {} }],
  exports: [BROWSER_SESSION_RESOLVER],
})
class BrowserSessionBindingStub {}

const boot = (env: Record<string, string>) =>
  Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({ ignoreEnvFile: true, isGlobal: true, load: [() => env] }),
      BrowserSessionBindingStub,
      McpModule,
    ],
  })
    .overrideModule(AuthenticationModule)
    .useModule(AuthenticationModuleStub)
    .compile();

describe('McpModule boot', () => {
  it('fails naming MCP_RESOURCE_URL and OAUTH_STRATEGY when declared under another strategy', async () => {
    await expect(
      boot({ MCP_RESOURCE_URL: 'https://erp.example/mcp', OAUTH_STRATEGY: 'aurora-hub' }),
    ).rejects.toThrow(/MCP_RESOURCE_URL.*OAUTH_STRATEGY/s);
  });

  it('boots when declared under local-provider', async () => {
    const moduleRef = await boot({
      MCP_RESOURCE_URL: 'https://erp.example/mcp',
      OAUTH_STRATEGY: 'local-provider',
    });

    await moduleRef.close();
  });

  it('boots when the resource is not declared', async () => {
    const moduleRef = await boot({ OAUTH_STRATEGY: 'aurora-hub' });

    await moduleRef.close();
  });
});
