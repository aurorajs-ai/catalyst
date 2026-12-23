import { Args, Command, Flags } from '@oclif/core';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';

import type { GenerationContext, Scope } from '../../generator/domain/model.ts';

import { loadPackageOwnedBoundedContexts } from '../../generator/domain/bounded-context-ownership.ts';
import {
  assertBlueprintFolderExists,
  assertRelationshipModulePathsExist,
  loadSchema,
} from '../../generator/domain/schema-loader.ts';
import { loadLockFiles } from '../../generator/engine/lock-file.ts';
import { getBaseTemplatesDir } from '../../generator/engine/template-engine.ts';
import { generateBackAgent } from '../../generator/handlers/agent.handler.ts';
import { generateBackModule } from '../../generator/handlers/back.handler.ts';
import { generateFrontModule } from '../../generator/handlers/front.handler.ts';
import { toCurrentPath } from '../../origin/domain/origin-file.ts';
import { resolveReviewMode } from '../../origin/interactive/review-mode.ts';
import {
  createDefaultReviewSessionIo,
  runReviewSession,
} from '../../origin/interactive/review-session.ts';

export default class Generate extends Command {
  static override args = {
    scope: Args.string({
      description: 'Scope where the command will act.',
      options: ['back', 'front'],
      required: true,
    }),
    // eslint-disable-next-line perfectionist/sort-objects -- positional order matters for oclif
    element: Args.string({
      description: 'Type of element to generate.',
      options: ['module', 'agent'],
      required: true,
    }),
  };
  static override description =
    "Generate a module's source code from its YAML definition, or an agent's from its .agent file.";
  static override examples = [
    '<%= config.bin %> generate back module --name=iam/account',
    '<%= config.bin %> generate front module --name=iam/account',
    '<%= config.bin %> generate back module --name=iam/account --tests --force',
    '<%= config.bin %> generate back module --name=iam/account --target=api',
    '<%= config.bin %> generate back agent --name=tools/assistant',
  ];
  static override flags = {
    force: Flags.boolean({
      char: 'f',
      default: false,
      description: 'Overwrite existing files.',
    }),
    name: Flags.string({
      char: 'n',
      description: 'Bounded context and module or agent (e.g. "iam/account").',
      required: true,
    }),
    'no-review': Flags.boolean({
      default: false,
      description: 'Skip the interactive review of generated `.origin` files.',
      exclusive: ['review'],
    }),
    noGraphQLTypes: Flags.boolean({
      char: 'g',
      default: false,
      description: 'Skip GraphQL type generation.',
    }),
    overwriteInterface: Flags.boolean({
      char: 'w',
      default: false,
      description: 'Overwrite front-end interfaces.',
    }),
    review: Flags.boolean({
      default: false,
      description:
        'Force the interactive review of generated `.origin` files.',
      exclusive: ['no-review'],
    }),
    target: Flags.string({
      description:
        'Output subdirectory (default: "backend" for back, "frontend" for front).',
    }),
    tests: Flags.boolean({
      char: 't',
      default: false,
      description: 'Generate e2e test files.',
    }),
    verbose: Flags.boolean({
      char: 'v',
      default: false,
      description: 'Report all steps on screen.',
    }),
  };

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(Generate);

    if (args.element === 'agent') {
      await this.generateAgent(args.scope as Scope, flags);
      return;
    }

    const scope = args.scope as Scope;
    const defaultDir = scope === 'back' ? 'backend' : 'frontend';
    const baseDir = flags.target ?? defaultDir;

    const { boundedContextName, moduleName } = this.parseName(flags.name);

    // First check of the run: without it, a project with no blueprint folder fails later on the
    // missing lockfile, and that error does not name the folder.
    try {
      assertBlueprintFolderExists();
    } catch (error) {
      this.error((error as Error).message);
    }

    // D17: where a bounded context registers depends on who owns it, read from the lockfile before
    // anything is loaded or written.
    let packageOwnedBoundedContexts: GenerationContext['packageOwnedBoundedContexts'];
    try {
      packageOwnedBoundedContexts = loadPackageOwnedBoundedContexts(process.cwd(), getBaseTemplatesDir());
    } catch (error) {
      this.error((error as Error).message);
    }

    const schema = loadSchema(boundedContextName, moduleName);
    assertRelationshipModulePathsExist(schema);
    const lockFiles = loadLockFiles(boundedContextName, moduleName, scope);

    const ctx: GenerationContext = {
      baseDir,
      flags: {
        force: flags.force,
        noGraphQLTypes: flags.noGraphQLTypes,
        overwriteInterface: flags.overwriteInterface,
        tests: flags.tests,
        verbose: flags.verbose,
      },
      lockFiles,
      overwrittenFiles: [],
      packageOwnedBoundedContexts,
      schema,
      scope,
    };

    let originFiles: string[] = [];
    let patchedFileCount = 0;
    let ignoredFileCount = 0;
    let declaredSurfaceObligationCount = 0;

