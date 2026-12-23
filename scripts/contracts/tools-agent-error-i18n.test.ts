/**
 * Cross-side contract: the `tools.error.agent*` keys and `params` the backend sends from the agent
 * manager ↔ the frontend `tools` catalog.
 *
 * Runner: `node --import tsx --test "scripts/contracts/**\/*.test.ts"` (pnpm test:contracts).
 *
 * The screens translate the key with the params of the body, so a missing key reaches the person as
 * a raw key and a placeholder the backend does not send as a hole in the sentence.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const ERRORS_FILE = 'backend/src/@app/tools/agent/domain/tools-agent-errors.function.ts';

const read = (file: string) => fs.readFileSync(path.join(REPO_ROOT, file), 'utf8');

// Each factory builds one body: its key, then the names of the params object when it sends one.
const errors = read(ERRORS_FILE)
  .split('export function ')
  .slice(1)
  .map((source) => {
    const key = /'(agent\w+)'/.exec(source)![1];
    // The object closing the call of `body`; a `${...}` of a message is not one.
    const params = /(?<!\$)\{([\w\s,:]*)\}\s*,?\s*\)/.exec(source.slice(source.indexOf('body(')));

    return {
      key,
      params: (params?.[1] ?? '')
        .split(',')
        .map((entry) => entry.split(':')[0].trim())
        .filter(Boolean)
        .sort(),
    };
  });

describe('tools agent errors ↔ frontend catalog', () => {
  it('reads every factory of the backend', () => {
    assert.ok(errors.length > 25, `only ${errors.length} errors found`);
    assert.deepEqual(errors.find(({ key }) => key === 'agentCaseInvalid')?.params, [
      'detail',
      'name',
    ]);
    assert.deepEqual(errors.find(({ key }) => key === 'agentActivationRegression')?.params, [
      'fields',
    ]);
  });

  for (const locale of ['en', 'es']) {
    const catalog = JSON.parse(read(`frontend/public/i18n/tools/${locale}.json`)).error as Record<
      string,
      string
    >;

    for (const { key, params } of errors) {
      it(`${locale}: tools.error.${key} shows the values the backend sends`, () => {
        assert.equal(typeof catalog[key], 'string', `tools.error.${key} is missing in ${locale}`);
        const used = [...catalog[key].matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((match) => match[1]);
        assert.deepEqual([...new Set(used)].sort(), params);
      });
    }
  }
});
