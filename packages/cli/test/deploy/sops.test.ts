import { expect } from 'chai';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  decryptToString,
  executeSops,
  resolveAgeKeyFile,
  resolveSopsFiles,
  type SopsOutputRunner,
  type SopsRunner,
} from '../../src/deploy/domain/sops.ts';

const enoentRunner: SopsRunner = () => {
  const error = new Error('spawn sops ENOENT') as NodeJS.ErrnoException;
  error.code = 'ENOENT';
  throw error;
};

const stderrRunner: SopsRunner = () => {
  const error = new Error('Command failed') as Error & { stderr: Buffer };
  error.stderr = Buffer.from('age: decryption failed');
  throw error;
};

describe('sops', () => {
  describe('resolveSopsFiles', () => {
    it('resolves encrypt paths: .env.{env} → .env.{env}.enc', () => {
      const result = resolveSopsFiles('dev', 'encrypt');
      expect(result.inputFile).to.equal('.env.dev');
      expect(result.outputFile).to.equal('.env.dev.enc');
    });

    it('resolves decrypt paths: .env.{env}.enc → .env.{env}', () => {
      const result = resolveSopsFiles('prod', 'decrypt');
      expect(result.inputFile).to.equal('.env.prod.enc');
      expect(result.outputFile).to.equal('.env.prod');
    });

    it('handles custom environment names', () => {
      const result = resolveSopsFiles('staging', 'encrypt');
      expect(result.inputFile).to.equal('.env.staging');
      expect(result.outputFile).to.equal('.env.staging.enc');
    });
  });

  describe('executeSops', () => {
    let tempDir: string;
    let originalCwd: string;

    beforeEach(() => {
      originalCwd = process.cwd();
      tempDir = join(tmpdir(), `sops-test-${Date.now()}`);
      mkdirSync(tempDir, { recursive: true });
      process.chdir(tempDir);
    });

    afterEach(() => {
      process.chdir(originalCwd);
      rmSync(tempDir, { force: true, recursive: true });
    });

    it('skips when input file does not exist', () => {
      const keyFile = join(tempDir, 'age.txt');
      writeFileSync(keyFile, 'AGE-SECRET-KEY-1...');

      const result = executeSops({
        environment: 'dev',
        keyFile,
        operation: 'encrypt',
      });

      expect(result.status).to.equal('skipped');
      expect(result.message).to.contain('Input file not found');
      expect(result.environment).to.equal('dev');
    });

    it('throws when key file does not exist', () => {
      writeFileSync(join(tempDir, '.env.dev'), 'SECRET=value');

      expect(() =>
        executeSops({
          environment: 'dev',
          keyFile: '/nonexistent/age.txt',
          operation: 'encrypt',
        }),
      ).to.throw('Key file not found');
    });

    it('calls sops with correct arguments for encrypt', () => {
      writeFileSync(join(tempDir, '.env.dev'), 'SECRET=value');
      const keyFile = join(tempDir, 'age.txt');
      writeFileSync(keyFile, 'AGE-SECRET-KEY-1...');

      let capturedArgs: string[] = [];
      let capturedEnv: Record<string, string | undefined> = {};

      const mockRunner: SopsRunner = (args, env) => {
        capturedArgs = args;
        capturedEnv = env;
      };

      const result = executeSops({
        environment: 'dev',
        keyFile,
        operation: 'encrypt',
        runner: mockRunner,
      });

      expect(result.status).to.equal('success');
      expect(result.outputFile).to.equal('.env.dev.enc');
      expect(result.environment).to.equal('dev');
      expect(capturedArgs).to.deep.equal([
        '--encrypt',
        '--input-type',
        'binary',
        '--output-type',
        'binary',
        '--output',
        '.env.dev.enc',
        '.env.dev',
      ]);
      expect(capturedEnv.SOPS_AGE_KEY_FILE).to.equal(keyFile);
    });

    it('calls sops with correct arguments for decrypt', () => {
      writeFileSync(join(tempDir, '.env.prod.enc'), 'encrypted-data');
      const keyFile = join(tempDir, 'age.txt');
      writeFileSync(keyFile, 'AGE-SECRET-KEY-1...');

      let capturedArgs: string[] = [];
      const mockRunner: SopsRunner = (args) => {
        capturedArgs = args;
      };

      const result = executeSops({
        environment: 'prod',
        keyFile,
        operation: 'decrypt',
        runner: mockRunner,
      });

      expect(result.status).to.equal('success');
      expect(result.outputFile).to.equal('.env.prod');
      expect(capturedArgs).to.deep.equal([
        '--decrypt',
        '--input-type',
        'binary',
        '--output-type',
        'binary',
        '--output',
        '.env.prod',
        '.env.prod.enc',
      ]);
    });

    it('throws descriptive error when sops is not installed', () => {
      writeFileSync(join(tempDir, '.env.dev'), 'SECRET=value');
      const keyFile = join(tempDir, 'age.txt');
      writeFileSync(keyFile, 'AGE-SECRET-KEY-1...');

      expect(() =>
        executeSops({
          environment: 'dev',
          keyFile,
          operation: 'encrypt',
          runner: enoentRunner,
        }),
      ).to.throw('sops is not installed');
    });

    it('wraps sops stderr on failure', () => {
      writeFileSync(join(tempDir, '.env.dev'), 'SECRET=value');
      const keyFile = join(tempDir, 'age.txt');
      writeFileSync(keyFile, 'AGE-SECRET-KEY-1...');

      expect(() =>
        executeSops({
          environment: 'dev',
          keyFile,
          operation: 'encrypt',
          runner: stderrRunner,
        }),
      ).to.throw('sops encrypt failed for .env.dev: age: decryption failed');
    });
  });

  describe('decryptToString', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = join(tmpdir(), `sops-string-test-${Date.now()}`);
      mkdirSync(tempDir, { recursive: true });
    });

    afterEach(() => {
      rmSync(tempDir, { force: true, recursive: true });
    });

    function encryptedFile(): string {
      const file = join(tempDir, '.env.prod.enc');
      writeFileSync(file, 'encrypted-data');
      return file;
    }

    it('decrypts to stdout with no --output and the key file in the child env', () => {
      const file = encryptedFile();
      let capturedArgs: string[] = [];
      let capturedEnv: Record<string, string | undefined> = {};
      const runner: SopsOutputRunner = (args, env) => {
        capturedArgs = args;
        capturedEnv = env;
        return 'A=1\nB=2\n';
      };

      const output = decryptToString({
        file,
        keyFile: '/keys/age.txt',
        runner,
      });

      expect(output).to.equal('A=1\nB=2\n');
      expect(capturedArgs).to.deep.equal([
        '--decrypt',
        '--input-type',
        'binary',
        '--output-type',
        'binary',
        file,
      ]);
      expect(capturedArgs).to.not.include('--output');
      expect(capturedEnv.SOPS_AGE_KEY_FILE).to.equal('/keys/age.txt');
    });

    it('writes nothing to disk', () => {
      const file = encryptedFile();

      decryptToString({ file, keyFile: '/keys/age.txt', runner: () => 'A=1' });

      expect(readdirSync(tempDir)).to.deep.equal(['.env.prod.enc']);
    });

    it('names the file when it does not exist, without running sops', () => {
      let called = false;

      expect(() =>
        decryptToString({
          file: join(tempDir, 'missing.enc'),
          keyFile: '/keys/age.txt',
          runner() {
            called = true;
            return '';
          },
        }),
      ).to.throw(/Encrypted file not found.*missing\.enc/);
      expect(called).to.equal(false);
    });

    it('throws descriptive error when sops is not installed', () => {
      expect(() =>
        decryptToString({
          file: encryptedFile(),
          keyFile: '/keys/age.txt',
          runner: enoentRunner as unknown as SopsOutputRunner,
        }),
      ).to.throw('sops is not installed');
    });

    it('wraps sops stderr on failure', () => {
      const file = encryptedFile();

      expect(() =>
        decryptToString({
          file,
          keyFile: '/keys/age.txt',
          runner: stderrRunner as unknown as SopsOutputRunner,
        }),
      ).to.throw(`sops decrypt failed for ${file}: age: decryption failed`);
    });
  });

  describe('resolveAgeKeyFile', () => {
    const present = new Set(['/env/age.txt', 'back/.keys/age.txt']);
    const exists = (path: string) => present.has(path);

    it('uses SOPS_AGE_KEY_FILE when it is set and exists', () => {
      expect(
        resolveAgeKeyFile({ backDir: 'back', env: { SOPS_AGE_KEY_FILE: '/env/age.txt' }, exists }),
      ).to.equal('/env/age.txt');
    });

    it('falls back to <back.dir>/.keys/age.txt when the variable is unset', () => {
      expect(resolveAgeKeyFile({ backDir: 'back', env: {}, exists })).to.equal(
        'back/.keys/age.txt',
      );
    });

    it('does not fall back when SOPS_AGE_KEY_FILE points to a missing file', () => {
      expect(() =>
        resolveAgeKeyFile({
          backDir: 'back',
          env: { SOPS_AGE_KEY_FILE: '/gone/age.txt' },
          exists,
        }),
      ).to.throw('/gone/age.txt');
    });

    it('names both locations when neither exists', () => {
      let message = '';
      try {
        resolveAgeKeyFile({ backDir: 'api', env: {}, exists });
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).to.include('SOPS_AGE_KEY_FILE');
      expect(message).to.include('api/.keys/age.txt');
    });
  });
});
