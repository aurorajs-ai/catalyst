import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  parseAnsibleRecap,
  splitTaskName,
} from '../../src/deploy/domain/ansible-recap.js';

/** Real ansible-core 2.17.14 outputs captured on Ubuntu 24.04 (default callback, no colour). */
function fixture(name: string): string {
  const here = dirname(fileURLToPath(import.meta.url));
  return readFileSync(join(here, 'fixtures', 'ansible', name), 'utf8');
}

describe('ansible recap parser', () => {
  it('reads a clean run', () => {
    const recap = parseAnsibleRecap(fixture('run-clean.out'));

    expect(recap).to.deep.equal({
      changed: 0,
      changedTasks: [],
      failed: 0,
      failedTasks: [],
      unreachable: 0,
    });
  });

  it('extracts the changed tasks of a run with changes', () => {
    const recap = parseAnsibleRecap(fixture('run-with-changes.out'));

    expect(recap?.changed).to.equal(1);
    expect(recap?.changedTasks).to.deep.equal(['Write marker file']);
    expect(recap?.failed).to.equal(0);
  });

  it('extracts the drifted tasks of a check-mode run, with or without the ok tasks listed', () => {
    for (const name of ['check-drift-all-tasks.out', 'check-drift-changed-only.out']) {
      const recap = parseAnsibleRecap(fixture(name));

      expect(recap?.changed, name).to.equal(1);
      expect(recap?.changedTasks, name).to.deep.equal(['Write marker file']);
      expect(recap?.failed, name).to.equal(0);
    }
  });

  it('keeps the role prefix of a task and ignores the include lines', () => {
    const recap = parseAnsibleRecap(fixture('check-drift-role-tasks.out'));

    expect(recap?.changedTasks).to.deep.equal([
      'coolify : Report a Coolify install or version change',
    ]);
  });

  it('extracts the failed task and its message from a failed run', () => {
    const recap = parseAnsibleRecap(fixture('run-failed.out'));

    expect(recap?.failed).to.equal(1);
    expect(recap?.changed).to.equal(1);
    expect(recap?.changedTasks).to.deep.equal(['Write marker file']);
    expect(recap?.failedTasks).to.have.length(1);
    expect(recap?.failedTasks[0].name).to.equal('Fail on purpose');
    expect(recap?.failedTasks[0].message).to.include('non-zero return code');
  });

  it('counts a changed handler as a changed task', () => {
    const output = [
      'RUNNING HANDLER [ssh : Reload ssh] *********************************************',
      'changed: [localhost]',
      '',
      'PLAY RECAP *********************************************************************',
      'localhost                  : ok=3    changed=2    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0   ',
    ].join('\n');

    expect(parseAnsibleRecap(output)?.changedTasks).to.deep.equal(['ssh : Reload ssh']);
  });

  it('lists a task once when a loop changes several items', () => {
    const output = [
      'TASK [firewall : Allow routed HTTP and HTTPS to containers] ********************',
      'changed: [localhost] => (item=80)',
      'changed: [localhost] => (item=443)',
      '',
      'PLAY RECAP *********************************************************************',
      'localhost                  : ok=1    changed=1    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0   ',
    ].join('\n');

    expect(parseAnsibleRecap(output)?.changedTasks).to.deep.equal([
      'firewall : Allow routed HTTP and HTTPS to containers',
    ]);
  });

  it('returns undefined when the output has no recap', () => {
    expect(parseAnsibleRecap('ERROR! the playbook: site.yml could not be found')).to.equal(undefined);
  });

  describe('splitTaskName', () => {
    it('splits the role from the task description', () => {
      expect(splitTaskName('ssh : Write the SSH hardening drop-in')).to.deep.equal({
        area: 'ssh',
        description: 'Write the SSH hardening drop-in',
      });
    });

    it('uses the playbook as the area of a task without a role', () => {
      expect(splitTaskName('Write marker file')).to.deep.equal({
        area: 'playbook',
        description: 'Write marker file',
      });
    });
  });
});
