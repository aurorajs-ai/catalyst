import { join } from 'node:path';

import type { PackageInstallerContext } from '../package-installer.js';

import {
  type BridgeEntry,
  declareBackPackageModule,
  ensureBarrelExports,
  ensureBridgesProvidersExports,
  formatWorkspaceFiles,
  type QueueRegistration,
  registerQueuesInQueueRegistry,
  renderBanner,
  runGraphqlTypes,
  wireBridgeEntry,
} from '../package-helpers.js';

/**
 * The three adapters live with this package, not with their suppliers (HR-BRIDGES-003, E3):
 * `common`, `fiscal` and `sap-integration` install without them. Each supplier module only supplies
 * the services its adapter injects.
 */
const RELOCATED_ADAPTER_BRIDGES: readonly BridgeEntry[] = [
  {
    adapter: {
      importPath: '@bridges/business-partner-portal/country/adapters/index.js',
      name: 'CommonCountryReaderAdapter',
    },
    bridge: 'businessPartnerPortalCountryReaderBridge',
    supplierModule: { importPath: '@api/common/common.module.js', name: 'CommonModule' },
    token: {
      importPath: '@bridges/business-partner-portal/country/index.js',
      name: 'BUSINESS_PARTNER_PORTAL_COUNTRY_READER',
    },
  },
  {
    adapter: {
      importPath: '@bridges/business-partner-portal/purchase-tax/adapters/index.js',
      name: 'FiscalPurchaseTaxReaderAdapter',
    },
    bridge: 'businessPartnerPortalPurchaseTaxReaderBridge',
    supplierModule: { importPath: '@api/fiscal/fiscal.module.js', name: 'FiscalModule' },
    token: {
      importPath: '@bridges/business-partner-portal/purchase-tax/index.js',
      name: 'BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER',
    },
  },
  {
    adapter: {
      importPath: '@bridges/business-partner-portal/sap-pull/adapters/index.js',
      name: 'SapIntegrationPullQueueAdapter',
    },
    bridge: 'businessPartnerPortalSapPullQueueBridge',
    supplierModule: {
      importPath: '@api/sap-integration/sap-integration.module.js',
      name: 'SapIntegrationModule',
    },
    token: {
      importPath: '@bridges/business-partner-portal/sap-pull/index.js',
      name: 'BUSINESS_PARTNER_PORTAL_SAP_PULL_QUEUE',
    },
  },
];

/** `IamModule` registers and exports the adapters of these two ports, so no entry carries one. */
const IAM_PROVISIONING_BRIDGES: readonly BridgeEntry[] = [
  {
    bridge: 'iamAccountProvisionerBridge',
    token: { importPath: '@bridges/iam/account/index.js', name: 'IAM_ACCOUNT_PROVISIONER' },
  },
  {
    bridge: 'iamTenantWriterBridge',
    token: { importPath: '@bridges/iam/tenant/index.js', name: 'IAM_TENANT_WRITER' },
  },
];

const BRIDGE_FILES = [
  'business-partner-portal-country-reader.bridge',
  'business-partner-portal-purchase-tax-reader.bridge',
  'business-partner-portal-sap-pull-queue.bridge',
  'iam-account-provisioner.bridge',
  'iam-tenant-writer.bridge',
] as const;

/** Files of `@config/bullmq` this package ships, as barrel module names. */
const BULLMQ_MODULES = [
  'business-partner-portal-queue.constants',
  'business-partner-portal-queue.module',
] as const;

const queue = (name: string): QueueRegistration => ({
  completedRetention: `BUSINESS_PARTNER_PORTAL_${name}_COMPLETED_RETENTION`,
  concurrency: `BUSINESS_PARTNER_PORTAL_${name}_CONCURRENCY`,
  failedRetention: `BUSINESS_PARTNER_PORTAL_${name}_FAILED_RETENTION`,
  name: `BUSINESS_PARTNER_PORTAL_${name}_QUEUE`,
});

const QUEUES: readonly QueueRegistration[] = [
  queue('DOCUMENT_EXTRACTION'),
  queue('MAILBOX_INGESTION'),
  queue('INVOICE_HOLD_RELEASE'),
  queue('EXTRACTION_STEP_TWO'),
  queue('PURCHASE_INVOICE_PROCESSING'),
  queue('PURCHASE_INVOICE_SEND'),
  queue('PURCHASE_INVOICE_ARCHIVE'),
];

/**
 * The aggregates of the `business-partner-portal` bounded context, as
 * `registerModuleInFieldSchemaRegistry` takes them (`hasCustomFields` also registers the
 * custom-field value schema). Declared here because the package ships no `*.aurora.yaml` the CLI
 * could read them from.
 */
