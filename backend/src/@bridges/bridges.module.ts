import { AutomationModule } from '@api/automation/automation.module.js';
import { CommonModule } from '@api/common/common.module.js';
import { FiscalModule } from '@api/fiscal/fiscal.module.js';
import { IamModule } from '@api/iam/iam.module.js';
import { OAuthModule } from '@api/o-auth/o-auth.module.js';
import { SapIntegrationModule } from '@api/sap-integration/sap-integration.module.js';
import { StorageAccountModule } from '@api/storage-account/storage-account.module.js';
import { ToolsModule } from '@api/tools/tools.module.js';
import {
  ACCESS_TOKEN_STATE_READER,
  ACCOUNT_CACHE_INVALIDATOR,
  ACCOUNT_LOADER,
  AuthenticationModule,
  CREDENTIAL_VERIFIER,
} from '@aurora/modules/index.js';
import {
  AUTOMATION_RULES_ENGINE_EVALUATOR,
  AUTOMATION_RULES_ENGINE_REGISTRAR,
} from '@bridges/automation/rules-engine/index.js';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_REGISTRAR,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
} from '@bridges/automation/state-machine/index.js';
import { CommonCountryReaderAdapter } from '@bridges/business-partner-portal/country/adapters/index.js';
import { BUSINESS_PARTNER_PORTAL_COUNTRY_READER } from '@bridges/business-partner-portal/country/index.js';
import { FiscalPurchaseTaxReaderAdapter } from '@bridges/business-partner-portal/purchase-tax/adapters/index.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER } from '@bridges/business-partner-portal/purchase-tax/index.js';
import { SapIntegrationPullQueueAdapter } from '@bridges/business-partner-portal/sap-pull/adapters/index.js';
import { BUSINESS_PARTNER_PORTAL_SAP_PULL_QUEUE } from '@bridges/business-partner-portal/sap-pull/index.js';
import { CommonGeographyReaderAdapter } from '@bridges/fiscal/geography/adapters/index.js';
import { FISCAL_GEOGRAPHY_READER } from '@bridges/fiscal/geography/index.js';
import { IAM_ACCOUNT_SESSION_REVOKER } from '@bridges/iam/account-session/index.js';
import { IAM_ACCOUNT_PROVISIONER } from '@bridges/iam/account/index.js';
import { IAM_BOUNDED_CONTEXT_WRITER } from '@bridges/iam/bounded-context/index.js';
import { IAM_CLIENT_READER } from '@bridges/iam/client/index.js';
import { IAM_PERMISSION_WRITER } from '@bridges/iam/permission/index.js';
import { IAM_TENANT_WRITER } from '@bridges/iam/tenant/index.js';
import { OAUTH_APPLICATION_PROVISIONER } from '@bridges/o-auth/application/index.js';
import { OAUTH_SECOND_FACTOR } from '@bridges/o-auth/second-factor/index.js';
import { IamOperatorAccountReaderAdapter } from '@bridges/production-planning/operator-account/adapters/index.js';
import { PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER } from '@bridges/production-planning/operator-account/ports/index.js';
import {
  accessTokenStateReaderBridge,
  accountCacheInvalidatorBridge,
  accountLoaderBridge,
  automationRulesEngineEvaluatorBridge,
  automationRulesEngineRegistrarBridge,
  automationStateMachineReaderBridge,
  automationStateMachineRegistrarBridge,
  automationStateMachineTransitionerBridge,
  businessPartnerPortalCountryReaderBridge,
  businessPartnerPortalPurchaseTaxReaderBridge,
  businessPartnerPortalSapPullQueueBridge,
  credentialVerifierBridge,
  fiscalGeographyReaderBridge,
  iamAccountProvisionerBridge,
  iamAccountSessionRevokerBridge,
  iamBoundedContextWriterBridge,
  iamClientReaderBridge,
  iamPermissionWriterBridge,
  iamTenantWriterBridge,
  oAuthApplicationProvisionerBridge,
  oAuthSecondFactorBridge,
  productionPlanningOperatorAccountReaderBridge,
  storageAccountFileManagerBridge,
  storageAccountSignedUrlBridge,
  toolsCustomFieldDefinitionReaderBridge,
  toolsCustomFieldEntityRegistrarBridge,
  toolsCustomFieldSeederBridge,
  toolsCustomFieldValueStoreBridge,
  toolsKeyValueConfigBridge,
  toolsKeyValueSeederBridge,
  toolsMailboxInboundBridge,
  toolsMailboxSenderBridge,
} from '@bridges/providers/index.js';
import { STORAGE_ACCOUNT_FILE_MANAGER } from '@bridges/storage-account/file-manager/index.js';
import { STORAGE_ACCOUNT_SIGNED_URL } from '@bridges/storage-account/signed-url/index.js';
import { TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR } from '@bridges/tools/custom-field-entity/index.js';
import {
  TOOLS_CUSTOM_FIELD_DEFINITION_READER,
  TOOLS_CUSTOM_FIELD_SEEDER,
  TOOLS_CUSTOM_FIELD_VALUE_STORE,
} from '@bridges/tools/custom-field/index.js';
import { TOOLS_KEY_VALUE_CONFIG, TOOLS_KEY_VALUE_SEEDER } from '@bridges/tools/key-value/index.js';
import { TOOLS_MAILBOX_INBOUND, TOOLS_MAILBOX_SENDER } from '@bridges/tools/mailbox/index.js';
import { Global, Module } from '@nestjs/common';

