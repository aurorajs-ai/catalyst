/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal
 */
import {
  BusinessPartnerPortalHandlers,
  BusinessPartnerPortalRepositories,
  BusinessPartnerPortalServices,
} from '@app/business-partner-portal/index.js';
/* #region customizations */
// Extraction field dictionary: FIXED seeder, CUSTOM reconciler + its listener, context lookup.
import { BusinessPartnerPortalExtractionFieldSharedProviders } from '@app/business-partner-portal/extraction-field/shared/index.js';
// MANUALLY MAINTAINED (add-bpp-iam-provisioning, task 3.4) — registered
// directly here (HR-MODULES-001: no parallel module). Not part of the
// generated BusinessPartnerPortalServices array because it orchestrates
// cross-BC IAM provisioning (group 2/3 of this change), not a per-aggregate
// CRUD service.
import {
  BusinessPartnerPortalExtractionProfileService,
  BusinessPartnerPortalIamProvisioningService,
  BusinessPartnerPortalNoticeMail,
  BusinessPartnerPortalNoticeNotificationService,
  BusinessPartnerPortalPartnerContactAccountUpdatedListener,
  BusinessPartnerPortalPaymentMethodCatalogSeeder,
  BusinessPartnerPortalSupplierLegalEntityConditionService,
} from '@app/business-partner-portal/shared/index.js';
// Declares the invoice agents to `tools`.
import {
  BusinessPartnerPortalAgentFinalValuesListener,
  BusinessPartnerPortalInvoiceAgentsRegistration,
} from '@app/business-partner-portal/agents/infrastructure/index.js';
// Application-level guard for the supplier-document ↔ purchase-invoice 1:1 link
// (DB UNIQUE index enforcer). Module-scoped shared service consumed by the
// supplier-document create + update handlers; registered here (not in the
// generated Services array) per HR-MODULES-001 (no parallel module).
import {
  BusinessPartnerPortalSupplierDocumentExtractionWorker,
  BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService,
  BusinessPartnerPortalSupplierDocumentReceptionService,
} from '@app/business-partner-portal/supplier-document/shared/index.js';
// Guard that a purchase-invoice-header only references an OUTGOING payment method; consumed by
// its create + update handlers. The state machine registration declares the invoice lifecycle at
// boot; the state-entered service decides what entering a state implies (the review notice) and is
// consumed by the transition handler. Two rules-engine registrations declare the invoice's two
// tables at boot (supplier identification, with `ASSOCIATE_TO_SUPPLIER` only, and business), sharing
// the fields the fields service declares once; the rules evaluation service runs one execution of
// either table on an invoice (evaluation + trace in one transaction, state effects after the commit
// for the business table) for the identification pipeline and the update handler. Hold action
// (T-137): the release job, its producer and the releaser the job and the manual `releaseHold`
// operation share. Review screen (T-154): the reads behind the derivation shared by the preview and
// the save. State mover: the transaction body of the transition operation, shared with the
// identification pipeline. Edition: the edition shared by update-by-id and the review save.
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderEditionService,
  BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterService,
  BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseProducerService,
  BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseWorker,
  BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService,
  BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
  BusinessPartnerPortalPurchaseInvoiceHeaderPdfForwarderService,
  BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService,
  BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
  BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration,
  BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService,
  BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService,
  BusinessPartnerPortalPurchaseInvoiceHeaderStateMachineRegistration,
  BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
  BusinessPartnerPortalPurchaseInvoiceReviewContextService,
  BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration,
} from '@app/business-partner-portal/purchase-invoice-header/shared/index.js';
// Invoice creation and post-commit flow of an extracted document.
import {
  BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionService,
  BusinessPartnerPortalPurchaseInvoiceExtractionCompletionService,
} from '@app/business-partner-portal/shared/purchase-invoice-extraction/index.js';
// Invoice identification (resolve, verdict, the pipeline that chains them, the master-data copy and
// the listener that releases blocked invoices when a supplier reaches the master).
import {
  BusinessPartnerPortalBusinessPartnerReleasedListener,
  BusinessPartnerPortalPurchaseInvoiceDuplicateService,
  BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService,
  BusinessPartnerPortalPurchaseInvoiceIdentificationService,
  BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService,
  BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
} from '@app/business-partner-portal/shared/purchase-invoice-identification/index.js';
// Tax validation: the identification step that matches the read taxes with the fiscal catalog and
// checks the arithmetic of the invoice.
import { BusinessPartnerPortalSupplierFiscalLocationService } from '@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-supplier-fiscal-location.service.js';
import { BusinessPartnerPortalPurchaseInvoiceTaxValidationService } from '@app/business-partner-portal/shared/purchase-invoice-tax-validation/index.js';
// Mailbox ingestion (PRD F1): scheduler, worker and the service the worker runs.
import {
  BusinessPartnerPortalMailboxIngestionScheduler,
  BusinessPartnerPortalMailboxIngestionService,
  BusinessPartnerPortalMailboxIngestionWorker,
} from '@app/business-partner-portal/shared/mailbox-ingestion/index.js';
// OCR provider bindings: the composition point owns the concrete provider choice
// (HR-MODULES-001: spread here, no parallel module).
import { businessPartnerPortalProviderBindings } from '@config/business-partner-portal/index.js';
// Queue of the document extraction job (the worker below consumes it, the reception service fills it)
// and queue of the mailbox ingestion job (the scheduler below fills it, its worker consumes it).
import { BusinessPartnerPortalQueueModule } from '@config/bullmq/index.js';
// Mailbox reading port (PRD F1): the composition point binds its adapters; this BC only injects
// the abstract MailboxReaderService and never names an adapter.
import { MailboxReaderModule } from '@config/mailbox/index.js';
// Extraction step 2 (T-276): the job and its producer, the services that rebuild its context from
// persisted data and apply its answer, and the required-fields check of the identification pipeline.
// Leaf imports: the folder barrel exports only its pure pieces.
import { BusinessPartnerPortalExtractionDoubtReaderService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-doubt-reader.service.js';
import { BusinessPartnerPortalExtractionStepTwoContextService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.js';
import { BusinessPartnerPortalExtractionStepTwoCurrentValuesService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-current-values.service.js';
import { BusinessPartnerPortalExtractionStepTwoDecisionService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.service.js';
import { BusinessPartnerPortalExtractionStepTwoFailureIssuesService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-failure-issues.service.js';
import { BusinessPartnerPortalExtractionStepTwoProducerService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.js';
import { BusinessPartnerPortalExtractionStepTwoWriterService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.js';
import { BusinessPartnerPortalExtractionStepTwoWorker } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.js';
import { BusinessPartnerPortalRequiredExtractionFieldsService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-required-extraction-fields.service.js';
// Purchase invoice archiving (T-168): the listener of the sent event, the producer, the payload
// builder and the worker. Leaf imports: the folder barrel exports only the empty adapter.
import { BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService } from '@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive-notice-guard.service.js';
import { BusinessPartnerPortalPurchaseInvoiceArchivePayloadService } from '@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive-payload.service.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiveProducerService } from '@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive-producer.service.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiveListener } from '@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive.listener.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiveWorker } from '@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive.worker.js';
import { BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService } from '@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.js';
import { BusinessPartnerPortalPurchaseInvoiceProcessingProducerService } from '@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing-producer.service.js';
import { BusinessPartnerPortalPurchaseInvoiceProcessingService } from '@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.js';
import { BusinessPartnerPortalPurchaseInvoiceProcessingWorker } from '@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.worker.js';
import { BusinessPartnerPortalPurchaseInvoiceTimeoutScheduler } from '@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-timeout.scheduler.js';
import { BusinessPartnerPortalPurchaseInvoiceSendPayloadService } from '@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-payload.service.js';
import { BusinessPartnerPortalPurchaseInvoiceSendProducerService } from '@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.js';
import { BusinessPartnerPortalPurchaseInvoiceSendWorker } from '@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.js';
// SAP supplier projection (T-157).
import {
  BusinessPartnerPortalSapSupplierProjectionService,
  BusinessPartnerPortalSapSupplierPullListener,
} from '@app/business-partner-portal/shared/sap-supplier-projection/index.js';
import { BusinessPartnerPortalBusinessPartnerProjectorAdapter } from '@bridges/business-partner-portal/business-partner/adapters/index.js';
/* #endregion customizations */
import {
  boundedContexts,
  permissions,
} from '@app/business-partner-portal/business-partner-portal.seed.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { Module } from '@nestjs/common';
import {
  BusinessPartnerPortalBusinessPartnerLegalEntityApiControllers,
  BusinessPartnerPortalBusinessPartnerLegalEntityApiResolvers,
} from './business-partner-legal-entity/index.js';
import { BusinessPartnerPortalSeeder } from './business-partner-portal.seeder.js';
import {
  BusinessPartnerPortalBusinessPartnerApiControllers,
  BusinessPartnerPortalBusinessPartnerApiResolvers,
} from './business-partner/index.js';
import {
  BusinessPartnerPortalExtractionFieldApiControllers,
  BusinessPartnerPortalExtractionFieldApiResolvers,
} from './extraction-field/index.js';
import {
  BusinessPartnerPortalExtractionTemplateFieldApiControllers,
  BusinessPartnerPortalExtractionTemplateFieldApiResolvers,
} from './extraction-template-field/index.js';
import {
  BusinessPartnerPortalLegalEntityContactApiControllers,
  BusinessPartnerPortalLegalEntityContactApiResolvers,
} from './legal-entity-contact/index.js';
import {
  BusinessPartnerPortalLegalEntityExtractionFieldApiControllers,
  BusinessPartnerPortalLegalEntityExtractionFieldApiResolvers,
} from './legal-entity-extraction-field/index.js';
import {
  BusinessPartnerPortalLegalEntityApiControllers,
  BusinessPartnerPortalLegalEntityApiResolvers,
} from './legal-entity/index.js';
import {
  BusinessPartnerPortalPartnerAddressApiControllers,
  BusinessPartnerPortalPartnerAddressApiResolvers,
} from './partner-address/index.js';
import {
  BusinessPartnerPortalPartnerContactApiControllers,
  BusinessPartnerPortalPartnerContactApiResolvers,
} from './partner-contact/index.js';
import {
  BusinessPartnerPortalPartnerExtractionFieldApiControllers,
  BusinessPartnerPortalPartnerExtractionFieldApiResolvers,
} from './partner-extraction-field/index.js';
import {
  BusinessPartnerPortalPartnerPaymentMethodApiControllers,
  BusinessPartnerPortalPartnerPaymentMethodApiResolvers,
} from './partner-payment-method/index.js';
import {
  BusinessPartnerPortalPaymentMethodApiControllers,
  BusinessPartnerPortalPaymentMethodApiResolvers,
} from './payment-method/index.js';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderApiControllers,
  BusinessPartnerPortalPurchaseInvoiceHeaderApiResolvers,
} from './purchase-invoice-header/index.js';
import {
  BusinessPartnerPortalPurchaseInvoicePositionTaxApiControllers,
  BusinessPartnerPortalPurchaseInvoicePositionTaxApiResolvers,
} from './purchase-invoice-position-tax/index.js';
import {
  BusinessPartnerPortalPurchaseInvoicePositionApiControllers,
  BusinessPartnerPortalPurchaseInvoicePositionApiResolvers,
} from './purchase-invoice-position/index.js';
import {
  BusinessPartnerPortalPurchaseInvoiceTaxBreakdownApiControllers,
  BusinessPartnerPortalPurchaseInvoiceTaxBreakdownApiResolvers,
} from './purchase-invoice-tax-breakdown/index.js';
import {
  BusinessPartnerPortalPurchaseInvoiceTraceApiControllers,
  BusinessPartnerPortalPurchaseInvoiceTraceApiResolvers,
} from './purchase-invoice-trace/index.js';
import {
  BusinessPartnerPortalSupplierDocumentApiControllers,
  BusinessPartnerPortalSupplierDocumentApiResolvers,
} from './supplier-document/index.js';

@Module({
  imports: [
    SharedModule,
    /* #region customizations */
    BusinessPartnerPortalQueueModule,
    MailboxReaderModule,
    /* #endregion customizations */
  ],
  controllers: [
    ...BusinessPartnerPortalBusinessPartnerApiControllers,
    ...BusinessPartnerPortalPartnerContactApiControllers,
    ...BusinessPartnerPortalSupplierDocumentApiControllers,
    ...BusinessPartnerPortalPurchaseInvoiceHeaderApiControllers,
    ...BusinessPartnerPortalPurchaseInvoicePositionApiControllers,
    ...BusinessPartnerPortalLegalEntityApiControllers,
    ...BusinessPartnerPortalBusinessPartnerLegalEntityApiControllers,
    ...BusinessPartnerPortalLegalEntityContactApiControllers,
    ...BusinessPartnerPortalPaymentMethodApiControllers,
    ...BusinessPartnerPortalPartnerPaymentMethodApiControllers,
    ...BusinessPartnerPortalPurchaseInvoicePositionTaxApiControllers,
    ...BusinessPartnerPortalPurchaseInvoiceTaxBreakdownApiControllers,
    ...BusinessPartnerPortalPurchaseInvoiceTraceApiControllers,
    ...BusinessPartnerPortalPartnerAddressApiControllers,
    ...BusinessPartnerPortalExtractionFieldApiControllers,
    ...BusinessPartnerPortalExtractionTemplateFieldApiControllers,
    ...BusinessPartnerPortalLegalEntityExtractionFieldApiControllers,
    ...BusinessPartnerPortalPartnerExtractionFieldApiControllers,
  ],
  providers: [
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
    BusinessPartnerPortalSeeder,
    /* #region customizations */
    BusinessPartnerPortalIamProvisioningService,
    // Profile -> contact sync on `iam.account.updated` (the contact -> account side is the service above).
    BusinessPartnerPortalPartnerContactAccountUpdatedListener,
    // PRD F13 notice emails. Hard dependency on the platform Mailer: boot fails with a DI error
    // naming MailerService when MAILER_ENABLED is not 'true'. The mail class is registered so a
    // missing dependency fails the boot instead of the first send, which runs in a worker.
    BusinessPartnerPortalNoticeMail,
    BusinessPartnerPortalNoticeNotificationService,
    // Boot-time seed of the default payment-method catalog (empty installation only).
    BusinessPartnerPortalPaymentMethodCatalogSeeder,
    ...BusinessPartnerPortalExtractionFieldSharedProviders,
    BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService,
    // Single reception service (persists + enqueues) and the worker of the extraction queue.
    BusinessPartnerPortalSupplierDocumentReceptionService,
    BusinessPartnerPortalSupplierDocumentExtractionWorker,
    // Mailbox ingestion: the tick enqueues one job per legal entity, the worker ingests it. The
    // `@Cron` of the scheduler is found by the global ScheduleModule.forRoot() of OAuthModule: this
    // module must not call forRoot() again.
    BusinessPartnerPortalMailboxIngestionScheduler,
    BusinessPartnerPortalMailboxIngestionService,
    BusinessPartnerPortalMailboxIngestionWorker,
    BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionService,
    BusinessPartnerPortalPurchaseInvoiceExtractionCompletionService,
    // Identify, decide step 2, move: shared by the end of extraction, the supplier master release and the reprocess.
    BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService,
    BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
    BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService,
    BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService,
    BusinessPartnerPortalPurchaseInvoiceDuplicateService,
    BusinessPartnerPortalPurchaseInvoiceTaxValidationService,
    BusinessPartnerPortalSupplierFiscalLocationService,
    BusinessPartnerPortalPurchaseInvoiceIdentificationService,
    // Extraction step 2: enqueued by the state-entered service on entering EXTENDING and run by the
    // worker, which ends in EXTRACTED. The required-fields check is one of the checks of PROCESSING.
    BusinessPartnerPortalExtractionStepTwoProducerService,
    BusinessPartnerPortalExtractionDoubtReaderService,
    BusinessPartnerPortalExtractionStepTwoFailureIssuesService,
    BusinessPartnerPortalExtractionStepTwoDecisionService,
    BusinessPartnerPortalExtractionStepTwoCurrentValuesService,
    BusinessPartnerPortalExtractionStepTwoContextService,
    BusinessPartnerPortalExtractionStepTwoWriterService,
    BusinessPartnerPortalRequiredExtractionFieldsService,
    BusinessPartnerPortalExtractionStepTwoWorker,
    // Purchase invoice processing: enqueued by the state-entered service on entering EXTRACTED (and
    // by the timeout sweep), run by the worker; the hourly `@Cron` of the sweep is found by the same
    // global ScheduleModule.forRoot() as the mailbox scheduler.
    BusinessPartnerPortalPurchaseInvoiceProcessingProducerService,
    BusinessPartnerPortalPurchaseInvoiceProcessingService,
    BusinessPartnerPortalPurchaseInvoiceProcessingWorker,
    BusinessPartnerPortalPurchaseInvoiceTimeoutScheduler,
    // Purchase invoice sending: enqueued by the state-entered service when an invoice enters a
    // READY_TO_SEND state, run by the worker through the send port bound in the composition point.
    BusinessPartnerPortalPurchaseInvoiceSendPayloadService,
    BusinessPartnerPortalPurchaseInvoiceSendProducerService,
    BusinessPartnerPortalPurchaseInvoiceSendWorker,
    // Purchase invoice archiving: started by the listener of the sent event while the archive adapter
    // bound in the composition point is enabled, run by the worker through the archive port.
    BusinessPartnerPortalPurchaseInvoiceArchiveListener,
    BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService,
    BusinessPartnerPortalPurchaseInvoiceArchivePayloadService,
    BusinessPartnerPortalPurchaseInvoiceArchiveProducerService,
    BusinessPartnerPortalPurchaseInvoiceArchiveWorker,
    BusinessPartnerPortalBusinessPartnerReleasedListener,
    // SAP supplier projection: one service, reached by the event projector and the delta pull.
    BusinessPartnerPortalSapSupplierProjectionService,
    BusinessPartnerPortalSapSupplierPullListener,
    BusinessPartnerPortalBusinessPartnerProjectorAdapter,
    BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
    BusinessPartnerPortalPurchaseInvoiceHeaderEditionService,
    BusinessPartnerPortalPurchaseInvoiceReviewContextService,
    BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService,
    BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService,
    BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterService,
    BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseProducerService,
    BusinessPartnerPortalPurchaseInvoiceHeaderPdfForwarderService,
    BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseWorker,
    BusinessPartnerPortalPurchaseInvoiceHeaderStateMachineRegistration,
    BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
    BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService,
    BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration,
    BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration,
    BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService,
    BusinessPartnerPortalSupplierLegalEntityConditionService,
    // Effective extraction profile of an invoice (global, legal entity, supplier merged at read time).
    BusinessPartnerPortalExtractionProfileService,
    // Agents that read supplier invoices, declared to the agent manager of `tools`.
    BusinessPartnerPortalInvoiceAgentsRegistration,
    BusinessPartnerPortalAgentFinalValuesListener,
    ...businessPartnerPortalProviderBindings,
    /* #endregion customizations */
    ...BusinessPartnerPortalHandlers,
    ...BusinessPartnerPortalServices,
    ...BusinessPartnerPortalRepositories,
    ...BusinessPartnerPortalBusinessPartnerApiResolvers,
    ...BusinessPartnerPortalPartnerContactApiResolvers,
    ...BusinessPartnerPortalSupplierDocumentApiResolvers,
    ...BusinessPartnerPortalPurchaseInvoiceHeaderApiResolvers,
    ...BusinessPartnerPortalPurchaseInvoicePositionApiResolvers,
    ...BusinessPartnerPortalLegalEntityApiResolvers,
    ...BusinessPartnerPortalBusinessPartnerLegalEntityApiResolvers,
    ...BusinessPartnerPortalLegalEntityContactApiResolvers,
    ...BusinessPartnerPortalPaymentMethodApiResolvers,
    ...BusinessPartnerPortalPartnerPaymentMethodApiResolvers,
    ...BusinessPartnerPortalPurchaseInvoicePositionTaxApiResolvers,
    ...BusinessPartnerPortalPurchaseInvoiceTaxBreakdownApiResolvers,
    ...BusinessPartnerPortalPurchaseInvoiceTraceApiResolvers,
    ...BusinessPartnerPortalPartnerAddressApiResolvers,
    ...BusinessPartnerPortalExtractionFieldApiResolvers,
    ...BusinessPartnerPortalExtractionTemplateFieldApiResolvers,
    ...BusinessPartnerPortalLegalEntityExtractionFieldApiResolvers,
    ...BusinessPartnerPortalPartnerExtractionFieldApiResolvers,
  ],
})
export class BusinessPartnerPortalModule {}
