import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { validateCatalog, validateReferences, validateSchema, type RawProcessFile } from './validate';

const FILE = 'blueprint/iam/processes.yaml';

const validProcess = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'grant-access',
  goal: 'Dar acceso a una persona',
  steps: [{ screen: 'iam.role', optional: true }, { screen: 'iam.account' }],
  rules: [],
  status: 'active',
  ...overrides,
});

const schemaErrors = (document: unknown): string[] => validateSchema(FILE, document);

describe('validateSchema', () => {
  it('accepts a valid catalog with an optional step', () => {
    assert.deepEqual(schemaErrors({ processes: [validProcess()] }), []);
  });

  it('rejects a top-level key other than processes', () => {
    const errors = schemaErrors({ processes: [validProcess()], extra: 1 });
    assert.equal(errors.length, 1);
    assert.match(errors[0], /iam\/processes\.yaml/);
    assert.match(errors[0], /extra/);
  });

  it('rejects processes that is not a list', () => {
    assert.equal(schemaErrors({ processes: {} }).length, 1);
  });

  it('rejects an unknown process key naming file, id and key', () => {
    const [error] = schemaErrors({ processes: [validProcess({ owner: 'me' })] });
    assert.match(error, /iam\/processes\.yaml/);
    assert.match(error, /grant-access/);
    assert.match(error, /owner/);
  });

  it('rejects a missing process key', () => {
    const process = validProcess();
    delete process.rules;
    const [error] = schemaErrors({ processes: [process] });
    assert.match(error, /rules/);
  });

  it('rejects an empty or non-string goal', () => {
    assert.equal(schemaErrors({ processes: [validProcess({ goal: '' })] }).length, 1);
    assert.equal(schemaErrors({ processes: [validProcess({ goal: 3 })] }).length, 1);
  });

  it('rejects empty or non-list steps', () => {
    assert.equal(schemaErrors({ processes: [validProcess({ steps: [] })] }).length, 1);
    assert.equal(schemaErrors({ processes: [validProcess({ steps: 'iam.role' })] }).length, 1);
  });

  it('rejects a step with an unknown key naming the key', () => {
    const [error] = schemaErrors({ processes: [validProcess({ steps: [{ screen: 'iam.role', operation: 'create' }] })] });
    assert.match(error, /grant-access/);
    assert.match(error, /operation/);
  });

  it('rejects a step without screen or with a non-boolean optional', () => {
    assert.equal(schemaErrors({ processes: [validProcess({ steps: [{ optional: true }] })] }).length, 1);
    assert.equal(schemaErrors({ processes: [validProcess({ steps: [{ screen: 'iam.role', optional: 'yes' }] })] }).length, 1);
  });

  it('rejects rules that is not a list of strings', () => {
    assert.equal(schemaErrors({ processes: [validProcess({ rules: 'BR-X' })] }).length, 1);
    assert.equal(schemaErrors({ processes: [validProcess({ rules: [1] })] }).length, 1);
  });

  it('rejects a status outside planned, active and retired', () => {
    const [error] = schemaErrors({ processes: [validProcess({ status: 'draft' })] });
    assert.match(error, /status/);
    for (const status of ['planned', 'active', 'retired']) {
      assert.deepEqual(schemaErrors({ processes: [validProcess({ status })] }), []);
    }
  });

  it('rejects an id that is not kebab-case', () => {
    assert.equal(schemaErrors({ processes: [validProcess({ id: 'GrantAccess' })] }).length, 1);
    assert.equal(schemaErrors({ processes: [validProcess({ id: 'grant_access' })] }).length, 1);
  });
});

const context = {
  navigationUrls: new Set(['/iam/role', '/iam/account', '/tools/mailbox']),
  rulesById: {
    'BR-IAM-ACCOUNT-001': { state: 'active' },
    'BR-TOOLS-MAILBOX-003': { state: 'derogated' },
  },
};

const file = (bc: string, processes: Record<string, unknown>[]): RawProcessFile => ({
  bc,
  file: `blueprint/${bc}/processes.yaml`,
  document: { processes },
});

