import { IamModule } from '@api/iam/iam.module';
import { OAuthModule } from '@api/o-auth/o-auth.module';
import { ACCOUNT_LOADER, CREDENTIAL_VERIFIER } from '@aurora/modules/authentication/domain/ports';
import { IAM_BOUNDED_CONTEXT_SEEDER } from '@bridges/iam/bounded-context/ports/iam-bounded-context-seeder.token';
import { IAM_CLIENT_READER } from '@bridges/iam/client/ports/iam-client-reader.token';
import { IAM_PERMISSION_SEEDER } from '@bridges/iam/permission/ports/iam-permission-seeder.token';
import { Global, Module } from '@nestjs/common';
import { accountLoaderBridge } from './providers/account-loader.bridge';
import { credentialVerifierBridge } from './providers/credential-verifier.bridge';
import { iamBoundedContextSeederBridge } from './providers/iam-bounded-context-seeder.bridge';
import { iamClientReaderBridge } from './providers/iam-client-reader.bridge';
import { iamPermissionSeederBridge } from './providers/iam-permission-seeder.bridge';

/**
 * Composition root for cross-bounded-context dependencies (zero-leak variant).
 *
 * Imports the supplier modules where the cross-BC adapters live (registered in their
 * own @app/<supplier-bc>/<module>/cross-bc/ folders and exported from each supplier module).
 * Registers ONLY the bridge entries — the provider mappings that bind port tokens to the
 * adapter instances via `useExisting`. The adapters themselves are NOT providers of this
 * module; they are imported transitively through the supplier modules.
 *
 * Consumers inject ports via `@Inject(<TOKEN>)` without their own NestJS module importing
 * the supplier module — this stays true under the zero-leak variant.
 *
 * See `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` for the full pattern,
 * including the "Alternative pattern: zero-leak" section that documents the trade-offs
 * vs. the canonical (curated-export) variant.
 */
@Global()
@Module({
  imports: [OAuthModule, IamModule],
  providers: [
    iamClientReaderBridge,
    credentialVerifierBridge,
    accountLoaderBridge,
    iamBoundedContextSeederBridge,
    iamPermissionSeederBridge,
  ],
  exports: [
    IAM_CLIENT_READER,
    CREDENTIAL_VERIFIER,
    ACCOUNT_LOADER,
    IAM_BOUNDED_CONTEXT_SEEDER,
    IAM_PERMISSION_SEEDER,
  ],
})
export class BridgesModule {}
