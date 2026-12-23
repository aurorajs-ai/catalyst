/**
 * @aurora-catalyst-generated
 * @source blueprint/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
import { AuditingModule } from '@api/auditing/auditing.module.js';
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
  AUDITING_HTTP_MONITOR,
  AuthenticationModule,
  BROWSER_SESSION_RESOLVER,
  CREDENTIAL_VERIFIER,
} from '@aurora/modules/index.js';
import { AuditingWriter } from '@aurorajs.dev/core-back';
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
import {
  accessTokenStateReaderBridge,
  accountCacheInvalidatorBridge,
  accountLoaderBridge,
  auditingDataChangeWriterBridge,
  auditingHttpMonitorBridge,
  automationRulesEngineEvaluatorBridge,
  automationRulesEngineRegistrarBridge,
  automationStateMachineReaderBridge,
  automationStateMachineRegistrarBridge,
  automationStateMachineTransitionerBridge,
  browserSessionResolverBridge,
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
  storageAccountFileManagerBridge,
  storageAccountSignedUrlBridge,
  toolsAgentRegistrarBridge,
  toolsAgentRunnerBridge,
  toolsCustomFieldDefinitionReaderBridge,
  toolsCustomFieldEntityRegistrarBridge,
  toolsCustomFieldSeederBridge,
  toolsCustomFieldValueStoreBridge,
  toolsFileStorageWriterBridge,
  toolsKeyValueConfigBridge,
  toolsKeyValueSeederBridge,
  toolsMailboxInboundBridge,
  toolsMailboxSenderBridge,
} from '@bridges/providers/index.js';
import { STORAGE_ACCOUNT_FILE_MANAGER } from '@bridges/storage-account/file-manager/index.js';
import { STORAGE_ACCOUNT_SIGNED_URL } from '@bridges/storage-account/signed-url/index.js';
import { TOOLS_AGENT_REGISTRAR, TOOLS_AGENT_RUNNER } from '@bridges/tools/agent/index.js';
import { TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR } from '@bridges/tools/custom-field-entity/index.js';
import {
  TOOLS_CUSTOM_FIELD_DEFINITION_READER,
  TOOLS_CUSTOM_FIELD_SEEDER,
  TOOLS_CUSTOM_FIELD_VALUE_STORE,
} from '@bridges/tools/custom-field/index.js';
import { TOOLS_FILE_STORAGE_WRITER } from '@bridges/tools/file-storage/index.js';
import { TOOLS_KEY_VALUE_CONFIG, TOOLS_KEY_VALUE_SEEDER } from '@bridges/tools/key-value/index.js';
import { TOOLS_MAILBOX_INBOUND, TOOLS_MAILBOX_SENDER } from '@bridges/tools/mailbox/index.js';
import { Global, Module } from '@nestjs/common';
import { projectBridges } from '../project.composition.js';

/**
 * Composition root for cross-bounded-context dependencies (zero-leak variant).
 *
 * Imports the supplier modules whose adapters live in their own @bridges/<bc>/<module>/adapters/
 * folders, and registers the bridge entries that bind port tokens to adapters through
 * `useExisting`. Exception (HR-BRIDGES-004, E3): an adapter whose supplier ships in a package
 * installable without its consumer lives in the consumer's @bridges/ and is provided here.
 *
 * Consumers inject ports via `@Inject(<TOKEN>)` without importing the supplier module; only the
 * tokens are exported (HR-BRIDGES-004).
 *
 * `AuthenticationModule` gives access to the exported `AuthenticationCacheInvalidatorAdapter`.
 *
 * See `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` for the full pattern.
 */
