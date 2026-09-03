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
  return { declaredSurfaceObligations: [], ignoredFiles: [], lockFiles: [], originFiles: [], patchedFiles: [] };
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

    const { logger, result, writePath } = await runWrite(file, newContents, {});
    const written = fs.readFileSync(writePath, 'utf8');

    // The ignored-file branch must fire: file is left unchanged and the
    // [IGNORED FILE] tag appears in the log.
    expect(logger.messages.join('\n')).to.match(/\[IGNORED FILE\]/);
    expect(written).to.equal(existing);
    // Judgment Day round 1, finding 1d: the run must be able to report the
    // ignored-file COUNT in its closing summary, next to the patched-file
    // count — so the path must be recorded on the result, not just logged.
    expect(result.ignoredFiles).to.deep.equal([writePath]);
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

  // Defect E (harden-generator-emission-contract, design.md D11): an excluded SDL
  // must not silence the import it can no longer prove resolves — it must be
  // reported, and the file must still be emitted unchanged.
  describe('declared-surface obligations (Defect E)', () => {
    const CREDENTIAL_SERVICE = `
import { Injectable } from '@nestjs/common';
import { OAuthCreateCredentialInput } from '@api/graphql';

@Injectable()
export class OAuthCreateCredentialService {}
`;

    it('(a) reports the obligation and still emits the file with its import intact', async () => {
      const file = 'o-auth-create-credential.service.ts';

      const { result, writePath } = await runWrite(file, CREDENTIAL_SERVICE, {
        boundedContextName: 'o-auth',
        excludedFiles: ['src/@api/o-auth/credential/graphql/o-auth-credential.graphql'],
        lockFiles: [],
        moduleName: 'credential',
        moduleNames: 'credentials',
        verbose: true,
      });

      expect(result.declaredSurfaceObligations).to.deep.equal([
        {
          boundedContextName: 'o-auth',
          excludedArtifact: 'src/@api/o-auth/credential/graphql/o-auth-credential.graphql',
          importedType: 'OAuthCreateCredentialInput',
          importingFile: file,
          moduleName: 'credential',
        },
      ]);

      const written = fs.readFileSync(writePath, 'utf8');
      expect(written).to.include("import { OAuthCreateCredentialInput } from '@api/graphql';");
    });

    it('(b) reports nothing when the SDL is not excluded', async () => {
      const file = 'o-auth-create-credential.service.ts';

      const { result } = await runWrite(file, CREDENTIAL_SERVICE, {
        boundedContextName: 'o-auth',
        excludedFiles: [],
        lockFiles: [],
        moduleName: 'credential',
        moduleNames: 'credentials',
      });

      expect(result.declaredSurfaceObligations).to.deep.equal([]);
    });
  });
});