/**
 * Composition root for cross-bounded-context dependencies (zero-leak variant).
 *
 * Imports the supplier modules where the cross-BC adapters live (registered in their
 * own @bridges/<supplier-bc>/<module>/adapters/ folders and exported from each supplier module).
 * Registers the bridge entries — the provider mappings that bind port tokens to the
 * adapter instances via `useExisting`. Those adapters are NOT providers of this
 * module; they are imported transitively through the supplier modules.
 * Exception (HR-BRIDGES-003, E3): the adapters of a supplier that ships in a package installable
 * without the consumer (common, fiscal and sap-integration towards fiscal and the portal) live in
 * the consumer's @bridges/ and are registered here; the supplier module exports only the services
 * they inject.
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
    SapIntegrationModule,
    ToolsModule,
    AutomationModule,
    CommonModule,
    FiscalModule,
    StorageAccountModule,
  ],
  providers: [
    IamOperatorAccountReaderAdapter,
    CommonGeographyReaderAdapter,
    CommonCountryReaderAdapter,
    FiscalPurchaseTaxReaderAdapter,
    SapIntegrationPullQueueAdapter,
    iamClientReaderBridge,
    credentialVerifierBridge,
    fiscalGeographyReaderBridge,
    businessPartnerPortalPurchaseTaxReaderBridge,
    businessPartnerPortalCountryReaderBridge,
    businessPartnerPortalSapPullQueueBridge,
    accountLoaderBridge,
    accessTokenStateReaderBridge,
    iamBoundedContextWriterBridge,
    iamPermissionWriterBridge,
    iamTenantWriterBridge,
    iamAccountProvisionerBridge,
    iamAccountSessionRevokerBridge,
    oAuthApplicationProvisionerBridge,
    oAuthSecondFactorBridge,
    accountCacheInvalidatorBridge,
    productionPlanningOperatorAccountReaderBridge,
    toolsKeyValueConfigBridge,
    toolsKeyValueSeederBridge,
    toolsCustomFieldDefinitionReaderBridge,
    toolsCustomFieldEntityRegistrarBridge,
    toolsCustomFieldSeederBridge,
    toolsCustomFieldValueStoreBridge,
    toolsMailboxInboundBridge,
    toolsMailboxSenderBridge,
    automationStateMachineRegistrarBridge,
    automationStateMachineTransitionerBridge,
    automationStateMachineReaderBridge,
    automationRulesEngineRegistrarBridge,
    automationRulesEngineEvaluatorBridge,
    storageAccountFileManagerBridge,
    storageAccountSignedUrlBridge,
  ],
  exports: [
    IAM_CLIENT_READER,
    FISCAL_GEOGRAPHY_READER,
    BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER,
    BUSINESS_PARTNER_PORTAL_COUNTRY_READER,
    BUSINESS_PARTNER_PORTAL_SAP_PULL_QUEUE,
    TOOLS_CUSTOM_FIELD_DEFINITION_READER,
    CREDENTIAL_VERIFIER,
    ACCOUNT_LOADER,
    ACCESS_TOKEN_STATE_READER,
    IAM_BOUNDED_CONTEXT_WRITER,
    IAM_PERMISSION_WRITER,
    IAM_TENANT_WRITER,
    IAM_ACCOUNT_PROVISIONER,
    IAM_ACCOUNT_SESSION_REVOKER,
    OAUTH_APPLICATION_PROVISIONER,
    OAUTH_SECOND_FACTOR,
    ACCOUNT_CACHE_INVALIDATOR,
    TOOLS_KEY_VALUE_CONFIG,
    TOOLS_KEY_VALUE_SEEDER,
    TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR,
    TOOLS_CUSTOM_FIELD_SEEDER,
    TOOLS_CUSTOM_FIELD_VALUE_STORE,
    TOOLS_MAILBOX_INBOUND,
    TOOLS_MAILBOX_SENDER,
    AUTOMATION_STATE_MACHINE_REGISTRAR,
    AUTOMATION_STATE_MACHINE_TRANSITIONER,
    AUTOMATION_STATE_MACHINE_READER,
    AUTOMATION_RULES_ENGINE_REGISTRAR,
    AUTOMATION_RULES_ENGINE_EVALUATOR,
    STORAGE_ACCOUNT_FILE_MANAGER,
    STORAGE_ACCOUNT_SIGNED_URL,
    PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER,
  ],
})
export class BridgesModule {}
