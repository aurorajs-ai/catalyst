import type { Project, SourceFile } from 'ts-morph';

/**
 * Context passed to each package install script.
 */
export interface PackageInstallerContext {
  /** Execute a shell command in the workspace directory. */
  exec: (cmd: string, args: string[]) => Promise<void>;
  /** Install packages via pnpm --filter from the monorepo root. */
  install: (packages: string[], opts?: { dev?: boolean }) => Promise<void>;
  /** ts-morph Project pre-configured with the target project's tsconfig. */
  project: Project;
  /** Resolve and get a source file from the target project's src directory. */
  sourceFile: (...segments: string[]) => SourceFile;
}

/**
 * Signature every package install.ts must export as default.
 */
export type PackageInstaller = (ctx: PackageInstallerContext) => Promise<void>;
