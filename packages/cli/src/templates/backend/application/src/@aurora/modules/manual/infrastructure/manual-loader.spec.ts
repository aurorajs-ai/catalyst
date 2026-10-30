import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadManualCatalog } from './manual-loader.js';

const chapter = (id: string) => ({
  id,
  title: `Chapter ${id}`,
  route: null,
  permission: null,
  sectionIds: [`${id}#intro`],
  tour: null,
});

const section = (chapterId: string) => ({
  id: `${chapterId}#intro`,
  chapterId,
  route: null,
  permission: null,
  title: 'Intro',
  html: '<p>Hello</p>',
  text: 'Hello',
});

describe('loadManualCatalog', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'aurora-manual-loader-'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('returns an empty catalog when the directory does not exist', () => {
    const catalog = loadManualCatalog(join(dir, 'does-not-exist'));

    expect(catalog.size).toBe(0);
  });

  it('returns an empty catalog when the directory has no manual files', () => {
    writeFileSync(join(dir, 'unrelated.json'), '{}');

    expect(loadManualCatalog(dir).size).toBe(0);
  });

  it('loads the index and the sections of every language found', () => {
    writeFileSync(join(dir, 'manual-index.es.json'), JSON.stringify([chapter('a')]));
    writeFileSync(join(dir, 'manual.es.json'), JSON.stringify([section('a')]));
    writeFileSync(join(dir, 'manual-index.en.json'), JSON.stringify([chapter('b')]));
    writeFileSync(join(dir, 'manual.en.json'), JSON.stringify([section('b')]));

    const catalog = loadManualCatalog(dir);

    expect([...catalog.keys()].sort()).toEqual(['en', 'es']);
    expect(catalog.get('es')?.index.map((entry) => entry.id)).toEqual(['a']);
    expect(catalog.get('en')?.sections.map((entry) => entry.chapterId)).toEqual(['b']);
  });

  it('throws on a malformed JSON file instead of treating the language as empty', () => {
    writeFileSync(join(dir, 'manual-index.es.json'), '{ not json');
    writeFileSync(join(dir, 'manual.es.json'), '[]');

    expect(() => loadManualCatalog(dir)).toThrow(SyntaxError);
  });

  it('throws when a language has an index but no sections file', () => {
    writeFileSync(join(dir, 'manual-index.es.json'), JSON.stringify([chapter('a')]));

    expect(() => loadManualCatalog(dir)).toThrow();
  });
});
