/**
 * Behavior contract of `./navigation-i18n.mjs`: a frontend package ships the `navigation.<Key>`
 * translations of its own bounded contexts, read from the monorepo dictionaries, and fails loud
 * when a referenced key has no translation. Every test runs the REAL function on a tmp tree.
 *
 * Runner: `node --test scripts/packager/lib/navigation-i18n.test.mjs` (or `pnpm test:packager`).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { collectNavigationKeys, writeNavigationI18nFragment } from './navigation-i18n.mjs';

function makeTmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'navigation-i18n-'));
}

function writeTree(root, files) {
  for (const [relative, content] of Object.entries(files)) {
    const target = path.join(root, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, typeof content === 'string' ? content : JSON.stringify(content));
  }
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

describe('collectNavigationKeys', () => {
  it('collects keys written as string literals in .ts and .html files, in any quote style', async () => {
    const root = makeTmpDir();
    writeTree(root, {
      'bc/a.ts': "const a = { title: 'navigation.Alpha' }; const b = \"navigation.Beta\";",
      'bc/deep/c.ts': 'const c = `navigation.Gamma`;',
      'bc/d.html': "<span>{{ t('navigation.Delta') }}</span>",
    });

    const keys = await collectNavigationKeys([path.join(root, 'bc')]);

    assert.deepEqual([...keys].sort(), ['Alpha', 'Beta', 'Delta', 'Gamma']);
  });

  it('ignores spec files and file names that merely contain "navigation."', async () => {
    const root = makeTmpDir();
    writeTree(root, {
      'bc/real.ts':
        "import { x } from './production-planning.navigation.ts'; const a = 'navigation.Real';",
      'bc/real.spec.ts': "expect(title).toBe('navigation.OnlyInSpec');",
    });

    const keys = await collectNavigationKeys([path.join(root, 'bc')]);

    assert.deepEqual([...keys], ['Real']);
  });
});

describe('writeNavigationI18nFragment', () => {
  function setup({ en, es }) {
    const root = makeTmpDir();
    writeTree(root, {
      'src/bc/nav.ts': "export const t = ['navigation.Alpha', 'navigation.Beta'];",
      'dict/en.json': en,
      'dict/es.json': es,
    });
    return {
      root,
      options: {
        sourceDirs: [path.join(root, 'src/bc')],
        dictionaryDir: path.join(root, 'dict'),
        outDir: path.join(root, 'out/bc'),
      },
    };
  }

  it('writes one fragment per language with only the referenced keys and their real values', async () => {
    const { root, options } = setup({
      en: { Alpha: 'Alpha', Beta: 'Beta', Unrelated: 'Unrelated' },
      es: { Alpha: 'Alfa', Beta: 'Beta es', Unrelated: 'Sin relación' },
    });

    await writeNavigationI18nFragment(options);

    assert.deepEqual(readJson(path.join(root, 'out/bc/en.json')), { Alpha: 'Alpha', Beta: 'Beta' });
    assert.deepEqual(readJson(path.join(root, 'out/bc/es.json')), { Alpha: 'Alfa', Beta: 'Beta es' });
  });

  it('throws naming the key and the language when a referenced key is missing from a dictionary', async () => {
    const { options } = setup({
      en: { Alpha: 'Alpha', Beta: 'Beta' },
      es: { Alpha: 'Alfa' },
    });

    await assert.rejects(writeNavigationI18nFragment(options), /Beta.*es\.json|es\.json.*Beta/s);
  });
});
