/**
 * i18n completeness of the queue load widgets: every key the widgets use must exist in BOTH `es`
 * and `en`, otherwise Transloco silently renders the raw key in the missing language. The state
 * and range keys come from the same maps the components read, so a renamed key breaks here.
 */
import { describe, expect, it } from 'vitest';
import { QUEUE_LOAD_RANGE_OPTIONS, QUEUE_LOAD_STATE_LABEL_KEY } from './queue-load.types';

interface MinimalNodeFs {
  readFileSync(path: string, encoding: string): string;
}

async function readNodeFs(): Promise<MinimalNodeFs> {
  const specifier = ['node', 'fs'].join(':');
  return (await import(specifier)) as unknown as MinimalNodeFs;
}

function hasKey(tree: Record<string, unknown>, dotPath: string): boolean {
  let node: unknown = tree;
  for (const segment of dotPath.split('.')) {
    if (typeof node !== 'object' || node === null || !(segment in node)) {
      return false;
    }
    node = (node as Record<string, unknown>)[segment];
  }
  return typeof node === 'string';
}

const SCOPE_PREFIX = 'queue-manager.';

const QUEUE_MANAGER_KEYS = [
  ...Object.values(QUEUE_LOAD_STATE_LABEL_KEY),
  ...QUEUE_LOAD_RANGE_OPTIONS.map((option) => option.labelKey),
  'queue-manager.load.Error',
  'queue-manager.load.worst.Queue',
  'queue-manager.load.worst.State',
  'queue-manager.load.worst.Pending',
  'queue-manager.load.worst.TimeToDrain',
].map((key) => key.slice(SCOPE_PREFIX.length));

const DASHBOARD_KEYS = [
  'widgets.queueManager.QueueLoad',
  'widgets.queueManager.QueueLoadDescription',
  'widgets.queueManager.QueueLoadHistory',
  'widgets.queueManager.QueueLoadHistoryDescription',
];

async function readCatalog(scope: string, lang: string): Promise<Record<string, unknown>> {
  const fs = await readNodeFs();
  return JSON.parse(fs.readFileSync(`public/i18n/${scope}/${lang}.json`, 'utf-8'));
}

describe.each([
  ['queue-manager', QUEUE_MANAGER_KEYS],
  ['dashboard', DASHBOARD_KEYS],
])('queue load widget keys in the %s scope', (scope, keys) => {
  it.each(keys)('%s exists in en.json and es.json', async (key) => {
    expect(hasKey(await readCatalog(scope, 'en'), key), `en.json is missing "${key}"`).toBe(true);
    expect(hasKey(await readCatalog(scope, 'es'), key), `es.json is missing "${key}"`).toBe(true);
  });
});

describe('queue load widget Spanish copy', () => {
  it('uses the agreed labels', async () => {
    const queueManager = await readCatalog('queue-manager', 'es');
    const dashboard = await readCatalog('dashboard', 'es');
    const read = (tree: Record<string, unknown>, path: string) =>
      path.split('.').reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], tree);

    expect(read(dashboard, 'widgets.queueManager.QueueLoad')).toBe('Carga de las colas');
    expect(read(dashboard, 'widgets.queueManager.QueueLoadHistory')).toBe('Ocupación por hora');
    expect(
      ['Relaxed', 'Busy', 'Saturated', 'NoWorkers'].map((k) =>
        read(queueManager, `load.state.${k}`),
      ),
    ).toEqual(['Holgada', 'Ocupada', 'Saturada', 'Sin workers']);
    expect(
      ['Day1', 'Days7', 'Days15', 'Days30'].map((k) => read(queueManager, `load.range.${k}`)),
    ).toEqual(['1 d', '7 d', '15 d', '30 d']);
  });
});
