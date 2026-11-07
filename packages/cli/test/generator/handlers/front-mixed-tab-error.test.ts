/**
 * A form tab that mixes fields and a relation section is a generation error
 * (fail fast, before any file is written): the YAML declares the tab, the
 * framework never guesses where the relation section should go. Tabs that hold
 * only fields or only relation sections pass, and dialog mode ignores tabs.
 */

import { expect } from 'chai';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { validateMixedFormTabs } from '../../../src/generator/handlers/front.handler.js';

const FIXTURES_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../codegen/frontend/__fixtures__',
);

function validate(module: string): void {
  const originalCwd = process.cwd();
  try {
    process.chdir(FIXTURES_DIR);
    validateMixedFormTabs(loadSchema('iam', module));
  } finally {
    process.chdir(originalCwd);
  }
}

describe('front.handler — mixed field/relation tab error', () => {
  it('throws, naming module, tab, relation properties and the remedy', () => {
    let error: Error | undefined;
    try {
      validate('tab-scoped-emission');
    } catch (error_) {
      error = error_ as Error;
    }

    expect(error?.message).to.contain('[widget.tab ERROR]');
    expect(error?.message).to.contain('iam/tab-scoped-emission');
    expect(error?.message).to.contain("'general'");
    expect(error?.message).to.contain('its own tab id');
  });

  it('passes when every tab is only fields or only relation sections', () => {
    expect(() => validate('relation-tabs')).to.not.throw();
  });
});
