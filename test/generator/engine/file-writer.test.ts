import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type {
  FileLogger,
  GenerateOptions,
  GenerationResult,
} from '../../../src/generator/engine/file-manager.js';

import { writeFile } from '../../../src/generator/engine/file-writer.js';
import { sha1 } from '../../../src/generator/engine/lock-file.js';

// ─── Test helpers ───────────────────────────────────────────────────

interface RecordedLogger extends FileLogger {
  messages: string[];
}

// Strip ANSI color codes — use a computed pattern so ESLint's no-control-regex
// rule does not flag the literal escape character in source.
const ANSI_ESCAPE = new RegExp(`${String.fromCodePoint(27)}\\[[0-9;]*m`, 'g');

function stripAnsi(message: string, args: unknown[]): string {
  let line = message;
  for (const arg of args) {
    line = line.replace('%s', String(arg));
  }

  return line.replaceAll(ANSI_ESCAPE, '');
}

function createLogger(): RecordedLogger {
  const messages: string[] = [];
  return {
    log(message: string, ...args: unknown[]) {
      messages.push(stripAnsi(message, args));
    },
    messages,
  };
}

function makeSandbox(): {
  cleanup: () => void;
  originPath: string;
  root: string;
  targetBasePath: string;
} {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'file-writer-test-'));
  const originPath = path.join(root, 'origin');
  const targetBasePath = path.join(root, 'target');
  fs.mkdirSync(originPath, { recursive: true });
  fs.mkdirSync(targetBasePath, { recursive: true });
  return {
    cleanup: () => fs.rmSync(root, { force: true, recursive: true }),
    originPath,
    root,
    targetBasePath,
  };
}

function createResult(): GenerationResult {
  return { lockFiles: [], originFiles: [] };
}

function writeOrigin(originPath: string, file: string, body: string): string {
  const p = path.join(originPath, file);
  fs.writeFileSync(p, body, 'utf8');
  return p;
}

// ─── Tests ──────────────────────────────────────────────────────────