    if (args.scope === 'back') {
      const result = await generateBackModule(ctx, {
        hasTestingFiles: flags.tests,
      });

      originFiles = result.originFiles;
      patchedFileCount = result.patchedFiles.length;
      ignoredFileCount = result.ignoredFiles.length;
      declaredSurfaceObligationCount = result.declaredSurfaceObligations.length;
      this.log(
        `Back-end module "${boundedContextName}/${moduleName}" generated.`,
      );

      if (!flags.noGraphQLTypes) {
        this.log('Generating GraphQL types...');
        try {
          execFileSync('pnpm', ['back:graphql:types'], { stdio: 'inherit' });
        } catch {
          this.warn(
            'GraphQL type generation failed. Run "pnpm back:graphql:types" manually.',
          );
        }
      }
    }

    if (args.scope === 'front') {
      const result = await generateFrontModule(ctx);

      originFiles = result.originFiles;
      patchedFileCount = result.patchedFiles.length;
      ignoredFileCount = result.ignoredFiles.length;
      declaredSurfaceObligationCount = result.declaredSurfaceObligations.length;
      this.log(
        `Front-end module "${boundedContextName}/${moduleName}" generated.`,
      );
    }

    // Always visible (not gated by --verbose): the count is the signal that
    // was missing in the incident of 2026-09-02, where a `--force` sweep
    // resurrected deliberately-deleted routes and nobody noticed until the
    // `git diff` was read (harden-generator-emission-contract, section 4).
    if (patchedFileCount > 0) {
      const noun = patchedFileCount === 1 ? 'file' : 'files';
      this.log(`${patchedFileCount} shared ${noun} patched in place.`);
    }

    // Judgment Day round 1, finding 1d: an opt-out taking effect is as
    // significant as a patch — report it next to the patched-file count
    // instead of leaving it to a log line under --verbose nobody reads.
    if (ignoredFileCount > 0) {
      const noun = ignoredFileCount === 1 ? 'file' : 'files';
      this.log(`${ignoredFileCount} ignored ${noun} skipped (opted out via "ignored file").`);
    }

    // Defect E (section 9 / D11): always visible, mirroring the line above —
    // a declared-surface obligation is a named contract the consumer now
    // owns, not a fire-and-forget log line under --verbose.
    if (declaredSurfaceObligationCount > 0) {
      const noun = declaredSurfaceObligationCount === 1 ? 'obligation' : 'obligations';
      this.log(
        `${declaredSurfaceObligationCount} declared-surface ${noun} reported. Run with --verbose to see them.`,
      );
    }

    await this.reviewOriginFiles(originFiles, flags);
  }

  private async generateAgent(
    scope: Scope,
    flags: {
      force: boolean;
      name: string;
      'no-review': boolean;
      review: boolean;
      target?: string;
      verbose: boolean;
    },
  ): Promise<void> {
    if (scope !== 'back') {
      this.error('An agent has no front-end code. Run "catalyst generate back agent".');
    }

    const parts = flags.name.split('/');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      this.error('The --name flag must follow the format "bounded-context/agent".');
    }

    let originFiles: string[] = [];
    try {
      assertBlueprintFolderExists();
      ({ originFiles } = await generateBackAgent(this, {
        agentName: parts[1],
        baseDir: flags.target ?? 'backend',
        boundedContextName: parts[0],
        force: flags.force,
        verbose: flags.verbose,
      }));
    } catch (error) {
      this.error((error as Error).message);
    }

    this.log(`Agent "${flags.name}" generated.`);
    await this.reviewOriginFiles(originFiles, flags);
  }

  private async reviewOriginFiles(
    originFiles: string[],
    flags: { 'no-review': boolean; review: boolean },
  ): Promise<void> {
    // Nothing produced → no review, no hint, regardless of mode or TTY.
    if (originFiles.length === 0) return;

    const mode = resolveReviewMode({
      isTty: Boolean(process.stdout.isTTY),
      noReview: flags['no-review'],
      review: flags.review,
    });

    if (mode === 'skip') {
      this.logOriginSummary(originFiles.length);
      return;
    }

    // Interactive: walk the user through the files this run produced, then
    // report any they left pending (e.g. they chose Finish early).
    const entries = originFiles.map((origin) => ({
      current: toCurrentPath(origin),
      origin,
    }));
    await runReviewSession(
      entries,
      createDefaultReviewSessionIo((message) => {
        this.log(message);
      }),
    );

    const residual = originFiles.filter((origin) => fs.existsSync(origin));
    if (residual.length > 0) this.logOriginSummary(residual.length);
  }

  private logOriginSummary(count: number): void {
    const noun = count === 1 ? 'file' : 'files';
    this.log(
      `${count} origin ${noun} pending review. Run "catalyst origin list" to inspect or "catalyst origin review" for an interactive walk-through.`,
    );
  }

  private parseName(name: string): {
    boundedContextName: string;
    moduleName: string;
  } {
    const parts = name.split('/');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      this.error(
        'The --name flag must follow the format "bounded-context/module" (e.g. "iam/account").',
      );
    }

    return {
      boundedContextName: parts[0],
      moduleName: parts[1],
    };
  }
}
