import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { arch, cpus, hostname, platform, release, totalmem } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { LoadConfig } from './load-config.js';
import type { LoadStats } from './load-stats.js';

/** Bump when the shape of a result file changes: a comparison tool keys on it. */
export const LOAD_RESULT_SCHEMA_VERSION = 1;

/** The machine facts a run records, behind an interface so a unit test can fake them. */
export interface LoadSystemProbe {
  gitCommit(): string;
  hostname(): string;
  platform(): string;
  arch(): string;
  release(): string;
  cpus(): Array<{ model: string }>;
  totalMemoryBytes(): number;
  nodeVersion(): string;
  now(): Date;
}

export const defaultLoadSystemProbe: LoadSystemProbe = {
  gitCommit: () => {
    try {
      return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    } catch {
      return 'unknown';
    }
  },
  hostname,
  platform,
  arch,
  release,
  cpus,
  totalMemoryBytes: totalmem,
  nodeVersion: () => process.version,
  now: () => new Date(),
};

export interface LoadRunMetadataInput {
  /** Result of `SELECT version()` on the database under test. */
  postgresVersion: string;
  config: Pick<LoadConfig, 'invoiceCount' | 'peakDocuments' | 'ocrLatencyMs' | 'stepTwoLatencyMs'>;
  /** Worker concurrency in effect per queue name; empty when the spec measures no queue. */
  queueConcurrency: Record<string, number>;
}

export interface LoadRunMetadata extends LoadRunMetadataInput {
  gitCommit: string;
  date: string;
  hostname: string;
  os: { platform: string; arch: string; release: string };
  cpu: { model: string; count: number };
  totalMemoryBytes: number;
  nodeVersion: string;
}

export interface LoadScenarioResult {
  scenario: string;
  /** Milliseconds. */
  stats: LoadStats;
}

/** Result of `purchase-invoice-list.load-spec.ts`. */
export interface PurchaseInvoiceListLoadResults {
  tableRowCount: number;
  scenarios: LoadScenarioResult[];
}

/** Result of `document-extraction-queue.load-spec.ts`; every duration is in milliseconds. */
export interface DocumentExtractionQueueLoadResults {
  documents: number;
  /** From the start of the burst to the last job finished in any measured queue. */
  drainTimeMs: number;
  /** From the start of the burst to the last extraction job finished. */
  extractionDrainTimeMs: number;
  documentsPerMinute: number;
  failedJobs: number;
  /** One entry per queue that processed jobs, keyed by queue name. */
  queues: Record<
    string,
    { jobs: number; failed: number; waitMs: LoadStats | null; processingMs: LoadStats | null }
  >;
}

export interface LoadResultFile<TResults> {
  schemaVersion: typeof LOAD_RESULT_SCHEMA_VERSION;
  spec: string;
  metadata: LoadRunMetadata;
  results: TResults;
}

export function collectRunMetadata(
  input: LoadRunMetadataInput,
  system: LoadSystemProbe = defaultLoadSystemProbe,
): LoadRunMetadata {
  const processors = system.cpus();

  return {
    gitCommit: system.gitCommit(),
    date: system.now().toISOString(),
    hostname: system.hostname(),
    os: { platform: system.platform(), arch: system.arch(), release: system.release() },
    cpu: { model: processors[0]?.model ?? 'unknown', count: processors.length },
    totalMemoryBytes: system.totalMemoryBytes(),
    nodeVersion: system.nodeVersion(),
    postgresVersion: input.postgresVersion,
    config: input.config,
    queueConcurrency: input.queueConcurrency,
  };
}

const DEFAULT_RESULTS_DIRECTORY = join(dirname(fileURLToPath(import.meta.url)), '..', 'results');

/** Writes `<directory>/<spec>-<ISO timestamp>.json` (colons replaced by dashes) and returns its path. */
export function writeLoadResult<TResults>(
  spec: string,
  input: LoadRunMetadataInput,
  results: TResults,
  options: { directory?: string; system?: LoadSystemProbe } = {},
): string {
  const { directory = DEFAULT_RESULTS_DIRECTORY, system = defaultLoadSystemProbe } = options;
  const metadata = collectRunMetadata(input, system);
  const file: LoadResultFile<TResults> = {
    schemaVersion: LOAD_RESULT_SCHEMA_VERSION,
    spec,
    metadata,
    results,
  };

  mkdirSync(directory, { recursive: true });
  const path = join(directory, `${spec}-${metadata.date.replaceAll(':', '-')}.json`);
  writeFileSync(path, `${JSON.stringify(file, null, 2)}\n`);

  return path;
}