@Global()
@Module({
  imports: [
    AuthenticationModule,
    ToolsModule,
    AuditingModule,
    IamModule,
    OAuthModule,
    AutomationModule,
    CommonModule,
    StorageAccountModule,
    FiscalModule,
    SapIntegrationModule,
    ...projectBridges.imports,
  ],
  providers: [
    toolsKeyValueConfigBridge,
    toolsKeyValueSeederBridge,
    toolsCustomFieldDefinitionReaderBridge,
    toolsCustomFieldEntityRegistrarBridge,
    toolsCustomFieldSeederBridge,
    toolsCustomFieldValueStoreBridge,
    toolsMailboxInboundBridge,
    toolsMailboxSenderBridge,
    toolsFileStorageWriterBridge,
    toolsAgentRegistrarBridge,
    toolsAgentRunnerBridge,
    auditingDataChangeWriterBridge,
    auditingHttpMonitorBridge,
    accountLoaderBridge,
    credentialVerifierBridge,
    iamClientReaderBridge,
    accountCacheInvalidatorBridge,
    iamAccountSessionRevokerBridge,
    accessTokenStateReaderBridge,
    browserSessionResolverBridge,
    oAuthSecondFactorBridge,
    automationRulesEngineEvaluatorBridge,
    automationRulesEngineRegistrarBridge,
    automationStateMachineReaderBridge,
    automationStateMachineRegistrarBridge,
    automationStateMachineTransitionerBridge,
    CommonGeographyReaderAdapter,
    fiscalGeographyReaderBridge,
    iamBoundedContextWriterBridge,
    iamPermissionWriterBridge,
    oAuthApplicationProvisionerBridge,
    storageAccountFileManagerBridge,
    storageAccountSignedUrlBridge,
    CommonCountryReaderAdapter,
    businessPartnerPortalCountryReaderBridge,
    FiscalPurchaseTaxReaderAdapter,
    businessPartnerPortalPurchaseTaxReaderBridge,
    SapIntegrationPullQueueAdapter,
    businessPartnerPortalSapPullQueueBridge,
    iamAccountProvisionerBridge,
    iamTenantWriterBridge,
    ...projectBridges.providers,
  ],
  exports: [
    TOOLS_KEY_VALUE_CONFIG,
    TOOLS_KEY_VALUE_SEEDER,
    TOOLS_CUSTOM_FIELD_DEFINITION_READER,
    TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR,
    TOOLS_CUSTOM_FIELD_SEEDER,
    TOOLS_CUSTOM_FIELD_VALUE_STORE,
    TOOLS_MAILBOX_INBOUND,
    TOOLS_MAILBOX_SENDER,
    TOOLS_FILE_STORAGE_WRITER,
    TOOLS_AGENT_REGISTRAR,
    TOOLS_AGENT_RUNNER,
    AuditingWriter,
    AUDITING_HTTP_MONITOR,
    ACCOUNT_LOADER,
    CREDENTIAL_VERIFIER,
    IAM_CLIENT_READER,
    ACCOUNT_CACHE_INVALIDATOR,
    IAM_ACCOUNT_SESSION_REVOKER,
    ACCESS_TOKEN_STATE_READER,
    BROWSER_SESSION_RESOLVER,
    OAUTH_SECOND_FACTOR,
    AUTOMATION_RULES_ENGINE_EVALUATOR,
    AUTOMATION_RULES_ENGINE_REGISTRAR,
    AUTOMATION_STATE_MACHINE_READER,
    AUTOMATION_STATE_MACHINE_REGISTRAR,
    AUTOMATION_STATE_MACHINE_TRANSITIONER,
    FISCAL_GEOGRAPHY_READER,
    IAM_BOUNDED_CONTEXT_WRITER,
    IAM_PERMISSION_WRITER,
    OAUTH_APPLICATION_PROVISIONER,
    STORAGE_ACCOUNT_FILE_MANAGER,
    STORAGE_ACCOUNT_SIGNED_URL,
    BUSINESS_PARTNER_PORTAL_COUNTRY_READER,
    BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER,
    BUSINESS_PARTNER_PORTAL_SAP_PULL_QUEUE,
    IAM_ACCOUNT_PROVISIONER,
    IAM_TENANT_WRITER,
    ...projectBridges.exports,
  ],
})
export class BridgesModule {}
