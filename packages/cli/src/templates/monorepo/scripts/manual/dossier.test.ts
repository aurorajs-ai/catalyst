import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { buildDossier } from './dossier';

let repo: string;

const git = (...args: string[]): string =>
  execFileSync('git', args, {
    cwd: repo,
    encoding: 'utf8',
    env: { ...process.env, GIT_AUTHOR_DATE: '2026-01-01T00:00:00Z', GIT_COMMITTER_DATE: '2026-01-01T00:00:00Z' },
  });

const write = (path: string, content: string): void => {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), content);
};

const commit = (message: string): void => {
  git('add', '-A');
  git('commit', '-q', '-m', message);
};

const taskFile = (
  id: string,
  bc: string,
  filesToTouch: string[],
  documentation: string[] = [],
  status = 'Done',
): string => `---
id: ${id}
title: 'Task ${id}'
status: ${status}
labels:
  - 'tier:medium'
  - 'bc:${bc}'
documentation:
${documentation.map((doc) => `  - ${doc}`).join('\n') || '  []'}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Something.

Files to touch:
${filesToTouch.map((path) => `- ${path}`).join('\n')}
<!-- SECTION:DESCRIPTION:END -->
`;

const rule = (id: string, title: string, state: string, statement: string): string => `## ${id} — ${title}

| Campo | Valor |
| ----- | ----- |
| Estado | \`${state}\` |
| Severidad | \`blocking\` |

### Enunciado

${statement}

`;

const ruleFile = (...rules: string[]): string =>
  `---\nbounded_contexts:\n  - tools\n---\n\n# Reglas\n\n---\n\n${rules.join('')}`;

const mergeBranch = (taskId: string, file: string): void => {
  git('checkout', '-q', '-b', `task/${taskId}`);
  write(file, `change for ${taskId}\n`);
  commit(`feat: ${taskId}`);
  git('checkout', '-q', 'main');
  git('merge', '--no-ff', '-q', '-m', `Merge pull request #1 from org/task/${taskId}`, `task/${taskId}`);
};

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'dossier-'));
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  git('config', 'commit.gpgsign', 'false');
});

afterEach(() => {
  rmSync(repo, { recursive: true, force: true });
});

/** Two releases: v1.0.0 with the base state, v1.1.0 after the change set under test. */
const seedReleases = (): void => {
  write('cliter/tools/key-value.aurora.yaml', 'name: key-value\n');
  write(
    'cliter/tools/business-rules/key-value.md',
    ruleFile(
      rule('BR-TOOLS-KV-001', 'Stays', 'active', 'Same text.'),
      rule('BR-TOOLS-KV-002', 'Gets edited', 'active', 'Old text.'),
      rule('BR-TOOLS-KV-003', 'Gets derogated', 'active', 'Doomed.'),
      rule('BR-TOOLS-KV-004', 'Already gone', 'derogated', 'Gone.'),
    ),
  );
  write('backend/src/@app/tools/key-value/service.ts', 'v1\n');
  write('backend/src/@app/other/thing/service.ts', 'v1\n');
  write(
    '.backlog/tasks/t-7 - a.md',
    taskFile('T-7', 'tools', ['backend/src/@app/tools/key-value/'], ['.backlog/docs/deep/nested/prd.md']),
  );
  write('.backlog/tasks/t-8 - b.md', taskFile('T-8', 'other', ['backend/src/@app/other/thing/']));
  write(
    '.backlog/tasks/t-9 - c.md',
    taskFile('T-9', 'tools', ['backend/src/@app/tools/key-value/'], [], 'In Progress'),
  );
  write(
    '.backlog/tasks/t-11 - d.md',
    taskFile('T-11', 'tools', ['backend/src/@app/tools/key-value/'], [], 'In Progress'),
  );
  write('.backlog/docs/deep/nested/prd.md', '# PRD\n');
  commit('base');
  git('tag', 'v1.0.0');

  mergeBranch('T-7', 'backend/src/@app/tools/key-value/new-file.ts');
  mergeBranch('T-8', 'backend/src/@app/other/thing/new-file.ts');
  // T-11 is merged in the range but not Done yet.
  mergeBranch('T-11', 'backend/src/@app/other/thing/t-11.ts');
  // T-9 is labelled bc:tools but its branch is never merged in the range.
  write('backend/src/@app/tools/key-value/service.ts', 'v2\n');
  write('backend/src/@api/tools/key-value/resolver.ts', 'added\n');
  write('cliter/tools/stray.json', '{}\n');
  write(
    'cliter/tools/business-rules/key-value.md',
    ruleFile(
      rule('BR-TOOLS-KV-001', 'Stays', 'active', 'Same text.'),
      rule('BR-TOOLS-KV-002', 'Gets edited', 'active', 'New text.'),
      rule('BR-TOOLS-KV-003', 'Gets derogated', 'derogated', 'Doomed.'),
      rule('BR-TOOLS-KV-004', 'Already gone', 'derogated', 'Gone.'),
      rule('BR-TOOLS-KV-005', 'Brand new', 'active', 'Fresh.'),
    ),
  );
  write('other-bc-change.txt', 'outside any bc\n');
  write('cliter/other/x.aurora.yaml', 'name: x\n');
  commit('release changes');
  git('rm', '-q', 'backend/src/@app/tools/key-value/new-file.ts');
  commit('remove file');
  git('tag', 'v1.1.0');
};

