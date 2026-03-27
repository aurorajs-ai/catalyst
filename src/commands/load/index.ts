import { Args, Command, Flags } from '@oclif/core';
import { execFileSync } from 'node:child_process';

import type { GenerationContext, Scope } from '../../generator/domain/model.js';

import { loadProjectType } from '../../generator/domain/project-config.js';
import { loadSchema } from '../../generator/domain/schema-loader.js';
import { loadLockFiles } from '../../generator/engine/lock-file.js';
import { reviewOverwrites } from '../../generator/engine/review-overwrites.js';
import { generateBackModule } from '../../generator/handlers/back.handler.js';
import { generateFrontModule } from '../../generator/handlers/front.handler.js';

export default class Load extends Command {
  static override args = {
    scope: Args.string({
      description: 'Scope where the command will act.',
      options: ['back', 'front'],
      required: true,
    }),
    // eslint-disable-next-line perfectionist/sort-objects -- positional order matters for oclif
    element: Args.string({
      description: 'Type of element to load.',
      options: ['module'],
      required: true,
    }),
  };
  static override description =
    'Load a module from its YAML definition and generate code.';
  static override examples = [
    '<%= config.bin %> load back module --name=iam/account',
    '<%= config.bin %> load front module --name=iam/account',
    '<%= config.bin %> load back module --name=iam/account --tests --force',
    '<%= config.bin %> load back module --name=iam/account --target=api',
  ];
  static override flags = {
    force: Flags.boolean({
      char: 'f',
      default: false,
      description: 'Overwrite existing files.',
    }),
    name: Flags.string({
      char: 'n',
      description: 'Bounded context and module (e.g. "iam/account").',
      required: true,
    }),
    noGraphQLTypes: Flags.boolean({
      char: 'g',
      default: false,
      description: 'Skip GraphQL type generation.',
    }),
    noReview: Flags.boolean({
      default: false,
      description: 'Skip interactive origin file review.',
    }),
    overwriteInterface: Flags.boolean({
      char: 'w',
      default: false,
      description: 'Overwrite front-end interfaces.',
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
    const { args, flags } = await this.parse(Load);

    if (args.element !== 'module') return;

    const scope = args.scope as Scope;
    const projectType = loadProjectType();
    const defaultDir =
      scope === 'back'
        ? projectType === 'lite'
          ? 'backend-lite'
          : 'backend'
        : 'frontend';
    const baseDir = flags.target ?? defaultDir;

    const { boundedContextName, moduleName } = this.parseName(flags.name);

    const schema = loadSchema(boundedContextName, moduleName);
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
      projectType,
      schema,
      scope,
    };

    let originFiles: string[] = [];

    if (args.scope === 'back') {
      const result = await generateBackModule(ctx, {
        hasTestingFiles: flags.tests,
      });

      originFiles = result.originFiles;
      this.log(
        `Back-end module "${boundedContextName}/${moduleName}" generated.`,
      );

      if (!flags.noGraphQLTypes) {
        const graphqlScript =
          projectType === 'lite'
            ? 'back-lite:graphql:types'
            : 'back:graphql:types';
        this.log('Generating GraphQL types...');
        try {
          execFileSync('pnpm', [graphqlScript], { stdio: 'inherit' });
        } catch {
          this.warn(
            `GraphQL type generation failed. Run "pnpm ${graphqlScript}" manually.`,
          );
        }
      }
    }

    if (args.scope === 'front') {
      const result = await generateFrontModule(ctx);

      originFiles = result.originFiles;
      this.log(
        `Front-end module "${boundedContextName}/${moduleName}" generated.`,
      );
    }

    await reviewOverwrites({
      interactive: !flags.noReview && Boolean(process.stdout.isTTY),
      logger: this,
      originFiles,
    });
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