const AGGREGATES = [
  ['BusinessPartnerPortalBusinessPartner', 'business-partner', false],
  ['BusinessPartnerPortalBusinessPartnerLegalEntity', 'business-partner-legal-entity', false],
  ['BusinessPartnerPortalExtractionField', 'extraction-field', false],
  ['BusinessPartnerPortalExtractionTemplateField', 'extraction-template-field', false],
  ['BusinessPartnerPortalLegalEntity', 'legal-entity', true],
  ['BusinessPartnerPortalLegalEntityContact', 'legal-entity-contact', false],
  ['BusinessPartnerPortalLegalEntityExtractionField', 'legal-entity-extraction-field', false],
  ['BusinessPartnerPortalPartnerAddress', 'partner-address', false],
  ['BusinessPartnerPortalPartnerContact', 'partner-contact', false],
  ['BusinessPartnerPortalPartnerExtractionField', 'partner-extraction-field', false],
  ['BusinessPartnerPortalPartnerPaymentMethod', 'partner-payment-method', false],
  ['BusinessPartnerPortalPaymentMethod', 'payment-method', false],
  ['BusinessPartnerPortalPurchaseInvoiceHeader', 'purchase-invoice-header', true],
  ['BusinessPartnerPortalPurchaseInvoicePosition', 'purchase-invoice-position', true],
  ['BusinessPartnerPortalPurchaseInvoicePositionTax', 'purchase-invoice-position-tax', false],
  ['BusinessPartnerPortalPurchaseInvoiceTaxBreakdown', 'purchase-invoice-tax-breakdown', false],
  ['BusinessPartnerPortalPurchaseInvoiceTrace', 'purchase-invoice-trace', false],
  ['BusinessPartnerPortalSupplierDocument', 'supplier-document', false],
] as const;

/**
 * The relations from `business-partner-portal` tables to `common`, `fiscal`, `automation`, `iam`
 * and `tools`. Each per-BC `defineRelations` sees only its own tables, so they live in
 * `crossBcRelations`; without them Drizzle crashes eager-loading the relation on an undeclared name.
 */
