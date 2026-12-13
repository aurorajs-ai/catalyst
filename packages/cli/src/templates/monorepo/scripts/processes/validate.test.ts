import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { readActionIds, validateCatalog, validateReferences, validateSchema, type RawProcessFile } from './validate';

const FILE = 'blueprint/iam/processes.yaml';

const validProcess = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'grant-access',
  goal: 'Dar acceso a una persona',
  steps: [{ action: 'create-role', optional: true }, { action: 'create-account' }],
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
    assert.equal(schemaErrors({ processes: [validProcess({ steps: 'create-role' })] }).length, 1);
  });

  it('rejects a step with an unknown key naming the key', () => {
    const [error] = schemaErrors({ processes: [validProcess({ steps: [{ action: 'create-role', operation: 'create' }] })] });
    assert.match(error, /iam\/processes\.yaml/);
    assert.match(error, /grant-access/);
    assert.match(error, /operation/);
  });

  it('rejects a step without action or with a non-boolean optional', () => {
    assert.equal(schemaErrors({ processes: [validProcess({ steps: [{ optional: true }] })] }).length, 1);
    assert.equal(schemaErrors({ processes: [validProcess({ steps: [{ action: 'create-role', optional: 'yes' }] })] }).length, 1);
  });

  it('rejects a step that still declares screen with the migration error', () => {
    const errors = schemaErrors({ processes: [validProcess({ steps: [{ screen: 'iam.role' }] })] });
    assert.equal(errors.length, 1);
    assert.match(errors[0], /iam\/processes\.yaml/);
    assert.match(errors[0], /grant-access/);
    assert.match(errors[0], /step #1/);
    assert.match(errors[0], /"screen" was replaced by "action: <id>"/);
    assert.match(errors[0], /blueprint\/<bc>\/actions\.yaml/);
  });

  it('rejects an action that is not kebab-case for every status', () => {
    for (const status of ['planned', 'active', 'retired']) {
      for (const action of ['CreateRole', 'create_role', '', 3]) {
        const errors = schemaErrors({ processes: [validProcess({ status, steps: [{ action }] })] });
        assert.equal(errors.length, 1, `${status}: ${String(action)}`);
      }
    }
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
  actionIdsByBc: new Map([
    ['iam', new Set(['create-role', 'create-account'])],
    ['tools', new Set(['open-mailboxes'])],
    ['fiscal', new Set(['create-tax'])],
  ]),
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
    const tools = file('tools', [validProcess({ id: 'review-access', steps: [{ action: 'open-mailboxes' }] })]);
    assert.deepEqual(validateReferences([iam, tools], context), []);
  });

  it('fails on an active action the bounded context does not declare', () => {
    const [error] = validateReferences([file('iam', [validProcess({ steps: [{ action: 'create-user' }] })])], context);
    assert.match(error, /iam\/processes\.yaml/);
    assert.match(error, /grant-access/);
    assert.match(error, /create-user/);
  });

  it('fails on an active action that only another bounded context declares', () => {
    const [error] = validateReferences([file('iam', [validProcess({ steps: [{ action: 'create-tax' }] })])], context);
    assert.match(error, /grant-access/);
    assert.match(error, /create-tax/);
  });

  it('fails on an active action when the bounded context has no actions.yaml', () => {
    const errors = validateReferences([file('hub', [validProcess({ steps: [{ action: 'create-role' }] })])], context);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /create-role/);
  });

  it('fails on a rule absent from the index', () => {
    const [error] = validateReferences([file('iam', [validProcess({ rules: ['BR-IAM-NOPE-001'] })])], context);
    assert.match(error, /grant-access/);
    assert.match(error, /BR-IAM-NOPE-001/);
  });

  it('fails on a derogated rule', () => {
    const [error] = validateReferences([file('iam', [validProcess({ rules: ['BR-TOOLS-MAILBOX-003'] })])], context);
    assert.match(error, /grant-access/);
    assert.match(error, /BR-TOOLS-MAILBOX-003/);
    assert.match(error, /derogated/);
  });

  it('passes a planned or retired process over an action not declared', () => {
    for (const status of ['planned', 'retired']) {
      const process = validProcess({ status, steps: [{ action: 'create-user' }] });
      assert.deepEqual(validateReferences([file('iam', [process])], context), [], status);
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
      '      - action: create-user',
      '    rules: []',
      '    status: active',
      '',
    ].join('\n');
    const result = validateCatalog({ blueprintDir: makeBlueprint({ iam: yaml }), ...context });
    assert.equal(result.files, 1);
    assert.equal(result.errors.length, 1);
    assert.match(result.errors[0], /create-user/);
  });

  it('reports a file that is not valid YAML', () => {
    const result = validateCatalog({ blueprintDir: makeBlueprint({ iam: 'processes: [' }), ...context });
    assert.equal(result.errors.length, 1);
    assert.match(result.errors[0], /iam\/processes\.yaml/);
  });
});

describe('readActionIds', () => {
  it('collects the ids of each bounded context and ignores shapes it cannot read', () => {
    const dir = mkdtempSync(join(tmpdir(), 'action-ids-'));
    try {
      const write = (bc: string, content: string): void => {
        mkdirSync(join(dir, bc), { recursive: true });
        if (content) writeFileSync(join(dir, bc, 'actions.yaml'), content);
      };
      write('iam', '- id: create-role\n  route: /iam/role\n- 3\n- label: no-id\n- id: open-accounts\n');
      write('tools', 'actions: []\n');
      write('hub', '');
      const ids = readActionIds(dir);
      assert.deepEqual([...(ids.get('iam') ?? [])], ['create-role', 'open-accounts']);
      assert.deepEqual([...(ids.get('tools') ?? ['x'])], []);
      assert.equal(ids.has('hub'), false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
