/**
 * Backend `business-partner-portal` installer, end to end against a temp backend workspace on top of
 * the wiring `identity` and `queue-manager` leave behind, and after `sap-integration` extended the
 * queue registry. The helpers have their own suites; what is pinned here is what only this installer
 * decides: which composition-root files it touches, with what, and what it tells the app owner. The
 * three adapters relocated from its suppliers (HR-BRIDGES-003, E3) are providers of `BridgesModule`
 * while `CommonModule`, `FiscalModule` and `SapIntegrationModule` are only imported.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { PackageInstallerContext } from '../../../src/generator/packages/package-installer.js';

import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';
import installBusinessPartnerPortal from '../../../src/generator/packages/installers/business-partner-portal.js';
import installSapIntegration from '../../../src/generator/packages/installers/sap-integration.js';

const APP_MODULE = `import { Module } from '@nestjs/common';

@Module({
  imports: [],
})
export class AppModule {}
`;

/** `bridges.module.ts` as `identity` leaves it: `IamModule` imported, a token already exported. */
const BRIDGES_MODULE = `import { IamModule } from '@api/iam/iam.module.js';
import { Global, Module } from '@nestjs/common';

@Global()
@Module({
  imports: [IamModule],
  providers: [
    iamClientReaderBridge,
],
  exports: [
    IAM_CLIENT_READER,
],
})
export class BridgesModule {}
`;

const AGGREGATION = `import { defineRelationsPart } from 'drizzle-orm';

export const auroraDrizzleSchema = {
};

const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({
}));

export const auroraDrizzleRelations = {
};
`;

const FIELD_SCHEMAS = `import { FieldSchema } from '@aurorajs.dev/core-back';

export const auroraFieldSchemas: Record<string, FieldSchema[]> = {
};
`;

/** The registry exactly as `scripts/packager/backend/queue-manager.mjs` ships it: empty. */
const EMPTY_REGISTRY = `import { Provider } from '@nestjs/common';
import type { QueueRetentionPolicy } from './domain/ports/index.js';
import {
  QUEUE_CONCURRENCY_TOKEN,
  QUEUE_NAMES_TOKEN,
  QUEUE_REGISTRY_AGGREGATOR_TOKEN,
  QUEUE_RETENTION_TOKEN,
} from './domain/ports/index.js';

export const QUEUE_REGISTRY_PROVIDERS: Provider[] = [
  { provide: QUEUE_NAMES_TOKEN, useValue: [] as string[] },
  {
    provide: QUEUE_REGISTRY_AGGREGATOR_TOKEN,
    useFactory: (names: string[]) => [...new Set(names)],
    inject: [QUEUE_NAMES_TOKEN],
  },
  {
    provide: QUEUE_RETENTION_TOKEN,
    useValue: {} satisfies Record<string, QueueRetentionPolicy>,
  },
  {
    provide: QUEUE_CONCURRENCY_TOKEN,
    useValue: {} satisfies Record<string, number>,
  },
];
`;

const PORTAL_QUEUES = [
  'DOCUMENT_EXTRACTION',
  'MAILBOX_INGESTION',
  'INVOICE_HOLD_RELEASE',
  'EXTRACTION_STEP_TWO',
  'PURCHASE_INVOICE_PROCESSING',
  'PURCHASE_INVOICE_SEND',
  'PURCHASE_INVOICE_ARCHIVE',
].map((suffix) => `BUSINESS_PARTNER_PORTAL_${suffix}`);

