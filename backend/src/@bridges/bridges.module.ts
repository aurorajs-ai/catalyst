import { IamModule } from '@api/iam/iam.module';
import { OAuthModule } from '@api/o-auth/o-auth.module';
import { PartnerModule } from '@api/partner/partner.module';
import { StorageAccountModule } from '@api/storage-account/storage-account.module';
import { ToolsModule } from '@api/tools/tools.module';
import {
  ACCOUNT_CACHE_INVALIDATOR,
  ACCOUNT_LOADER,
  AuthenticationModule,
  CREDENTIAL_VERIFIER,
} from '@aurora/modules';
import { IAM_ACCOUNT_PROVISIONER } from '@bridges/iam/account';
import {
  IAM_BOUNDED_CONTEXT_SEEDER,
  IAM_BOUNDED_CONTEXT_WRITER,
} from '@bridges/iam/bounded-context';
import { IAM_CLIENT_READER } from '@bridges/iam/client';
import { IAM_PERMISSION_SEEDER, IAM_PERMISSION_WRITER } from '@bridges/iam/permission';
import { IAM_TENANT_WRITER } from '@bridges/iam/tenant';
import { OAUTH_APPLICATION_PROVISIONER } from '@bridges/o-auth/application';
import { PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER } from '@bridges/production-planning/operator-account/ports';
import {
  accountCacheInvalidatorBridge,
  accountLoaderBridge,
  businessPartnerProjectorBridge,
  credentialVerifierBridge,
  iamAccountProvisionerBridge,
  iamBoundedContextSeederBridge,
  iamBoundedContextWriterBridge,
  iamClientReaderBridge,
  iamPermissionSeederBridge,
  iamPermissionWriterBridge,
  iamTenantWriterBridge,
  oAuthApplicationProvisionerBridge,
  productionPlanningOperatorAccountReaderBridge,
  storageAccountFileManagerBridge,
  storageAccountSignedUrlBridge,
  toolsCustomFieldDefinitionReaderBridge,
  toolsCustomFieldEntityRegistrarBridge,
  toolsKeyValueConfigBridge,
  toolsKeyValueSeederBridge,
} from '@bridges/providers';
import { SAP_EVENT_PROJECTOR_TOKEN } from '@bridges/sap-integration';
import { STORAGE_ACCOUNT_FILE_MANAGER } from '@bridges/storage-account/file-manager';
import { STORAGE_ACCOUNT_SIGNED_URL } from '@bridges/storage-account/signed-url';
import { TOOLS_CUSTOM_FIELD_DEFINITION_READER } from '@bridges/tools/custom-field';
import { TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR } from '@bridges/tools/custom-field-entity';
import { TOOLS_KEY_VALUE_CONFIG, TOOLS_KEY_VALUE_SEEDER } from '@bridges/tools/key-value';
import { Global, Module } from '@nestjs/common';

/**
 * Composition root for cross-bounded-context dependencies (zero-leak variant).
 *
 * Imports the supplier modules where the cross-BC adapters live (registered in their
 * own @bridges/<supplier-bc>/<module>/adapters/ folders and exported from each supplier module).
 * Registers ONLY the bridge entries — the provider mappings that bind port tokens to the
 * adapter instances via `useExisting`. The adapters themselves are NOT providers of this
 * module; they are imported transitively through the supplier modules.
 *
 * Consumers inject ports via `@Inject(<TOKEN>)` without their own NestJS module importing
 * the supplier module — this stays true under the zero-leak variant.
 *
 * `AuthenticationModule` is imported to access the exported `AuthenticationCacheInvalidatorAdapter`
 * (zero-leak variant: the adapter is registered in its supplier module, not here).
 *
 * See `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` for the full pattern,
 * including the "Alternative pattern: zero-leak" section that documents the trade-offs
 * vs. the canonical (curated-export) variant.
 */
@Global()
@Module({
  imports: [
    OAuthModule,
    IamModule,
    AuthenticationModule,
    PartnerModule,
    ToolsModule,
    StorageAccountModule,
  ],
  providers: [
    iamClientReaderBridge,
    credentialVerifierBridge,
    accountLoaderBridge,
    iamBoundedContextSeederBridge,
    iamBoundedContextWriterBridge,
    iamPermissionSeederBridge,
    iamPermissionWriterBridge,
    iamTenantWriterBridge,
    iamAccountProvisionerBridge,
    oAuthApplicationProvisionerBridge,
    accountCacheInvalidatorBridge,
    businessPartnerProjectorBridge,
    productionPlanningOperatorAccountReaderBridge,
    toolsKeyValueConfigBridge,
    toolsKeyValueSeederBridge,
    toolsCustomFieldDefinitionReaderBridge,
    toolsCustomFieldEntityRegistrarBridge,
    storageAccountFileManagerBridge,
    storageAccountSignedUrlBridge,
  ],
  exports: [
    IAM_CLIENT_READER,
    TOOLS_CUSTOM_FIELD_DEFINITION_READER,
    CREDENTIAL_VERIFIER,
    ACCOUNT_LOADER,
    IAM_BOUNDED_CONTEXT_SEEDER,
    IAM_BOUNDED_CONTEXT_WRITER,
    IAM_PERMISSION_SEEDER,
    IAM_PERMISSION_WRITER,
    IAM_TENANT_WRITER,
    IAM_ACCOUNT_PROVISIONER,
    OAUTH_APPLICATION_PROVISIONER,
    ACCOUNT_CACHE_INVALIDATOR,
    SAP_EVENT_PROJECTOR_TOKEN,
    TOOLS_KEY_VALUE_CONFIG,
    TOOLS_KEY_VALUE_SEEDER,
    TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR,
    STORAGE_ACCOUNT_FILE_MANAGER,
    STORAGE_ACCOUNT_SIGNED_URL,
    PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER,
  ],
})
export class BridgesModule {}
