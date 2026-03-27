import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// ─── Types ─────────────────────────────────────────────────────────

export type SopsOperation = 'decrypt' | 'encrypt';

export interface SopsResult {
  environment: string;
  message?: string;
  outputFile: string;
  status: 'skipped' | 'success';
}

// ─── Runner abstraction (for testing) ──────────────────────────────

export type SopsRunner = (
  args: string[],
  env: Record<string, string | undefined>,
) => void;

const defaultRunner: SopsRunner = (args, env) => {
  execFileSync('sops', args, { env, stdio: 'pipe' });
};

// ─── Path resolution ───────────────────────────────────────────────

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

// ─── Execute sops ──────────────────────────────────────────────────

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
    runner(args, { ...process.env, SOPS_AGE_KEY_FILE: keyFilePath });
  } catch (error) {
    if (isEnoentError(error)) {
      throw new Error(
        'sops is not installed. Install it from https://github.com/getsops/sops',
      );
    }

    const stderr =
      error instanceof Error && 'stderr' in error
        ? String((error as NodeJS.ErrnoException & { stderr: unknown }).stderr)
        : String(error);
    throw new Error(`sops ${operation} failed for ${inputFile}: ${stderr}`);
  }

  return { environment, outputFile, status: 'success' };
}

// ─── Helpers ───────────────────────────────────────────────────────

function isEnoentError(error: unknown): boolean {
  return (
    error instanceof Error &&
    'code' in error &&
    (error as NodeJS.ErrnoException).code === 'ENOENT'
  );
}