describe('buildDossier with a release range', () => {
  it('limits files to the bounded-context paths, grouped by module with A/M/D status', () => {
    seedReleases();
    const dossier = buildDossier({ repoRoot: repo, bc: 'tools', range: { from: 'v1.0.0', to: 'v1.1.0' } });
    assert.deepEqual(dossier.files, {
      _bc: [{ path: 'cliter/tools/stray.json', status: 'A' }],
      'key-value': [
        { path: 'backend/src/@api/tools/key-value/resolver.ts', status: 'A' },
        { path: 'backend/src/@app/tools/key-value/service.ts', status: 'M' },
        { path: 'cliter/tools/business-rules/key-value.md', status: 'M' },
      ],
    });
  });

  it('reports a file removed inside the range as D', () => {
    seedReleases();
    git('checkout', '-q', 'v1.0.0');
    git('rm', '-q', 'backend/src/@app/tools/key-value/service.ts');
    commit('remove');
    git('tag', 'v1.2.0');
    const dossier = buildDossier({ repoRoot: repo, bc: 'tools', range: { from: 'v1.0.0', to: 'v1.2.0' } });
    assert.deepEqual(dossier.files, {
      'key-value': [{ path: 'backend/src/@app/tools/key-value/service.ts', status: 'D' }],
    });
  });

  it('finds the Done tasks through merged task/T-nn branches filtered by the bc label', () => {
    seedReleases();
    const dossier = buildDossier({ repoRoot: repo, bc: 'tools', range: { from: 'v1.0.0', to: 'v1.1.0' } });
    assert.deepEqual(dossier.tasks, {
      'key-value': [{ id: 'T-7', title: 'Task T-7', status: 'Done', file: '.backlog/tasks/t-7 - a.md' }],
    });
  });

  it('reaches PRDs through the documentation field of those tasks, whatever the docs subfolder', () => {
    seedReleases();
    const dossier = buildDossier({ repoRoot: repo, bc: 'tools', range: { from: 'v1.0.0', to: 'v1.1.0' } });
    assert.deepEqual(dossier.prds, [{ path: '.backlog/docs/deep/nested/prd.md', tasks: ['T-7'] }]);
  });

  it('detects rules added, changed and derogated from both sides and omits unchanged ones', () => {
    seedReleases();
    const dossier = buildDossier({ repoRoot: repo, bc: 'tools', range: { from: 'v1.0.0', to: 'v1.1.0' } });
    assert.deepEqual(dossier.rules, {
      'key-value': [
        { id: 'BR-TOOLS-KV-002', title: 'Gets edited', change: 'changed' },
        { id: 'BR-TOOLS-KV-003', title: 'Gets derogated', change: 'derogated' },
        { id: 'BR-TOOLS-KV-005', title: 'Brand new', change: 'added' },
      ],
    });
  });

  it('treats a rule that disappears from an active state as derogated', () => {
    seedReleases();
    git('checkout', '-q', 'v1.1.0');
    write('cliter/tools/business-rules/key-value.md', ruleFile(rule('BR-TOOLS-KV-001', 'Stays', 'active', 'Same text.')));
    commit('drop rules');
    git('tag', 'v1.3.0');
    const dossier = buildDossier({ repoRoot: repo, bc: 'tools', range: { from: 'v1.0.0', to: 'v1.3.0' } });
    const derogated = dossier.rules['key-value']
      ?.filter((entry) => entry.change === 'derogated')
      .map((entry) => entry.id);
    assert.deepEqual(derogated, ['BR-TOOLS-KV-002', 'BR-TOOLS-KV-003']);
  });

  it('exposes the range with the tag commit dates', () => {
    seedReleases();
    const dossier = buildDossier({ repoRoot: repo, bc: 'tools', range: { from: 'v1.0.0', to: 'v1.1.0' } });
    assert.deepEqual(dossier.range, {
      from: 'v1.0.0',
      to: 'v1.1.0',
      fromDate: '2026-01-01T00:00:00Z',
      toDate: '2026-01-01T00:00:00Z',
    });
  });

  it('is empty for a bounded context without changes', () => {
    seedReleases();
    const dossier = buildDossier({ repoRoot: repo, bc: 'untouched', range: { from: 'v1.0.0', to: 'v1.1.0' } });
    assert.deepEqual([dossier.files, dossier.tasks, dossier.rules, dossier.prds], [{}, {}, {}, []]);
  });

  it('produces byte-identical JSON on two runs', () => {
    seedReleases();
    const run = (): string =>
      JSON.stringify(buildDossier({ repoRoot: repo, bc: 'tools', range: { from: 'v1.0.0', to: 'v1.1.0' } }));
    assert.equal(run(), run());
  });
});

