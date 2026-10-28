import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  collectRunMetadata,
  LOAD_RESULT_SCHEMA_VERSION,
  writeLoadResult,
  type LoadSystemProbe,
} from './load-results.js';

const fakeSystem: LoadSystemProbe = {
  gitCommit: () => 'abc1234',
  hostname: () => 'load-box',
  platform: () => 'darwin',
  arch: () => 'arm64',
  release: () => '25.6.0',
  cpus: () => [{ model: 'Apple M3' }, { model: 'Apple M3' }, { model: 'Apple M3' }],
  totalMemoryBytes: () => 17_179_869_184,
  nodeVersion: () => 'v24.1.0',
  now: () => new Date('2026-10-28T10:15:30.123Z'),
};

const input = {
  postgresVersion: 'PostgreSQL 14.10',
  config: { invoiceCount: 5000, peakDocuments: 500, ocrLatencyMs: 2000, stepTwoLatencyMs: 3000 },
  queueConcurrency: { 'document-extraction': 1 },
};

describe('collectRunMetadata', () => {
  it('records commit, date, host, OS, CPU, memory, Node, Postgres, volume, latencies and concurrency', () => {
    expect(collectRunMetadata(input, fakeSystem)).toEqual({
      gitCommit: 'abc1234',
      date: '2026-10-28T10:15:30.123Z',
      hostname: 'load-box',
      os: { platform: 'darwin', arch: 'arm64', release: '25.6.0' },
      cpu: { model: 'Apple M3', count: 3 },
      totalMemoryBytes: 17_179_869_184,
      nodeVersion: 'v24.1.0',
      postgresVersion: 'PostgreSQL 14.10',
      config: input.config,
      queueConcurrency: { 'document-extraction': 1 },
    });
  });

  it('survives a machine that reports no CPU', () => {
    const metadata = collectRunMetadata(input, { ...fakeSystem, cpus: () => [] });

    expect(metadata.cpu).toEqual({ model: 'unknown', count: 0 });
  });
});

describe('writeLoadResult', () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'aurora-load-results-'));
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it('writes <spec>-<ISO timestamp>.json with a stable envelope', () => {
    const results = { scenarios: [{ scenario: 'default page', stats: { count: 1 } }] };

    const path = writeLoadResult('purchase-invoice-list', input, results, {
      directory,
      system: fakeSystem,
    });

    expect(path).toBe(join(directory, 'purchase-invoice-list-2026-10-28T10-15-30.123Z.json'));
    const written = JSON.parse(readFileSync(path, 'utf8'));
    expect(written).toEqual({
      schemaVersion: LOAD_RESULT_SCHEMA_VERSION,
      spec: 'purchase-invoice-list',
      metadata: collectRunMetadata(input, fakeSystem),
      results,
    });
  });

  it('creates the results directory when it does not exist', () => {
    const nested = join(directory, 'does', 'not', 'exist');

    const path = writeLoadResult(
      'document-extraction-queue',
      input,
      {},
      {
        directory: nested,
        system: fakeSystem,
      },
    );

    expect(JSON.parse(readFileSync(path, 'utf8')).spec).toBe('document-extraction-queue');
  });
});