describe('validateReferences', () => {
  it('accepts valid references', () => {
    const process = validProcess({ rules: ['BR-IAM-ACCOUNT-001'] });
    assert.deepEqual(validateReferences([file('iam', [process])], context), []);
  });

  it('fails on a duplicate id within one bounded context naming both entries', () => {
    const errors = validateReferences([file('iam', [validProcess(), validProcess()])], context);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /grant-access/);
    assert.match(errors[0], /#1/);
    assert.match(errors[0], /#2/);
  });

  it('passes the same id in two bounded contexts', () => {
    const iam = file('iam', [validProcess({ id: 'review-access' })]);
    const tools = file('tools', [validProcess({ id: 'review-access', steps: [{ screen: 'tools.mailbox' }] })]);
    assert.deepEqual(validateReferences([iam, tools], context), []);
  });

  it('fails on a screen absent from the navigation tree', () => {
    const [error] = validateReferences([file('iam', [validProcess({ steps: [{ screen: 'iam.user' }] })])], context);
    assert.match(error, /iam\/processes\.yaml/);
    assert.match(error, /grant-access/);
    assert.match(error, /iam\.user/);
  });

  it('fails on a screen of another bounded context', () => {
    const [error] = validateReferences([file('iam', [validProcess({ steps: [{ screen: 'tools.mailbox' }] })])], context);
    assert.match(error, /tools\.mailbox/);
  });

  it('fails on a rule absent from the index', () => {
    const [error] = validateReferences([file('iam', [validProcess({ rules: ['BR-IAM-NOPE-001'] })])], context);
    assert.match(error, /grant-access/);
    assert.match(error, /BR-IAM-NOPE-001/);
  });

  it('fails on a derogated rule', () => {
    const [error] = validateReferences([file('iam', [validProcess({ rules: ['BR-TOOLS-MAILBOX-003'] })])], context);
    assert.match(error, /BR-TOOLS-MAILBOX-003/);
    assert.match(error, /derogated/);
  });

  it('passes a planned process over a screen not yet in the navigation tree', () => {
    const process = validProcess({ status: 'planned', steps: [{ screen: 'iam.user' }] });
    assert.deepEqual(validateReferences([file('iam', [process])], context), []);
  });

  it('passes a retired process over a screen no longer in the navigation tree', () => {
    const process = validProcess({ status: 'retired', steps: [{ screen: 'iam.user' }] });
    assert.deepEqual(validateReferences([file('iam', [process])], context), []);
  });

  it('keeps the screen shape check for planned and retired processes', () => {
    for (const status of ['planned', 'retired']) {
      const other = validProcess({ status, steps: [{ screen: 'tools.mailbox' }] });
      assert.equal(validateReferences([file('iam', [other])], context).length, 1, `${status}: other bc`);
      const deep = validProcess({ status, steps: [{ screen: 'iam.role.extra' }] });
      assert.equal(validateReferences([file('iam', [deep])], context).length, 1, `${status}: extra segment`);
    }
  });

  it('fails an unknown rule for every status', () => {
    for (const status of ['planned', 'active', 'retired']) {
      const errors = validateReferences([file('iam', [validProcess({ status, rules: ['BR-IAM-NOPE-001'] })])], context);
      assert.equal(errors.length, 1, status);
    }
  });

  it('fails a derogated rule only for an active process', () => {
    const errorsFor = (status: string): string[] =>
      validateReferences([file('iam', [validProcess({ status, rules: ['BR-TOOLS-MAILBOX-003'] })])], context);
    assert.equal(errorsFor('active').length, 1);
    assert.deepEqual(errorsFor('retired'), []);
    assert.deepEqual(errorsFor('planned'), []);
  });
});

describe('validateCatalog', () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  const makeBlueprint = (files: Record<string, string>): string => {
    const dir = mkdtempSync(join(tmpdir(), 'processes-'));
    dirs.push(dir);
    for (const [bc, content] of Object.entries(files)) {
      mkdirSync(join(dir, bc), { recursive: true });
      if (content) writeFileSync(join(dir, bc, 'processes.yaml'), content);
    }
    return dir;
  };

  it('passes and counts 0 files when no bounded context declares processes', () => {
    const blueprintDir = makeBlueprint({ iam: '', tools: '' });
    assert.deepEqual(validateCatalog({ blueprintDir, ...context }), { files: 0, errors: [] });
  });

  it('reads each processes.yaml and reports its errors', () => {
    const yaml = [
      'processes:',
      '  - id: grant-access',
      '    goal: Dar acceso',
      '    steps:',
      '      - screen: iam.user',
      '    rules: []',
      '    status: active',
      '',
    ].join('\n');
    const result = validateCatalog({ blueprintDir: makeBlueprint({ iam: yaml }), ...context });
    assert.equal(result.files, 1);
    assert.equal(result.errors.length, 1);
    assert.match(result.errors[0], /iam\.user/);
  });

  it('reports a file that is not valid YAML', () => {
    const result = validateCatalog({ blueprintDir: makeBlueprint({ iam: 'processes: [' }), ...context });
    assert.equal(result.errors.length, 1);
    assert.match(result.errors[0], /iam\/processes\.yaml/);
  });
});