describe('buildDossier without a range (first release)', () => {
  it('lists every tracked file, every bc task and its PRDs, and only the active rules', () => {
    seedReleases();
    const dossier = buildDossier({ repoRoot: repo, bc: 'tools' });
    assert.equal(dossier.range, null);
    assert.deepEqual(Object.keys(dossier.files), ['_bc', 'key-value']);
    assert.ok(dossier.files['key-value']?.some((file) => file.path === 'backend/src/@app/tools/key-value/service.ts'));
    assert.ok(!JSON.stringify(dossier.files).includes('other'));
    assert.deepEqual(
      dossier.tasks['key-value']?.map((task) => task.id),
      ['T-7', 'T-9', 'T-11'],
    );
    assert.deepEqual(dossier.prds, [{ path: '.backlog/docs/deep/nested/prd.md', tasks: ['T-7'] }]);
    assert.deepEqual(dossier.rules, {
      'key-value': [
        { id: 'BR-TOOLS-KV-001', title: 'Stays' },
        { id: 'BR-TOOLS-KV-002', title: 'Gets edited' },
        { id: 'BR-TOOLS-KV-005', title: 'Brand new' },
      ],
    });
  });

  it('assigns a task with no matching path to the _bc pseudo-module and sorts ids numerically', () => {
    write('cliter/tools/a.aurora.yaml', 'x\n');
    write('.backlog/tasks/t-10 - a.md', taskFile('T-10', 'tools', ['docs/elsewhere.md']));
    write('.backlog/tasks/t-9 - b.md', taskFile('T-9', 'tools', ['cliter/tools/a.aurora.yaml']));
    write('.backlog/tasks/t-2 - c.md', taskFile('T-2', 'tools', ['docs/elsewhere.md']));
    commit('base');
    const dossier = buildDossier({ repoRoot: repo, bc: 'tools' });
    assert.deepEqual(
      dossier.tasks['_bc']?.map((task) => task.id),
      ['T-2', 'T-10'],
    );
    assert.deepEqual(
      dossier.tasks['a']?.map((task) => task.id),
      ['T-9'],
    );
  });

  it('includes archived tasks', () => {
    write('.backlog/archive/tasks/t-3 - old.md', taskFile('T-3', 'tools', ['backend/src/@app/tools/key-value/']));
    commit('base');
    const dossier = buildDossier({ repoRoot: repo, bc: 'tools' });
    assert.deepEqual(
      dossier.tasks['key-value']?.map((task) => task.id),
      ['T-3'],
    );
  });
});

