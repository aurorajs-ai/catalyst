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

/** A repository with tasks in several states, rules in several states and files of two bounded contexts. */
const seedRepo = (): void => {
  write('blueprint/tools/key-value.module.yaml', 'name: key-value\n');
  write(
    'blueprint/tools/business-rules/key-value.md',
    ruleFile(
      rule('BR-TOOLS-KV-001', 'Stays', 'active', 'Same text.'),
      rule('BR-TOOLS-KV-002', 'Gets edited', 'active', 'New text.'),
      rule('BR-TOOLS-KV-003', 'Gets derogated', 'derogated', 'Doomed.'),
      rule('BR-TOOLS-KV-004', 'Already gone', 'derogated', 'Gone.'),
      rule('BR-TOOLS-KV-005', 'Brand new', 'active', 'Fresh.'),
    ),
  );
  write('backend/src/@app/tools/key-value/service.ts', 'v1\n');
  write('backend/src/@api/tools/key-value/resolver.ts', 'added\n');
  write('blueprint/tools/stray.json', '{}\n');
  write('backend/src/@app/other/thing/service.ts', 'v1\n');
  write('other-bc-change.txt', 'outside any bc\n');
  write('blueprint/other/x.module.yaml', 'name: x\n');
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
};

describe('buildDossier files, tasks, PRDs and rules', () => {
  it('lists every tracked file, every bc task and its PRDs, and only the active rules', () => {
    seedRepo();
    const dossier = buildDossier({ repoRoot: repo, bc: 'tools' });
    assert.ok(!('range' in dossier));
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
    write('blueprint/tools/a.module.yaml', 'x\n');
    write('.backlog/tasks/t-10 - a.md', taskFile('T-10', 'tools', ['docs/elsewhere.md']));
    write('.backlog/tasks/t-9 - b.md', taskFile('T-9', 'tools', ['blueprint/tools/a.module.yaml']));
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

const processEntry = (id: string, status: string, action = 'open-key-values', goal = `Goal of ${id}`): string => `  - id: ${id}
    goal: ${goal}
    steps:
      - action: ${action}
    rules: [BR-TOOLS-KV-001]
    status: ${status}
`;

const processesFile = (...entries: string[]): string => `processes:\n${entries.join('')}`;

describe('buildDossier processes', () => {
  it('holds every process of the catalog, with steps, rules and status', () => {
    write('blueprint/tools/actions.yaml', "- id: open-key-values\n  route: /tools/key-value\n");
    write('blueprint/tools/processes.yaml', processesFile(processEntry('b-flow', 'planned'), processEntry('a-flow', 'active')));
    commit('base');
    const dossier = buildDossier({ repoRoot: repo, bc: 'tools' });
    assert.deepEqual(dossier.processes, [
      {
        id: 'a-flow',
        goal: 'Goal of a-flow',
        status: 'active',
        steps: [{ action: 'open-key-values', route: '/tools/key-value' }],
        rules: ['BR-TOOLS-KV-001'],
      },
      {
        id: 'b-flow',
        goal: 'Goal of b-flow',
        status: 'planned',
        steps: [{ action: 'open-key-values', route: '/tools/key-value' }],
        rules: ['BR-TOOLS-KV-001'],
      },
    ]);
  });

  it('reports a null route for a step whose action the bounded context does not declare', () => {
    write('blueprint/tools/actions.yaml', '- id: other\n  route: /tools/other\n');
    write('blueprint/tools/processes.yaml', processesFile(processEntry('a-flow', 'planned')));
    commit('base');
    assert.deepEqual(buildDossier({ repoRoot: repo, bc: 'tools' }).processes[0]?.steps, [
      { action: 'open-key-values', route: null },
    ]);
  });

  it('is empty when the bounded context has no catalog', () => {
    write('blueprint/tools/a.module.yaml', 'x\n');
    commit('base');
    assert.deepEqual(buildDossier({ repoRoot: repo, bc: 'tools' }).processes, []);
  });
});
