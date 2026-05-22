import { OAuthModule } from '@api/o-auth/o-auth.module';
import { IAM_CLIENT_READER } from '@bridges/iam/client/ports/iam-client-reader.token';
import { OAuthClientReaderAdapter } from '@bridges/o-auth/client/adapters/o-auth-client-reader.adapter';
import { Global, Module } from '@nestjs/common';
import { iamClientReaderBridge } from './iam-client-reader.bridge';

/**
 * Composition root for cross-bounded-context dependencies.
 *
 * Imports the supplier modules whose adapters live here, registers the adapters
 * and the bridge entries that bind ports to implementations, and exports ONLY
 * the port tokens (Symbols). Consumers inject ports via `@Inject(<TOKEN>)`
 * without their own NestJS module importing the supplier module.
 *
 * See `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` for the full pattern.
 */
@Global()
@Module({
  imports: [OAuthModule],
  providers: [OAuthClientReaderAdapter, iamClientReaderBridge],
  exports: [IAM_CLIENT_READER],
})
export class BridgesModule {}