const processEntry = (id: string, status: string, screen = 'tools.key-value', goal = `Goal of ${id}`): string => `  - id: ${id}
    goal: ${goal}
    steps:
      - screen: ${screen}
    rules: [BR-TOOLS-KV-001]
    status: ${status}
`;

const processesFile = (...entries: string[]): string => `processes:\n${entries.join('')}`;

describe('buildDossier processes', () => {
  it('holds every process of the catalog with no release, with steps, rules and status', () => {
    write('cliter/tools/processes.yaml', processesFile(processEntry('b-flow', 'planned'), processEntry('a-flow', 'active')));
    commit('base');
    const dossier = buildDossier({ repoRoot: repo, bc: 'tools' });
    assert.deepEqual(dossier.processes, [
      {
        id: 'a-flow',
        goal: 'Goal of a-flow',
        status: 'active',
        steps: [{ screen: 'tools.key-value' }],
        rules: ['BR-TOOLS-KV-001'],
      },
      {
        id: 'b-flow',
        goal: 'Goal of b-flow',
        status: 'planned',
        steps: [{ screen: 'tools.key-value' }],
        rules: ['BR-TOOLS-KV-001'],
      },
    ]);
  });

  it('is empty when the bounded context has no catalog', () => {
    write('cliter/tools/a.aurora.yaml', 'x\n');
    commit('base');
    assert.deepEqual(buildDossier({ repoRoot: repo, bc: 'tools' }).processes, []);
  });

  it('holds only the added, changed and retired processes within a range', () => {
    write(
      'cliter/tools/processes.yaml',
      processesFile(
        processEntry('stays', 'active'),
        processEntry('gets-edited', 'active'),
        processEntry('gets-retired', 'active'),
        processEntry('gets-removed', 'active'),
        processEntry('was-retired', 'retired'),
      ),
    );
    commit('base');
    git('tag', 'v1.0.0');
    write(
      'cliter/tools/processes.yaml',
      processesFile(
        processEntry('stays', 'active'),
        processEntry('gets-edited', 'active', 'tools.other', 'New goal'),
        processEntry('gets-retired', 'retired'),
        processEntry('was-retired', 'retired'),
        processEntry('brand-new', 'planned'),
      ),
    );
    commit('change');
    git('tag', 'v1.1.0');
    const dossier = buildDossier({ repoRoot: repo, bc: 'tools', range: { from: 'v1.0.0', to: 'v1.1.0' } });
    assert.deepEqual(
      dossier.processes.map((entry) => [entry.id, entry.change, entry.status]),
      [
        ['brand-new', 'added', 'planned'],
        ['gets-edited', 'changed', 'active'],
        ['gets-removed', 'retired', 'active'],
        ['gets-retired', 'retired', 'retired'],
      ],
    );
    assert.deepEqual(dossier.processes[1]?.steps, [{ screen: 'tools.other' }]);
  });

  it('reads a catalog that exists only at the end of the range as all added', () => {
    write('cliter/tools/a.aurora.yaml', 'x\n');
    commit('base');
    git('tag', 'v1.0.0');
    write('cliter/tools/processes.yaml', processesFile(processEntry('one', 'active')));
    commit('catalog');
    git('tag', 'v1.1.0');
    const dossier = buildDossier({ repoRoot: repo, bc: 'tools', range: { from: 'v1.0.0', to: 'v1.1.0' } });
    assert.deepEqual(dossier.processes.map((entry) => [entry.id, entry.change]), [['one', 'added']]);
  });
});
