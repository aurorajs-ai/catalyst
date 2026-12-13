import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseProcesses } from './catalog';

describe('parseProcesses', () => {
  it('reads steps as action references and keeps optional only when true', () => {
    const text = [
      'processes:',
      '  - id: grant-access',
      '    goal: Dar acceso',
      '    steps:',
      '      - { action: create-role, optional: true }',
      '      - { action: create-account }',
      '    rules: []',
      '    status: active',
      '',
    ].join('\n');
    const [process] = parseProcesses(text);
    assert.deepEqual(process.steps, [{ action: 'create-role', optional: true }, { action: 'create-account' }]);
  });

  it('skips a step without a string action', () => {
    const text = [
      'processes:',
      '  - id: grant-access',
      '    goal: Dar acceso',
      '    steps:',
      '      - { screen: iam.role }',
      '      - { action: 3 }',
      '      - { action: create-account }',
      '    rules: []',
      '    status: active',
      '',
    ].join('\n');
    const [process] = parseProcesses(text);
    assert.deepEqual(process.steps, [{ action: 'create-account' }]);
  });
});
