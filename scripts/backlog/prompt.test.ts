/**
 * TDD spec for `scripts/backlog/prompt.ts` (tasks 4.2/4.3).
 *
 * Runner: `node --import tsx --test scripts/backlog/prompt.test.ts`
 *
 * Covers design.md's "Executor prompt contract": `assembleExecutorPrompt`'s five ordered blocks
 * (task text, precomputed hook outputs, injected skill paths, the delegation contract verbatim,
 * the operating envelope) plus retry inclusion (the prior `Blocked` comment and reviewer
 * findings); `matchSkillPaths` against a small inline triggers index; `computeHookOutputs`'s
 * runner invocation shapes (reset-then-drive, synthetic-stdin-shaped calls); and
 * `extractDelegationContract`'s verbatim extraction of `catalyst-delegation`'s section 3 block.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  assembleExecutorPrompt,
  buildHookPromptText,
  computeHookOutputs,
  extractDelegationContract,
  matchSkillPaths,
  parseAcceptanceCriteria,
  parseDefinitionOfDone,
  parseLastComment,
  parseTestCommand,
  type HookRunners,
} from './prompt.js';
import { LANE, TASK_STATUS, type Task } from './types.js';

const baseTask = (overrides: Partial<Task> = {}): Task => ({
  id: 'AU-42',
  status: TASK_STATUS.QUEUED,
  tier: 'minor',
  lane: LANE.LOCAL,
  path: 'direct',
  bc: 'o-auth',
  filesToTouch: ['backend/src/@app/o-auth/session.service.ts'],
  dependsOn: [],
  attempts: 0,
  priority: 1,
  queuedAt: 0,
  ...overrides,
});

// ── buildHookPromptText ────────────────────────────────────────────────────────

describe('buildHookPromptText', () => {
  it('combines the task id, bc, and declared files into one string', () => {
    const text = buildHookPromptText(baseTask(), ['backend/src/@app/o-auth/session.service.ts']);
    assert.equal(text, 'AU-42 o-auth backend/src/@app/o-auth/session.service.ts');
  });

  it('drops a missing bc without leaving a stray space', () => {
    const text = buildHookPromptText(baseTask({ bc: undefined }), []);
    assert.equal(text, 'AU-42');
  });
});

// ── computeHookOutputs ─────────────────────────────────────────────────────────

describe('computeHookOutputs', () => {
  it('resets the injector cache before driving either hook', () => {
    const calls: string[] = [];
    const runners: HookRunners = {
      resetInjectorCache: () => calls.push('reset'),
      runInjectPromptContext: (prompt) => {
        calls.push(`prompt:${prompt}`);
        return '';
      },
      runBusinessRulesInjector: (filePath) => {
        calls.push(`br:${filePath}`);
        return '';
      },
    };

    computeHookOutputs(runners, baseTask(), ['a.ts', 'b.ts']);

    assert.equal(calls[0], 'reset');
  });

  it('drives runInjectPromptContext once with the task-derived prompt text', () => {
    const promptsSeen: string[] = [];
    const runners: HookRunners = {
      resetInjectorCache: () => {},
      runInjectPromptContext: (prompt) => {
        promptsSeen.push(prompt);
        return '';
      },
      runBusinessRulesInjector: () => '',
    };

    computeHookOutputs(runners, baseTask(), ['a.ts']);

    assert.deepEqual(promptsSeen, [buildHookPromptText(baseTask(), ['a.ts'])]);
  });

  it('drives runBusinessRulesInjector once per declared file, in order', () => {
    const filesSeen: string[] = [];
    const runners: HookRunners = {
      resetInjectorCache: () => {},
      runInjectPromptContext: () => '',
      runBusinessRulesInjector: (filePath) => {
        filesSeen.push(filePath);
        return '';
      },
    };

    computeHookOutputs(runners, baseTask(), ['a.ts', 'b.ts', 'c.ts']);

    assert.deepEqual(filesSeen, ['a.ts', 'b.ts', 'c.ts']);
  });

  it('maps blank hook output to a null promptContext and drops blank per-file results', () => {
    const runners: HookRunners = {
      resetInjectorCache: () => {},
      runInjectPromptContext: () => '   ',
      runBusinessRulesInjector: () => '',
    };

    const result = computeHookOutputs(runners, baseTask(), ['a.ts']);

    assert.equal(result.promptContext, null);
    assert.deepEqual(result.fileRules, []);
  });

  it('carries non-blank hook output through verbatim', () => {
    const runners: HookRunners = {
      resetInjectorCache: () => {},
      runInjectPromptContext: () => '# Skills relevantes\n- foo',
      runBusinessRulesInjector: (filePath) => (filePath === 'a.ts' ? 'BR-OAUTH-001 — ...' : ''),
    };

    const result = computeHookOutputs(runners, baseTask(), ['a.ts', 'b.ts']);

    assert.equal(result.promptContext, '# Skills relevantes\n- foo');
    assert.deepEqual(result.fileRules, [{ filePath: 'a.ts', context: 'BR-OAUTH-001 — ...' }]);
  });
});

// ── matchSkillPaths ────────────────────────────────────────────────────────────

describe('matchSkillPaths', () => {
  const triggersIndex = {
    skills: [
      {
        name: 'catalyst-langs',
        path: '.claude/skills/catalyst-langs/SKILL.md',
        triggers: ['i18n', 'idiomas', 'CommonLang'],
      },
      {
        name: 'business-rules-guard',
        path: '.claude/skills/business-rules-guard/SKILL.md',
        triggers: ['cliter/business-rules', 'derogar'],
      },
    ],
  };

  it('matches a skill whose trigger appears in a declared file path', () => {
    const matched = matchSkillPaths(['cliter/business-rules/o-auth.md'], triggersIndex);
    assert.deepEqual(matched, ['.claude/skills/business-rules-guard/SKILL.md']);
  });

  it('returns no matches when no trigger appears in any declared file', () => {
    const matched = matchSkillPaths(['backend/src/@app/o-auth/session.service.ts'], triggersIndex);
    assert.deepEqual(matched, []);
  });

  it('is case-insensitive and deduplicates a skill matched by more than one file', () => {
    const matched = matchSkillPaths(
      ['frontend/src/@aurora/modules/I18N/foo.ts', 'frontend/src/environments/environment.type.ts (i18n)'],
      triggersIndex,
    );
    assert.deepEqual(matched, ['.claude/skills/catalyst-langs/SKILL.md']);
  });

  it('returns matches sorted alphabetically by path', () => {
    const matched = matchSkillPaths(['cliter/business-rules/x.md (i18n)'], triggersIndex);
    assert.deepEqual(matched, [
      '.claude/skills/business-rules-guard/SKILL.md',
      '.claude/skills/catalyst-langs/SKILL.md',
    ]);
  });
});

// ── extractDelegationContract ──────────────────────────────────────────────────

describe('extractDelegationContract', () => {
  const skillMd = [
    '## 2. Pre-flight before every Agent call',
    '',
    'Some unrelated section.',
    '',
    '## 3. Injectable contract blocks (copy verbatim into the prompt)',
    '',
    '```',
    '## Skills to load before work',
    'Read these files BEFORE starting the task:',
    '- <repo-relative path to SKILL.md>',
    '```',
    '',
    '## 4. Reading the returned fields',
    '',
    'Some other unrelated section.',
  ].join('\n');

  it('extracts exactly the fenced block under section 3', () => {
    const contract = extractDelegationContract(skillMd);
    assert.equal(
      contract,
      ['## Skills to load before work', 'Read these files BEFORE starting the task:', '- <repo-relative path to SKILL.md>'].join('\n'),
    );
  });

  it('throws a descriptive error when section 3 is missing', () => {
    assert.throws(() => extractDelegationContract('no section here'), /section 3/i);
  });
});

// ── envelope extraction from `backlog task view --plain` text ─────────────────

describe('parseAcceptanceCriteria / parseDefinitionOfDone / parseTestCommand', () => {
  // Verbatim `backlog task view AU-2 --plain` output (captured 2026-09-06), the real shape these
  // parsers must handle — checklist items numbered `#N`, a dashed underline under each heading,
  // and a blank line ending each section.
  const realTaskView = [
    'Task AU-2 - Scratch inspection task',
    '==================================================',
    '',
    'Status: ○ To Do',
    'Priority: Medium',
    'Type: task',
    'Ordinal: 1000',
    'Created: 2026-09-06 14:14 (UTC)',
    'Labels: tier:minor, lane:local, path:direct, bc:scratch',
    '',
    'Description:',
    '--------------------------------------------------',
    'Test command: pnpm --filter backend test -- session.spec.ts',
    '',
    'Acceptance Criteria:',
    '--------------------------------------------------',
    '- [ ] #1 First AC',
    '- [ ] #2 Second AC',
    '',
    'Definition of Done:',
    '--------------------------------------------------',
    '- [ ] #1 Scoped tests pass with the command declared in the task',
    '- [ ] #2 Prettier and barrels lint pass on the diff',
    '',
  ].join('\n');

  it('parses acceptance criteria stripped of their "- [ ] #N " prefix', () => {
    assert.deepEqual(parseAcceptanceCriteria(realTaskView), ['First AC', 'Second AC']);
  });

  it('parses Definition of Done items the same way', () => {
    assert.deepEqual(parseDefinitionOfDone(realTaskView), [
      'Scoped tests pass with the command declared in the task',
      'Prettier and barrels lint pass on the diff',
    ]);
  });

  it('returns an empty array when a section heading is absent', () => {
    assert.deepEqual(parseAcceptanceCriteria('Task AU-1\n\nNo sections here.\n'), []);
  });

  it('parses a "Test command: <cmd>" line from the description', () => {
    assert.equal(parseTestCommand(realTaskView), 'pnpm --filter backend test -- session.spec.ts');
  });

  it('returns null when no test command line is present', () => {
    assert.equal(parseTestCommand('Task AU-1\n\nDescription:\n--------------------------------------------------\nJust prose.\n'), null);
  });
});

describe('parseLastComment', () => {
  // Verbatim `backlog task view --plain` shape for the Comments section (captured 2026-09-06):
  // heading, dashed underline, then `#N - <timestamp> (UTC)` followed by the comment body.
  const withComments = [
    'Comments:',
    '--------------------------------------------------',
    '#1 - 2026-09-06 14:10 (UTC)',
    'First attempt failed on a flaky test.',
    '',
    '#2 - 2026-09-06 14:17 (UTC)',
    'Push failed: no disk space. Please retry.',
    '',
  ].join('\n');

  it('returns the most recent comment body', () => {
    assert.equal(parseLastComment(withComments), 'Push failed: no disk space. Please retry.');
  });

  it('returns null when there is no Comments section', () => {
    assert.equal(parseLastComment('Task AU-1\n\nNo comments here.\n'), null);
  });
});

// ── assembleExecutorPrompt ──────────────────────────────────────────────────────

describe('assembleExecutorPrompt', () => {
  const baseInput = {
    task: 'Task AU-42: fix session expiry redirect',
    hookOutputs: { promptContext: '# Skills relevantes\n- foo', fileRules: [{ filePath: 'a.ts', context: 'BR-1 — ...' }] },
    skillPaths: ['.claude/skills/catalyst-langs/SKILL.md'],
    contract: 'CONTRACT VERBATIM TEXT',
    envelope: {
      allowedFiles: ['a.ts'],
      forbiddenPaths: ['o-auth/', 'iam/'],
      testCommand: 'pnpm --filter backend test -- a.spec.ts',
      acceptanceCriteria: ['Expired-token requests redirect to /login'],
      dod: ['Scoped tests pass'],
    },
  };

  it('renders the five blocks in order: task, hook outputs, skill paths, contract, envelope', () => {
    const prompt = assembleExecutorPrompt(baseInput);

    const taskIdx = prompt.indexOf(baseInput.task);
    const hookIdx = prompt.indexOf(baseInput.hookOutputs.promptContext);
    const fileRuleIdx = prompt.indexOf('BR-1 — ...');
    const skillIdx = prompt.indexOf(baseInput.skillPaths[0]);
    const contractIdx = prompt.indexOf(baseInput.contract);
    const envelopeIdx = prompt.indexOf(baseInput.envelope.testCommand);

    assert.ok(taskIdx >= 0, 'task text missing');
    assert.ok(hookIdx > taskIdx, 'hook output block out of order');
    assert.ok(fileRuleIdx > taskIdx, 'per-file BR block out of order');
    assert.ok(skillIdx > hookIdx && skillIdx > fileRuleIdx, 'skill paths block out of order');
    assert.ok(contractIdx > skillIdx, 'contract block out of order');
    assert.ok(envelopeIdx > contractIdx, 'envelope block out of order');
  });

  it('includes every envelope field', () => {
    const prompt = assembleExecutorPrompt(baseInput);
    assert.ok(prompt.includes('o-auth/'));
    assert.ok(prompt.includes('iam/'));
    assert.ok(prompt.includes('Expired-token requests redirect to /login'));
    assert.ok(prompt.includes('Scoped tests pass'));
  });

  it('omits the retry section when no retry is given', () => {
    const prompt = assembleExecutorPrompt(baseInput);
    assert.ok(!/Retry/i.test(prompt));
  });

  it('includes the prior Blocked comment and reviewer findings on a retry, after the envelope', () => {
    const prompt = assembleExecutorPrompt({
      ...baseInput,
      retry: { blockedComment: 'Push failed: no disk space', reviewerFindings: 'Missing null check on line 42' },
    });

    const envelopeIdx = prompt.indexOf(baseInput.envelope.testCommand);
    const blockedIdx = prompt.indexOf('Push failed: no disk space');
    const findingsIdx = prompt.indexOf('Missing null check on line 42');

    assert.ok(blockedIdx > envelopeIdx, 'retry block out of order');
    assert.ok(findingsIdx > blockedIdx);
  });

  it('renders "(none)" placeholders when hook outputs and skill paths are both empty', () => {
    const prompt = assembleExecutorPrompt({
      ...baseInput,
      hookOutputs: { promptContext: null, fileRules: [] },
      skillPaths: [],
    });
    assert.ok(prompt.includes('(none)'));
  });
});
