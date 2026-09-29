import { StorageAccountModule } from '@api/storage-account/storage-account.module.js';
import { IAM_ACCOUNT_PROVISIONER } from '@bridges/iam/account/index.js';
import { IAM_TENANT_WRITER } from '@bridges/iam/tenant/index.js';
import { PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER } from '@bridges/production-planning/operator-account/ports/index.js';
import { STORAGE_ACCOUNT_FILE_MANAGER } from '@bridges/storage-account/file-manager/index.js';
import { STORAGE_ACCOUNT_SIGNED_URL } from '@bridges/storage-account/signed-url/index.js';
import { TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR } from '@bridges/tools/custom-field-entity/index.js';
import { TOOLS_CUSTOM_FIELD_DEFINITION_READER } from '@bridges/tools/custom-field/index.js';
import {
  TOOLS_STATE_MACHINE_READER,
  TOOLS_STATE_MACHINE_REGISTRAR,
  TOOLS_STATE_MACHINE_TRANSITIONER,
} from '@bridges/tools/state-machine/index.js';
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
    StorageAccountModule,
  ],
  providers: [
    iamTenantWriterBridge,
    iamAccountProvisionerBridge,
    productionPlanningOperatorAccountReaderBridge,
    toolsKeyValueSeederBridge,
    toolsCustomFieldDefinitionReaderBridge,
    toolsCustomFieldEntityRegistrarBridge,
    toolsStateMachineRegistrarBridge,
    toolsStateMachineTransitionerBridge,
    toolsStateMachineReaderBridge,
    storageAccountFileManagerBridge,
    storageAccountSignedUrlBridge,
  ],
  exports: [
    TOOLS_CUSTOM_FIELD_DEFINITION_READER,
    IAM_TENANT_WRITER,
    IAM_ACCOUNT_PROVISIONER,
    TOOLS_KEY_VALUE_SEEDER,
    TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR,
    TOOLS_STATE_MACHINE_REGISTRAR,
    TOOLS_STATE_MACHINE_TRANSITIONER,
    TOOLS_STATE_MACHINE_READER,
    STORAGE_ACCOUNT_FILE_MANAGER,
    STORAGE_ACCOUNT_SIGNED_URL,
    PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER,
  ],
})
export class BridgesModule {}