/** Every `<owner>.<label>` the reference `crossBcRelations` declares for the portal. */
const CROSS_BC_RELATION_LABELS = [
  'businessPartnerPortalBusinessPartner.purchasesFiscalPosition',
  'businessPartnerPortalBusinessPartner.tenant',
  'businessPartnerPortalLegalEntity.administrativeAreaLevel1',
  'businessPartnerPortalLegalEntity.administrativeAreaLevel2',
  'businessPartnerPortalLegalEntity.administrativeAreaLevel3',
  'businessPartnerPortalLegalEntity.country',
  'businessPartnerPortalLegalEntity.mailbox',
  'businessPartnerPortalLegalEntityContact.lang',
  'businessPartnerPortalPartnerAddress.administrativeAreaLevel1',
  'businessPartnerPortalPartnerAddress.administrativeAreaLevel2',
  'businessPartnerPortalPartnerAddress.administrativeAreaLevel3',
  'businessPartnerPortalPartnerAddress.country',
  'businessPartnerPortalPartnerAddress.tenant',
  'businessPartnerPortalPartnerContact.account',
  'businessPartnerPortalPartnerContact.tenant',
  'businessPartnerPortalPurchaseInvoiceHeader.fiscalPosition',
  'businessPartnerPortalPurchaseInvoiceHeader.state',
  'businessPartnerPortalPurchaseInvoiceHeader.stateHistories',
  'businessPartnerPortalPurchaseInvoicePositionTax.tax',
  'businessPartnerPortalPurchaseInvoiceTaxBreakdown.tax',
  'businessPartnerPortalPurchaseInvoiceTrace.account',
  'businessPartnerPortalSupplierDocument.tenant',
];

const AGGREGATES = [
  'BusinessPartner',
  'BusinessPartnerLegalEntity',
  'ExtractionField',
  'ExtractionTemplateField',
  'LegalEntity',
  'LegalEntityContact',
  'LegalEntityExtractionField',
  'PartnerAddress',
  'PartnerContact',
  'PartnerExtractionField',
  'PartnerPaymentMethod',
  'PaymentMethod',
  'PurchaseInvoiceHeader',
  'PurchaseInvoicePosition',
  'PurchaseInvoicePositionTax',
  'PurchaseInvoiceTaxBreakdown',
  'PurchaseInvoiceTrace',
  'SupplierDocument',
].map((name) => `BusinessPartnerPortal${name}`);

const CUSTOM_FIELD_VALUE_AGGREGATES = [
  'BusinessPartnerPortalLegalEntityCustomFieldValue',
  'BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValue',
  'BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValue',
];

const squash = (text: string) => text.replaceAll(/\s+/g, ' ');

