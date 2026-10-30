/**
 * `registerQueuesInQueueRegistry`: a package that owns BullMQ queues adds them to the
 * inspectable-queue registry the `queue-manager` package ships (`@app/queue-manager/
 * queue-registry.providers.ts`): names, retention and worker concurrency. Additive and idempotent:
 * another package's entries stay.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { PackageInstallerContext } from '../../../src/generator/packages/package-installer.js';

import { registerQueuesInQueueRegistry } from '../../../src/generator/packages/package-helpers.js';

/** The registry exactly as `scripts/packager/backend/queue-manager.mjs` ships it: empty. */
const EMPTY_REGISTRY = `/**
 * QUEUE_REGISTRY_PROVIDERS — shipped EMPTY by queue-manager.
 */
import { Provider } from '@nestjs/common';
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

const SAP_CONSTANTS_PATH = '@config/bullmq/sap-queue.constants.js';
const SAP_QUEUES = [
  {
    completedRetention: 'SAP_SYNC_COMPLETED_RETENTION',
    concurrency: 'SAP_SYNC_CONCURRENCY',
    failedRetention: 'SAP_SYNC_FAILED_RETENTION',
    name: 'SAP_SYNC_QUEUE',
  },
  {
    completedRetention: 'SAP_PULL_COMPLETED_RETENTION',
    concurrency: 'SAP_PULL_CONCURRENCY',
    failedRetention: 'SAP_PULL_FAILED_RETENTION',
    name: 'SAP_PULL_QUEUE',
  },
];

const PORTAL_CONSTANTS_PATH = '@config/bullmq/business-partner-portal-queue.constants.js';
const PORTAL_QUEUES = [
  {
    completedRetention: 'BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_COMPLETED_RETENTION',
    concurrency: 'BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_CONCURRENCY',
    failedRetention: 'BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_FAILED_RETENTION',
    name: 'BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE',
  },
];

const squash = (text: string) => text.replaceAll(/\s+/g, ' ');

describe('package-helpers — registerQueuesInQueueRegistry', () => {
  let backendDir: string;
  const registryPath = () => join(backendDir, 'src', '@app', 'queue-manager', 'queue-registry.providers.ts');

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
      codeWriterFor() {
        throw new Error('not used');
      },
      cwd: backendDir,
      async exec() {},
      async install() {},
      project,
      sourceFile: (...segments: string[]) =>
        project.addSourceFileAtPath(join(backendDir, 'src', ...segments)),
    };
  }

  const read = () => fs.readFileSync(registryPath(), 'utf8');

  beforeEach(() => {
    backendDir = join(fs.mkdtempSync(join(tmpdir(), 'aurora-queue-registry-')), 'backend');
    fs.mkdirSync(join(backendDir, 'src', '@app', 'queue-manager'), { recursive: true });
    fs.writeFileSync(registryPath(), EMPTY_REGISTRY, 'utf8');
  });

  afterEach(() => {
    fs.rmSync(join(backendDir, '..'), { force: true, recursive: true });
  });

  it('on the empty registry: imports the constants, lists the names, adds the retention and concurrency entries', () => {
    registerQueuesInQueueRegistry(buildContext(), {
      constantsImportPath: SAP_CONSTANTS_PATH,
      queues: SAP_QUEUES,
    });

    const text = squash(read());
    expect(text).to.contain(
      "import { SAP_PULL_COMPLETED_RETENTION, SAP_PULL_CONCURRENCY, SAP_PULL_FAILED_RETENTION, SAP_PULL_QUEUE, SAP_SYNC_COMPLETED_RETENTION, SAP_SYNC_CONCURRENCY, SAP_SYNC_FAILED_RETENTION, SAP_SYNC_QUEUE } from '@config/bullmq/sap-queue.constants.js';",
    );
    expect(text).to.contain('useValue: [SAP_SYNC_QUEUE, SAP_PULL_QUEUE] as string[]');
    expect(text).to.contain(
      '[SAP_SYNC_QUEUE]: { completed: SAP_SYNC_COMPLETED_RETENTION, failed: SAP_SYNC_FAILED_RETENTION }',
    );
    expect(text).to.contain(
      '[SAP_PULL_QUEUE]: { completed: SAP_PULL_COMPLETED_RETENTION, failed: SAP_PULL_FAILED_RETENTION }',
    );
    expect(text).to.contain(
      'useValue: { [SAP_SYNC_QUEUE]: SAP_SYNC_CONCURRENCY, [SAP_PULL_QUEUE]: SAP_PULL_CONCURRENCY } satisfies Record<string, number>',
    );
    expect(text).to.contain('satisfies Record<string, QueueRetentionPolicy>');
    expect(text).to.not.contain('useValue: {} satisfies');
  });

  it('on a registry another package already extended: keeps its entries and appends its own', () => {
    registerQueuesInQueueRegistry(buildContext(), {
      constantsImportPath: SAP_CONSTANTS_PATH,
      queues: SAP_QUEUES,
    });

    registerQueuesInQueueRegistry(buildContext(), {
      constantsImportPath: PORTAL_CONSTANTS_PATH,
      queues: PORTAL_QUEUES,
    });

    const text = squash(read());
    expect(text).to.contain(
      'useValue: [SAP_SYNC_QUEUE, SAP_PULL_QUEUE, BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE] as string[]',
    );
    expect(text).to.contain('[SAP_SYNC_QUEUE]: {');
    expect(text).to.contain(
      '[BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE]: { completed: BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_COMPLETED_RETENTION, failed: BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_FAILED_RETENTION }',
    );
    expect(text).to.contain(
      '[SAP_PULL_QUEUE]: SAP_PULL_CONCURRENCY, [BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE]: BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_CONCURRENCY }',
    );
    expect(text).to.contain("from '@config/bullmq/sap-queue.constants.js'");
    expect(text).to.contain("from '@config/bullmq/business-partner-portal-queue.constants.js'");
  });

  it('is idempotent: a second identical run leaves the file byte-identical', () => {
    const options = { constantsImportPath: SAP_CONSTANTS_PATH, queues: SAP_QUEUES };
    registerQueuesInQueueRegistry(buildContext(), options);
    const firstRun = read();

    registerQueuesInQueueRegistry(buildContext(), options);

    expect(read()).to.equal(firstRun);
  });
});