const CROSS_BC_RELATIONS = [
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalLegalEntity',
    relation: {
      expression:
        'r.one.commonAdministrativeAreaLevel1({ from: r.businessPartnerPortalLegalEntity.administrativeAreaLevel1Id, to: r.commonAdministrativeAreaLevel1.id })',
      label: 'administrativeAreaLevel1',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalLegalEntity',
    relation: {
      expression:
        'r.one.commonAdministrativeAreaLevel2({ from: r.businessPartnerPortalLegalEntity.administrativeAreaLevel2Id, to: r.commonAdministrativeAreaLevel2.id })',
      label: 'administrativeAreaLevel2',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalLegalEntity',
    relation: {
      expression:
        'r.one.commonAdministrativeAreaLevel3({ from: r.businessPartnerPortalLegalEntity.administrativeAreaLevel3Id, to: r.commonAdministrativeAreaLevel3.id })',
      label: 'administrativeAreaLevel3',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalLegalEntity',
    relation: {
      expression:
        'r.one.commonCountry({ from: r.businessPartnerPortalLegalEntity.countryId, to: r.commonCountry.id })',
      label: 'country',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalLegalEntity',
    relation: {
      expression:
        'r.one.toolsMailbox({ from: r.businessPartnerPortalLegalEntity.mailboxId, to: r.toolsMailbox.id })',
      label: 'mailbox',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalLegalEntityContact',
    relation: {
      expression:
        'r.one.commonLang({ from: r.businessPartnerPortalLegalEntityContact.langId, to: r.commonLang.id })',
      label: 'lang',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalPartnerAddress',
    relation: {
      expression:
        'r.one.commonAdministrativeAreaLevel1({ from: r.businessPartnerPortalPartnerAddress.administrativeAreaLevel1Id, to: r.commonAdministrativeAreaLevel1.id })',
      label: 'administrativeAreaLevel1',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalPartnerAddress',
    relation: {
      expression:
        'r.one.commonAdministrativeAreaLevel2({ from: r.businessPartnerPortalPartnerAddress.administrativeAreaLevel2Id, to: r.commonAdministrativeAreaLevel2.id })',
      label: 'administrativeAreaLevel2',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalPartnerAddress',
    relation: {
      expression:
        'r.one.commonAdministrativeAreaLevel3({ from: r.businessPartnerPortalPartnerAddress.administrativeAreaLevel3Id, to: r.commonAdministrativeAreaLevel3.id })',
      label: 'administrativeAreaLevel3',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalPartnerAddress',
    relation: {
      expression:
        'r.one.commonCountry({ from: r.businessPartnerPortalPartnerAddress.countryId, to: r.commonCountry.id })',
      label: 'country',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalPartnerAddress',
    relation: {
      expression:
        'r.one.iamTenant({ from: r.businessPartnerPortalPartnerAddress.tenantId, to: r.iamTenant.id })',
      label: 'tenant',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalPurchaseInvoiceHeader',
    relation: {
      expression:
        'r.one.fiscalPosition({ from: r.businessPartnerPortalPurchaseInvoiceHeader.fiscalPositionId, to: r.fiscalPosition.id })',
      label: 'fiscalPosition',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalPurchaseInvoiceHeader',
    relation: {
      expression:
        'r.one.automationStateMachineState({ from: r.businessPartnerPortalPurchaseInvoiceHeader.stateId, to: r.automationStateMachineState.id })',
      label: 'state',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalPurchaseInvoiceHeader',
    relation: {
      expression:
        'r.many.automationStateMachineHistory({ from: r.businessPartnerPortalPurchaseInvoiceHeader.id, to: r.automationStateMachineHistory.itemId })',
      label: 'stateHistories',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalPurchaseInvoicePositionTax',
    relation: {
      expression:
        'r.one.fiscalTax({ from: r.businessPartnerPortalPurchaseInvoicePositionTax.taxId, to: r.fiscalTax.id })',
      label: 'tax',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalPurchaseInvoiceTaxBreakdown',
    relation: {
      expression:
        'r.one.fiscalTax({ from: r.businessPartnerPortalPurchaseInvoiceTaxBreakdown.taxId, to: r.fiscalTax.id })',
      label: 'tax',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalPurchaseInvoiceTrace',
    relation: {
      expression:
        'r.one.iamAccount({ from: r.businessPartnerPortalPurchaseInvoiceTrace.accountId, to: r.iamAccount.id })',
      label: 'account',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalBusinessPartner',
    relation: {
      expression:
        'r.one.fiscalPosition({ from: r.businessPartnerPortalBusinessPartner.purchasesFiscalPositionId, to: r.fiscalPosition.id })',
      label: 'purchasesFiscalPosition',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalBusinessPartner',
    relation: {
      expression:
        'r.one.iamTenant({ from: r.businessPartnerPortalBusinessPartner.tenantId, to: r.iamTenant.id })',
      label: 'tenant',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalPartnerContact',
    relation: {
      expression:
        'r.one.iamTenant({ from: r.businessPartnerPortalPartnerContact.tenantId, to: r.iamTenant.id })',
      label: 'tenant',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalPartnerContact',
    relation: {
      expression:
        'r.one.iamAccount({ from: r.businessPartnerPortalPartnerContact.accountId, to: r.iamAccount.id })',
      label: 'account',
    },
  },
  {
    ownerBoundedContextCamelCase: 'businessPartnerPortal',
    ownerKey: 'businessPartnerPortalSupplierDocument',
    relation: {
      expression:
        'r.one.iamTenant({ from: r.businessPartnerPortalSupplierDocument.tenantId, to: r.iamTenant.id })',
      label: 'tenant',
    },
  },
] as const;

/**
 * Business-partner-portal BACKEND package installer.
 *
 * Runs after the `business-partner-portal` template tree has been copied by `addBackPackage`. The
 * package requires `identity`, `queue-manager`, `common`, `storage-account`, `automation`, `fiscal`
 * and `sap-integration`; this installer does not check for them, the banner says so. Responsible for:
 *
 * 1. Declaring `BusinessPartnerPortalModule` in `app.module.ts`.
 * 2. In `BridgesModule`, registering the three adapters relocated from its suppliers with their
 *    bridges and importing `CommonModule`, `FiscalModule` and `SapIntegrationModule`, then the two
 *    IAM provisioning bridges (their adapters belong to `IamModule`), exporting only port tokens;
 *    then the five bridge files in the `@bridges/providers/index.ts` barrel.
 * 3. Appending the `export *` lines of its queue constants and module to `@config/bullmq/index.ts`
 *    and registering its seven queues, their retention and their concurrency in the queue-manager registry.
 * 4. Registering the BC in both Drizzle aggregators and declaring its relations to other contexts.
 * 5. Formatting the touched files with the consumer's Prettier.
 * 6. Regenerating the GraphQL typings last.
 *
 * MUST NOT auto-run `pnpm db:generate` or activate the migration and the procedures it ships.
 *
 * Returns the "Next steps" banner as a string so the `add` command can print it AFTER
 * `spinner.succeed()`.
 */
export default async function install(ctx: PackageInstallerContext): Promise<string> {
  declareBackPackageModule(
    ctx,
    'BusinessPartnerPortalModule',
    '@api/business-partner-portal/business-partner-portal.module.js',
  );

  const bridgesModule = ctx.sourceFile('@bridges', 'bridges.module.ts');
  for (const entry of [...RELOCATED_ADAPTER_BRIDGES, ...IAM_PROVISIONING_BRIDGES]) {
    wireBridgeEntry(bridgesModule, entry);
  }

  ensureBridgesProvidersExports(ctx.cwd, BRIDGE_FILES);

  ensureBarrelExports(join(ctx.cwd, 'src', '@config', 'bullmq', 'index.ts'), BULLMQ_MODULES);
  registerQueuesInQueueRegistry(ctx, {
    constantsImportPath: '@config/bullmq/business-partner-portal-queue.constants.js',
    queues: QUEUES,
  });

  const codeWriter = ctx.codeWriterFor('business-partner-portal');
  await codeWriter.registerBcInDrizzleAggregation('business-partner-portal');
  for (const [aggregateName, moduleName, hasCustomFields] of AGGREGATES) {
    // eslint-disable-next-line no-await-in-loop
    await codeWriter.registerModuleInFieldSchemaRegistry({
      aggregateName,
      boundedContextName: 'business-partner-portal',
      hasCustomFields,
      moduleName,
    });
  }

  // A fresh writer re-reads the file the calls above just saved; `ctx.sourceFile` would hand back
  // the snapshot preloaded at context creation and overwrite those spreads.
  await ctx
    .codeWriterFor('business-partner-portal')
    .upsertCrossBcRelationEntries([...CROSS_BC_RELATIONS]);

  await formatWorkspaceFiles(ctx, [
    'src/app.module.ts',
    'src/@bridges/bridges.module.ts',
    'src/@bridges/providers/index.ts',
    'src/@config/bullmq/index.ts',
    'src/@app/queue-manager/queue-registry.providers.ts',
    'src/@config/drizzle/aurora-drizzle-schema.ts',
    'src/@config/drizzle/aurora-field-schemas.ts',
  ]);

  // GraphQL typings regen runs LAST: the @api/business-partner-portal schemas must be on disk before
  // the generator resolves their types from @api/graphql.
  await runGraphqlTypes(ctx);

  const lines = [
    'Business-partner-portal installed. It requires seven packages, installed in this order BEFORE',
    'this one:',
    '  catalyst add identity         (IAM + OAuth + Tools: accounts, tenants, mailboxes, custom fields)',
    '  catalyst add queue-manager    (the BullMQ connection and the queue registry)',
    '  catalyst add common           (countries, administrative areas and languages)',
    '  catalyst add storage-account  (the storage of supplier documents)',
    '  catalyst add automation       (the state machine and the rules engine of purchase invoices)',
    '  catalyst add fiscal           (taxes and fiscal positions)',
    '  catalyst add sap-integration  (the SAP pull the portal reads)',
    'Without them the project does not compile.',
    '',
    'Next steps:',
    '',
    '1. Generate the Drizzle migration with the tables of this package (backend workspace):',
    '     pnpm db:generate --name business-partner-portal',
    '',
    '2. Declare the invoice OCR and extraction credentials in backend/.env',
    '   (the backend does not boot without them):',
    '     AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT, AZURE_DOCUMENT_INTELLIGENCE_KEY, ANTHROPIC_API_KEY',
    '',
    '3. Restart the backend (or run pnpm dev). At boot it registers the bounded context and its',
    '   permissions in IAM, seeds its catalogs, and registers the SQL files below as inactive',
    '   records. The seven queues appear in the queue-manager panel.',
    '',
    '4. Install the SQL objects through the tools run-scripts API (or the tools screens), once the',
    '   tables of step 1 exist. Activate each record (isActive = true) and then run:',
    '     POST /tools/migration/run-scripts   (0005_create_purchase_invoice_header_invoice_number_sequence)',
    '     POST /tools/procedure/run-scripts   (business_partner_portal_set_purchase_invoice_header_invoice_number',
    '                                          and business_partner_portal_trg_set_purchase_invoice_header_invoice_number)',
    '   Without them every purchase invoice insert fails.',
    '',
    '5. Grant businessPartnerPortal.access and the permissions of its modules to the roles that use',
    '   them, in the IAM panel: the package does not assign permissions to roles.',
  ];
  return renderBanner(lines);
}