describe('backend installer — business-partner-portal', () => {
  let root: string;
  let originalCwd: string;
  let backendDir: string;
  let execCalls: string[];

  const src = (...segments: string[]) => join(backendDir, 'src', ...segments);
  const read = (...segments: string[]) => fs.readFileSync(src(...segments), 'utf8');

  function write(content: string, ...segments: string[]): void {
    fs.mkdirSync(join(src(...segments), '..'), { recursive: true });
    fs.writeFileSync(src(...segments), content, 'utf8');
  }

  function buildContext(): PackageInstallerContext {
    const project = new Project({
      compilerOptions: { allowJs: true, skipLibCheck: true },
      manipulationSettings: {
        indentationText: IndentationText.TwoSpaces,
        newLineKind: NewLineKind.LineFeed,
        quoteKind: QuoteKind.Single,
        usePrefixAndSuffixTextForRename: false,
        useTrailingCommas: false,
      },
      skipAddingFilesFromTsConfig: true,
    });
    return {
      codeWriterFor: (boundedContextName: string) =>
        new CodeWriter({
          aggregateName: '',
          apiDirectory: 'api',
          appDirectory: '@app',
          boundedContextName,
          hasI18n: false,
          moduleName: '',
          moduleNames: '',
          srcDirectory: 'backend/src',
        }),
      cwd: backendDir,
      async exec(cmd: string, args: string[]) {
        execCalls.push([cmd, ...args].join(' '));
      },
      async install() {},
      project,
      sourceFile: (...segments: string[]) => project.addSourceFileAtPath(src(...segments)),
    };
  }

  function bridgesArray(propertyName: string): string[] {
    const sf = new Project({ skipAddingFilesFromTsConfig: true }).addSourceFileAtPath(
      src('@bridges', 'bridges.module.ts'),
    );
    const args = sf
      .getClass('BridgesModule')!
      .getDecorator('Module')!
      .getArguments()[0] as import('ts-morph').ObjectLiteralExpression;
    const prop = args.getProperty(propertyName) as import('ts-morph').PropertyAssignment;
    return (prop.getInitializer() as import('ts-morph').ArrayLiteralExpression)
      .getElements()
      .map((el) => el.getText().trim());
  }

  beforeEach(() => {
    originalCwd = process.cwd();
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-back-business-partner-portal-'));
    backendDir = join(root, 'backend');
    execCalls = [];
    write(APP_MODULE, 'app.module.ts');
    write(BRIDGES_MODULE, '@bridges', 'bridges.module.ts');
    write("export * from './iam-client-reader.bridge.js';\n", '@bridges', 'providers', 'index.ts');
    write('export {};\n', '@config', 'bullmq', 'index.ts');
    write(EMPTY_REGISTRY, '@app', 'queue-manager', 'queue-registry.providers.ts');
    write(AGGREGATION, '@config', 'drizzle', 'aurora-drizzle-schema.ts');
    write(FIELD_SCHEMAS, '@config', 'drizzle', 'aurora-field-schemas.ts');
    fs.writeFileSync(join(backendDir, 'tsconfig.json'), '{}', 'utf8');
    process.chdir(root);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(root, { force: true, recursive: true });
  });

  it('declares BusinessPartnerPortalModule in app.module.ts', async () => {
    await installBusinessPartnerPortal(buildContext());

    const text = read('app.module.ts');
    expect(text).to.include(
      "import { BusinessPartnerPortalModule } from '@api/business-partner-portal/business-partner-portal.module.js'",
    );
    expect(text).to.match(/imports: \[\s*BusinessPartnerPortalModule\s*\]/);
  });

  it('registers the three relocated adapters and the five bridges, imports the supplier modules and exports only tokens', async () => {
    await installBusinessPartnerPortal(buildContext());

    expect(bridgesArray('imports')).to.deep.equal([
      'IamModule',
      'CommonModule',
      'FiscalModule',
      'SapIntegrationModule',
    ]);
    expect(bridgesArray('providers')).to.deep.equal([
      'iamClientReaderBridge',
      'CommonCountryReaderAdapter',
      'businessPartnerPortalCountryReaderBridge',
      'FiscalPurchaseTaxReaderAdapter',
      'businessPartnerPortalPurchaseTaxReaderBridge',
      'SapIntegrationPullQueueAdapter',
      'businessPartnerPortalSapPullQueueBridge',
      'iamAccountProvisionerBridge',
      'iamTenantWriterBridge',
    ]);
    expect(bridgesArray('exports')).to.deep.equal([
      'IAM_CLIENT_READER',
      'BUSINESS_PARTNER_PORTAL_COUNTRY_READER',
      'BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER',
      'BUSINESS_PARTNER_PORTAL_SAP_PULL_QUEUE',
      'IAM_ACCOUNT_PROVISIONER',
      'IAM_TENANT_WRITER',
    ]);

    const text = read('@bridges', 'bridges.module.ts');
    for (const line of [
      "import { CommonModule } from '@api/common/common.module.js'",
      "import { FiscalModule } from '@api/fiscal/fiscal.module.js'",
      "import { SapIntegrationModule } from '@api/sap-integration/sap-integration.module.js'",
      "import { CommonCountryReaderAdapter } from '@bridges/business-partner-portal/country/adapters/index.js'",
      "import { FiscalPurchaseTaxReaderAdapter } from '@bridges/business-partner-portal/purchase-tax/adapters/index.js'",
      "import { SapIntegrationPullQueueAdapter } from '@bridges/business-partner-portal/sap-pull/adapters/index.js'",
      "import { BUSINESS_PARTNER_PORTAL_COUNTRY_READER } from '@bridges/business-partner-portal/country/index.js'",
      "import { IAM_ACCOUNT_PROVISIONER } from '@bridges/iam/account/index.js'",
      "import { IAM_TENANT_WRITER } from '@bridges/iam/tenant/index.js'",
    ]) {
      expect(text, line).to.include(line);
    }
  });

  it('adds the five bridge files to the providers barrel without dropping the lines already there', async () => {
    await installBusinessPartnerPortal(buildContext());

    expect(read('@bridges', 'providers', 'index.ts').split('\n').filter(Boolean)).to.deep.equal([
      "export * from './iam-client-reader.bridge.js';",
      "export * from './business-partner-portal-country-reader.bridge.js';",
      "export * from './business-partner-portal-purchase-tax-reader.bridge.js';",
      "export * from './business-partner-portal-sap-pull-queue.bridge.js';",
      "export * from './iam-account-provisioner.bridge.js';",
      "export * from './iam-tenant-writer.bridge.js';",
    ]);
  });

  it('appends the two export lines to the @config/bullmq barrel and keeps its stub', async () => {
    await installBusinessPartnerPortal(buildContext());

    expect(read('@config', 'bullmq', 'index.ts').split('\n').filter(Boolean)).to.deep.equal([
      'export {};',
      "export * from './business-partner-portal-queue.constants.js';",
      "export * from './business-partner-portal-queue.module.js';",
    ]);
  });

  it('registers the seven queues with their retention and concurrency, next to the two SAP ones', async () => {
    await installSapIntegration(buildContext());
    await installBusinessPartnerPortal(buildContext());

    const text = read('@app', 'queue-manager', 'queue-registry.providers.ts');
    expect(text).to.include("from '@config/bullmq/business-partner-portal-queue.constants.js'");
    const squashed = squash(text);
    const names = /QUEUE_NAMES_TOKEN, useValue: \[(.*?)\]/.exec(squashed)![1]
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean);
    expect(names).to.deep.equal(['SAP_SYNC_QUEUE', 'SAP_PULL_QUEUE', ...PORTAL_QUEUES.map((q) => `${q}_QUEUE`)]);
    for (const queue of PORTAL_QUEUES) {
      expect(squashed, queue).to.include(
        `[${queue}_QUEUE]: { completed: ${queue}_COMPLETED_RETENTION, failed: ${queue}_FAILED_RETENTION }`,
      );
      expect(squashed, queue).to.include(`[${queue}_QUEUE]: ${queue}_CONCURRENCY`);
    }

    expect(squashed).to.include('[SAP_SYNC_QUEUE]: { completed: SAP_SYNC_COMPLETED_RETENTION');
  });

  it('registers the BC in both Drizzle aggregators with its aggregates and custom-field value schemas', async () => {
    await installBusinessPartnerPortal(buildContext());

    const aggregation = read('@config', 'drizzle', 'aurora-drizzle-schema.ts');
    expect(aggregation).to.match(/\.\.\.businessPartnerPortalSchema\b/);
    expect(aggregation).to.match(/\.\.\.businessPartnerPortalRelations\b/);
    expect(aggregation).to.include(
      "from '@app/business-partner-portal/business-partner-portal.relations.js'",
    );

    const registry = read('@config', 'drizzle', 'aurora-field-schemas.ts');
    const registered = [...registry.matchAll(/^\s*(BusinessPartnerPortal\w+):/gm)].map((m) => m[1]);
    expect(registered).to.have.members([...AGGREGATES, ...CUSTOM_FIELD_VALUE_AGGREGATES]);
    expect(registry).to.include(
      "BusinessPartnerPortalLegalEntityCustomFieldValueFieldSchema",
    );
    expect(registry).to.include(
      "from '@app/business-partner-portal/purchase-invoice-header/domain/index.js'",
    );
  });

  it('declares every businessPartnerPortal relation of the reference crossBcRelations', async () => {
    await installBusinessPartnerPortal(buildContext());

    const text = squash(read('@config', 'drizzle', 'aurora-drizzle-schema.ts'));
    const block = text.slice(text.indexOf('const crossBcRelations'), text.indexOf('export const auroraDrizzleRelations'));

    for (const entry of CROSS_BC_RELATION_LABELS) {
      const [owner, label] = entry.split('.');
      expect(block, entry).to.match(
        new RegExp(`${owner}: \\{.*?\\b${label}: r\\.(one|many)\\.[a-zA-Z0-9]+\\(\\{ from: r\\.${owner}\\.`),
      );
    }

    expect(block.match(/\br\.(one|many)\./g)).to.have.length(CROSS_BC_RELATION_LABELS.length);
    expect(block).to.include(
      'stateHistories: r.many.automationStateMachineHistory({ from: r.businessPartnerPortalPurchaseInvoiceHeader.id, to: r.automationStateMachineHistory.itemId })',
    );
    expect(block).to.include(
      'mailbox: r.one.toolsMailbox({ from: r.businessPartnerPortalLegalEntity.mailboxId, to: r.toolsMailbox.id })',
    );
  });

  it('leaves every touched file byte-identical on a second run', async () => {
    await installSapIntegration(buildContext());
    await installBusinessPartnerPortal(buildContext());
    const files = [
      ['app.module.ts'],
      ['@bridges', 'bridges.module.ts'],
      ['@bridges', 'providers', 'index.ts'],
      ['@config', 'bullmq', 'index.ts'],
      ['@app', 'queue-manager', 'queue-registry.providers.ts'],
      ['@config', 'drizzle', 'aurora-drizzle-schema.ts'],
      ['@config', 'drizzle', 'aurora-field-schemas.ts'],
    ];
    const first = files.map((segments) => read(...segments));

    await installBusinessPartnerPortal(buildContext());

    expect(files.map((segments) => read(...segments))).to.deep.equal(first);
  });

  it('formats the touched files, then regenerates the GraphQL typings last', async () => {
    await installBusinessPartnerPortal(buildContext());

    expect(execCalls).to.have.length(2);
    expect(execCalls[0]).to.match(/^npx prettier --write /);
    for (const file of [
      'src/app.module.ts',
      'src/@bridges/bridges.module.ts',
      'src/@bridges/providers/index.ts',
      'src/@config/bullmq/index.ts',
      'src/@app/queue-manager/queue-registry.providers.ts',
      'src/@config/drizzle/aurora-drizzle-schema.ts',
      'src/@config/drizzle/aurora-field-schemas.ts',
    ]) {
      expect(execCalls[0], file).to.include(file);
    }

    expect(execCalls[1]).to.equal('npx ts-node generate-typings');
  });

  describe('banner', () => {
    it('names the seven prerequisites in install order', async () => {
      const banner = squash(await installBusinessPartnerPortal(buildContext()));

      const commands = [
        'catalyst add identity',
        'catalyst add queue-manager',
        'catalyst add common',
        'catalyst add storage-account',
        'catalyst add automation',
        'catalyst add fiscal',
        'catalyst add sap-integration',
      ];
      const positions = commands.map((command) => banner.indexOf(command));
      expect(positions.every((position) => position >= 0), commands.join(', ')).to.equal(true);
      expect(positions).to.deep.equal([...positions].sort((a, b) => a - b));
    });

    it('lists the steps the app owner still has to do', async () => {
      const banner = squash(await installBusinessPartnerPortal(buildContext()));

      expect(banner).to.include('pnpm db:generate --name business-partner-portal');
      expect(banner).to.include('businessPartnerPortal.access');
      expect(banner).to.match(/IAM panel/);
    });

    it('tells the operator to declare the OCR and extraction credentials the boot requires', async () => {
      const banner = squash(await installBusinessPartnerPortal(buildContext()));

      expect(banner).to.include('AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT');
      expect(banner).to.include('AZURE_DOCUMENT_INTELLIGENCE_KEY');
      expect(banner).to.include('ANTHROPIC_API_KEY');
      expect(banner.indexOf('ANTHROPIC_API_KEY')).to.be.lessThan(
        banner.indexOf('Restart the backend'),
      );
      expect(banner).to.match(/does not boot without them/i);
      expect(banner.indexOf('AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT')).to.be.lessThan(
        banner.indexOf('Restart the backend'),
      );
    });

    it('tells the operator to activate and run the three SQL objects and warns that inserts fail without them', async () => {
      const banner = squash(await installBusinessPartnerPortal(buildContext()));

      for (const name of [
        '0005_create_purchase_invoice_header_invoice_number_sequence',
        'business_partner_portal_set_purchase_invoice_header_invoice_number',
        'business_partner_portal_trg_set_purchase_invoice_header_invoice_number',
        'POST /tools/migration/run-scripts',
        'POST /tools/procedure/run-scripts',
      ]) {
        expect(banner, name).to.include(name);
      }

      expect(banner).to.match(/every (purchase )?invoice insert fails/i);
      expect(banner).to.include('isActive = true');
    });
  });
});
