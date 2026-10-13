import fse from 'fs-extra';
import fg from 'fast-glob';

const LANGS = ['en', 'es'];
const DICTIONARY_DIR = 'frontend/public/i18n/navigation';
const FRAGMENTS_ROOT = 'packages/cli/src/templates/frontend/navigation-i18n';

// Only a key inside a string literal is a translation key: a bare `navigation.` also matches file
// names in import specifiers (`production-planning.navigation.ts`).
const REFERENCE = /(['"`])navigation\.([A-Za-z0-9_]+)\1/g;

/**
 * Every `navigation.<Key>` translation key referenced by the non-spec `.ts`/`.html` files under
 * the given directories. Specs pin dev-only keys and assert on the NavItem title, not on a value.
 */
export async function collectNavigationKeys(sourceDirs) {
  const keys = new Set();
  for (const dir of sourceDirs) {
    const files = await fg(['**/*.ts', '**/*.html', '!**/*.spec.ts'], { cwd: dir, dot: true });
    for (const file of files) {
      const content = await fse.readFile(`${dir}/${file}`, 'utf8');
      for (const match of content.matchAll(REFERENCE)) keys.add(match[2]);
    }
  }
  return keys;
}

/**
 * Write the navigation i18n fragment of a frontend package: per language, ONLY the keys its
 * bounded contexts reference, with their real values from the monorepo dictionaries. The scaffold
 * prunes `navigation/*.json` to its own keys, so `catalyst add` merges this fragment back.
 *
 * Fails loud when a referenced key is missing from a dictionary: the sidebar would show a raw key.
 * The fragment lands beside the package tree (never inside it), so the verbatim copy into the
 * consumer's `frontend/` cannot overwrite the consumer's dictionary.
 */
export async function writeNavigationI18nFragment({
  sourceDirs,
  packageFolder,
  dictionaryDir = DICTIONARY_DIR,
  outDir = `${FRAGMENTS_ROOT}/${packageFolder}`,
}) {
  const keys = [...(await collectNavigationKeys(sourceDirs))].sort();
  for (const lang of LANGS) {
    const dictionary = await fse.readJson(`${dictionaryDir}/${lang}.json`);
    const missing = keys.filter((key) => !(key in dictionary));
    if (missing.length > 0) {
      throw new Error(
        `Packager regression: ${dictionaryDir}/${lang}.json has no translation for ` +
          `navigation.${missing.join(', navigation.')} (referenced by ${sourceDirs.join(', ')}).`,
      );
    }
    const fragment = Object.fromEntries(keys.map((key) => [key, dictionary[key]]));
    await fse.outputJson(`${outDir}/${lang}.json`, fragment, { spaces: 2 });
  }
  console.log(`✓ Wrote navigation i18n fragment — ${keys.length} keys → ${outDir}`);
}
