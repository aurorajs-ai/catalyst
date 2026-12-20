import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { type OriginEntry } from '../../../src/origin/domain/origin-file.ts';
import {
  type ReviewAction,
  type ReviewSessionIo,
  runReviewSession,
} from '../../../src/origin/interactive/review-session.ts';

/**
 * Scripts a sequence of (file, action) prompt answers and records the log
 * output, so the loop can be driven without real inquirer prompts.
 */
function makeIo(
  script: Array<{ action: ReviewAction; file: number }>,
): { io: ReviewSessionIo; logs: string[]; opened: string[] } {
  const logs: string[] = [];
  const opened: string[] = [];
  let step = 0;

  const io: ReviewSessionIo = {
    log: (message) => logs.push(message),
    openDiff: (entry) => opened.push(entry.current),
    async selectAction() {
      return script[step].action;
    },
    async selectFile(entries) {
      const next = script[step];
      // selectFile is called once per loop iteration before selectAction.
      return entries[next.file];
    },
  };

  // Advance the script cursor after each action prompt.
  const originalSelectAction = io.selectAction.bind(io);
  io.selectAction = async () => {
    const action = await originalSelectAction();
    step += 1;
    return action;
  };

  return { io, logs, opened };
}

describe('runReviewSession', () => {
  let root: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(tmpdir(), 'review-session-'));
  });

  afterEach(() => {
    fs.rmSync(root, { force: true, recursive: true });
  });

  function writePair(name: string): OriginEntry {
    const current = path.join(root, `${name}.ts`);
    const origin = path.join(root, `${name}.origin.ts`);
    fs.writeFileSync(current, `current ${name}`, 'utf8');
    fs.writeFileSync(origin, `proposal ${name}`, 'utf8');
    return { current, origin };
  }

  it('accepts a file: adopts the proposal and clears the entry', async () => {
    const entry = writePair('foo');
    const { io, logs } = makeIo([{ action: 'accept', file: 0 }]);

    await runReviewSession([entry], io);

    expect(fs.existsSync(entry.origin)).to.equal(false);
    expect(fs.readFileSync(entry.current, 'utf8')).to.equal('proposal foo');
    expect(logs.some((l) => l.includes('[ACCEPTED]'))).to.equal(true);
    expect(logs).to.include('All origin files processed.');
  });

  it('rejects a file: deletes origin, leaves current untouched', async () => {
    const entry = writePair('bar');
    const { io, logs } = makeIo([{ action: 'reject', file: 0 }]);

    await runReviewSession([entry], io);

    expect(fs.existsSync(entry.origin)).to.equal(false);
    expect(fs.readFileSync(entry.current, 'utf8')).to.equal('current bar');
    expect(logs.some((l) => l.includes('[REJECTED]'))).to.equal(true);
  });

  it('ignores a file: prepends marker and deletes origin', async () => {
    const entry = writePair('baz');
    const { io, logs } = makeIo([{ action: 'ignore', file: 0 }]);

    await runReviewSession([entry], io);

    expect(fs.existsSync(entry.origin)).to.equal(false);
    expect(fs.readFileSync(entry.current, 'utf8')).to.equal(
      '// ignored file\ncurrent baz',
    );
    expect(logs.some((l) => l.includes('[IGNORED]'))).to.equal(true);
  });

  it('terminates on finish without touching the file', async () => {
    const entry = writePair('keep');
    const { io, logs } = makeIo([{ action: 'finish', file: 0 }]);

    await runReviewSession([entry], io);

    expect(fs.existsSync(entry.origin)).to.equal(true);
    expect(logs).to.not.include('All origin files processed.');
  });

  it('go-back keeps the entry, then finish exits', async () => {
    const entry = writePair('again');
    const { io } = makeIo([
      { action: 'go-back', file: 0 },
      { action: 'finish', file: 0 },
    ]);

    await runReviewSession([entry], io);

    expect(fs.existsSync(entry.origin)).to.equal(true);
  });

  it('opens the diff for the selected file before prompting for an action', async () => {
    const entry = writePair('diffme');
    const { io, opened } = makeIo([{ action: 'accept', file: 0 }]);

    await runReviewSession([entry], io);

    expect(opened).to.deep.equal([entry.current]);
  });

  it('returns silently when no entries are pending', async () => {
    const entry = writePair('gone');
    fs.rmSync(entry.origin); // already resolved → not pending
    const { io, logs } = makeIo([]);

    await runReviewSession([entry], io);

    expect(logs).to.deep.equal([]);
  });

  it('walks every pending entry until all are processed', async () => {
    const a = writePair('a');
    const b = writePair('b');
    // After acting on the first, the remaining list shrinks to one entry, so
    // the second iteration selects index 0 again.
    const { io, logs } = makeIo([
      { action: 'accept', file: 0 },
      { action: 'reject', file: 0 },
    ]);

    await runReviewSession([a, b], io);

    expect(fs.existsSync(a.origin)).to.equal(false);
    expect(fs.existsSync(b.origin)).to.equal(false);
    expect(logs).to.include('All origin files processed.');
  });
});
