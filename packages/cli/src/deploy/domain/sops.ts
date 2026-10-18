import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { childEnvironment } from './child-env.js';

export type SopsOperation = 'decrypt' | 'encrypt';

export interface SopsResult {
  environment: string;
  message?: string;
  outputFile: string;
  status: 'skipped' | 'success';
}

/** Injectable runner for testing. */
export type SopsRunner = (
  args: string[],
  env: Record<string, string | undefined>,
) => void;

/** Like {@link SopsRunner}, but returns what sops printed on stdout. */
export type SopsOutputRunner = (
  args: string[],
  env: Record<string, string | undefined>,
) => string;

const defaultRunner: SopsRunner = (args, env) => {
  execFileSync('sops', args, { env, stdio: 'pipe' });
};

const defaultOutputRunner: SopsOutputRunner = (args, env) =>
  execFileSync('sops', args, {
    encoding: 'utf8',
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

export function resolveSopsFiles(
  environment: string,
  operation: SopsOperation,
): { inputFile: string; outputFile: string } {
  const plain = `.env.${environment}`;
  const encrypted = `.env.${environment}.enc`;

  return operation === 'encrypt'
    ? { inputFile: plain, outputFile: encrypted }
    : { inputFile: encrypted, outputFile: plain };
}

export function executeSops(options: {
  environment: string;
  keyFile: string;
  operation: SopsOperation;
  runner?: SopsRunner;
}): SopsResult {
  const { environment, keyFile, operation, runner = defaultRunner } = options;

  const keyFilePath = resolve(keyFile);
  const { inputFile, outputFile } = resolveSopsFiles(environment, operation);

  if (!existsSync(inputFile)) {
    return {
      environment,
      message: `Input file not found: ${inputFile}`,
      outputFile,
      status: 'skipped',
    };
  }

  if (!existsSync(keyFilePath)) {
    throw new Error(`Key file not found: ${keyFilePath}`);
  }

  const args = [
    `--${operation}`,
    '--input-type',
    'binary',
    '--output-type',
    'binary',
    '--output',
    outputFile,
    inputFile,
  ];

  try {
    runner(args, childEnvironment({ SOPS_AGE_KEY_FILE: keyFilePath }));
  } catch (error) {
    throw sopsFailure(error, operation, inputFile);
  }

  return { environment, outputFile, status: 'success' };
}

function isEnoentError(error: unknown): boolean {
  return (
    error instanceof Error &&
    'code' in error &&
    (error as NodeJS.ErrnoException).code === 'ENOENT'
  );
}

function sopsFailure(
  error: unknown,
  operation: SopsOperation,
  inputFile: string,
): Error {
  if (isEnoentError(error)) {
    return new Error(
      'sops is not installed. Install it from https://github.com/getsops/sops',
    );
  }

  const stderr =
    error instanceof Error && 'stderr' in error
      ? String((error as NodeJS.ErrnoException & { stderr: unknown }).stderr)
      : String(error);
  return new Error(`sops ${operation} failed for ${inputFile}: ${stderr}`);
}

/**
 * Picks the age key: `SOPS_AGE_KEY_FILE` when declared, else
 * `<backDir>/.keys/age.txt`. A declared variable never falls back, so a typo in
 * it fails here instead of silently using another key.
 */
export function resolveAgeKeyFile(options: {
  backDir: string;
  env?: Record<string, string | undefined>;
  exists?: (path: string) => boolean;
}): string {
  const {
    backDir,
    env = process.env,
    exists = existsSync,
  } = options;
  const declared = env.SOPS_AGE_KEY_FILE;

  if (declared) {
    if (!exists(declared)) {
      throw new Error(
        `Age key file not found: ${declared} (from SOPS_AGE_KEY_FILE).`,
      );
    }

    return declared;
  }

  const fallback = join(backDir, '.keys', 'age.txt');
  if (!exists(fallback)) {
    throw new Error(
      `Age key not found. Set SOPS_AGE_KEY_FILE, or place the key at ${fallback}.`,
    );
  }

  return fallback;
}

/**
 * Decrypts a SOPS file into memory: the plaintext is returned from stdout and
 * never written to disk. The key reaches sops through its documented
 * `SOPS_AGE_KEY_FILE` env var, so its content is never read here.
 */
export function decryptToString(options: {
  file: string;
  keyFile: string;
  runner?: SopsOutputRunner;
}): string {
  const { file, keyFile, runner = defaultOutputRunner } = options;

  if (!existsSync(file)) {
    throw new Error(`Encrypted file not found: ${file}`);
  }

  const args = [
    '--decrypt',
    '--input-type',
    'binary',
    '--output-type',
    'binary',
    file,
  ];

  try {
    return runner(args, childEnvironment({ SOPS_AGE_KEY_FILE: resolve(keyFile) }));
  } catch (error) {
    throw sopsFailure(error, 'decrypt', file);
  }
}