describe('file-writer — uniform sha1 behavior', () => {
  let sandbox: ReturnType<typeof makeSandbox>;

  beforeEach(() => {
    sandbox = makeSandbox();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  async function runWrite(
    file: string,
    newContents: string,
    options: GenerateOptions,
  ): Promise<{ logger: RecordedLogger; result: GenerationResult; writePath: string }> {
    const originFile = writeOrigin(sandbox.originPath, file, newContents);
    const logger = createLogger();
    const result = createResult();
    await writeFile(
      logger,
      originFile,
      file,
      { force: true, useTemplateEngine: false, ...options },
      {
        result,
        targetBasePath: sandbox.targetBasePath,
        targetRelativePath: '',
      },
    );
    return { logger, result, writePath: path.join(sandbox.targetBasePath, file) };
  }

  it('A: in-place overwrite when sha1(currentContent) matches lock.integrity', async () => {
    const file = 'form.ts';
    // Use content with region markers so sha1WithPreservation ≠ sha1.
    // The lock entry must use sha1(full content); if the engine uses
    // sha1WithPreservation for the comparison instead, this test will fail
    // because the lock integrity was computed with plain sha1.
    const existing =
      '<form>\n<!-- #region AURORA:FORM-FIELDS-START -->ORIG<!-- #endregion AURORA:FORM-FIELDS-END -->\n</form>\n';
    const newContents =
      '<form>\n<!-- #region AURORA:FORM-FIELDS-START -->NEW<!-- #endregion AURORA:FORM-FIELDS-END -->\n</form>\n';
    fs.writeFileSync(path.join(sandbox.targetBasePath, file), existing, 'utf8');

    // Lock integrity is plain sha1(existing) — NOT sha1WithPreservation(existing).
    const lockFiles = [
      {
        integrity: `sha1:${sha1(existing)}`,
        path: file,
      },
    ];

    const { result, writePath } = await runWrite(file, newContents, { lockFiles });
    const written = fs.readFileSync(writePath, 'utf8');
    expect(written).to.include('NEW');
    expect(written).to.not.include('ORIG');
    // No .origin file produced
    expect(result.originFiles).to.deep.equal([]);
    // No origin file on disk
    const originPath = path.join(sandbox.targetBasePath, 'form.origin.ts');
    expect(fs.existsSync(originPath)).to.equal(false);
  });

  it('B: origin on divergence when sha1(currentContent) does NOT match lock.integrity', async () => {
    const file = 'form.ts';
    const existing = '<div>user-modified content</div>\n';
    const newContents = '<div>new template content</div>\n';
    fs.writeFileSync(path.join(sandbox.targetBasePath, file), existing, 'utf8');

    // Lock was computed against a different (original) content
    const originalContent = '<div>original generated content</div>\n';
    const lockFiles = [
      {
        integrity: `sha1:${sha1(originalContent)}`,
        path: file,
      },
    ];

    const { result, writePath } = await runWrite(file, newContents, { lockFiles });

    // Current file must remain unchanged
    const currentFile = fs.readFileSync(writePath, 'utf8');
    expect(currentFile).to.include('user-modified content');

    // .origin file must contain the new contents
    expect(result.originFiles).to.have.length(1);
    const originPath = path.join(sandbox.targetBasePath, 'form.origin.ts');
    expect(fs.existsSync(originPath)).to.equal(true);
    const originContent = fs.readFileSync(originPath, 'utf8');
    expect(originContent).to.include('new template content');
  });

  it('C: new file (no existing) — written directly, no .origin', async () => {
    const file = 'brand-new.ts';
    const newContents = '<div>brand new</div>\n';

    const { result, writePath } = await runWrite(file, newContents, { lockFiles: [] });

    expect(fs.existsSync(writePath)).to.equal(true);
    const written = fs.readFileSync(writePath, 'utf8');
    expect(written).to.include('brand new');
    expect(result.originFiles).to.deep.equal([]);
  });

  it('D: ignored-file sentinel — skipped pipeline', async () => {
    const file = 'ignored.html';
    // Use the real lowercase sentinel so sha1(firstLine) === FILE_TAGS.ignoredHtmlFile,
    // which fires the ignored-file short-circuit inside writeFile.
    const existing = '<!-- ignored file -->\n<div>do not touch</div>\n';
    const newContents = '<div>template update</div>\n';
    fs.writeFileSync(path.join(sandbox.targetBasePath, file), existing, 'utf8');

    const { logger, writePath } = await runWrite(file, newContents, {});
    const written = fs.readFileSync(writePath, 'utf8');

    // The ignored-file branch must fire: file is left unchanged and the
    // [IGNORED FILE] tag appears in the log.
    expect(logger.messages.join('\n')).to.match(/\[IGNORED FILE\]/);
    expect(written).to.equal(existing);
  });

  it('E: no lock entry — treated as unmodified, overwrite in place', async () => {
    const file = 'no-lock.ts';
    const existing = '<div>existing content</div>\n';
    const newContents = '<div>updated template</div>\n';
    fs.writeFileSync(path.join(sandbox.targetBasePath, file), existing, 'utf8');

    // Empty lockFiles array → no lock entry for this file
    const { result, writePath } = await runWrite(file, newContents, { lockFiles: [] });

    const written = fs.readFileSync(writePath, 'utf8');
    expect(written).to.include('updated template');
    expect(result.originFiles).to.deep.equal([]);
  });

  it('F: lockfile entry uses plain sha1(contents) — entry.integrity === sha1:sha1(contents), entry.regions is undefined', async () => {
    const file = 'plain-form.ts';
    // Use content with region markers to distinguish sha1 vs sha1WithPreservation.
    // sha1WithPreservation strips the region body before hashing; sha1 does not.
    const contents =
      '<form>\n<!-- #region AURORA:FORM-FIELDS-START -->BODY<!-- #endregion AURORA:FORM-FIELDS-END -->\n</form>\n';
    fs.writeFileSync(path.join(sandbox.targetBasePath, file), contents, 'utf8');

    const { result } = await runWrite(file, contents, { lockFiles: [] });

    const entry = result.lockFiles[0];
    expect(entry.path).to.equal(file);
    // integrity must be plain sha1 of FULL contents (not stripped skeleton)
    expect(entry.integrity).to.equal(`sha1:${sha1(contents)}`);
    // regions field must NOT be set
    expect((entry as { regions?: unknown }).regions).to.equal(undefined);
  });
});
