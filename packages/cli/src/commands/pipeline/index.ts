import select from '@inquirer/select';
import { Command, Flags } from '@oclif/core';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The pipeline sets, beside the compiled module: `dist/templates/pipeline` once built and
 * installed (the build copies `src/templates` there), `src/templates/pipeline` under ts-node.
 */
export function getPipelineTemplatesDir(): string {
  return resolve(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    '..',
    'templates',
    'pipeline',
  );
}

/** Every file under `dir`, dotfiles included, as paths relative to `dir`. */
function listFiles(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const path = join(dir, entry.name);
      return entry.isDirectory() ? listFiles(path, base) : [relative(base, path)];
    })
    .sort();
}

export default class Pipeline extends Command {
  static override description =
    'Generate a deploy workflow and its supporting files from templates (interactive).';
  static override examples = [
    '<%= config.bin %> pipeline',
    '<%= config.bin %> pipeline --force',
  ];
  static override flags = {
    force: Flags.boolean({
      char: 'f',
      default: false,
      description: 'Overwrite existing files of the set',
    }),
  };

  public async run(): Promise<void> {
    const { flags } = await this.parse(Pipeline);

    const from = await this.selectFrom();
    const to = await this.selectTo(from);

    const setDir = resolve(getPipelineTemplatesDir(), from, to);
    if (!existsSync(setDir)) {
      this.error(`Template set not found: ${setDir}`);
    }

    const files = listFiles(setDir);
    const existing = files.filter((file) => existsSync(resolve(file)));

    if (existing.length > 0 && !flags.force) {
      this.error(
        `These files already exist and nothing was written:\n${existing.map((file) => `  - ${file}`).join('\n')}\nUse --force to overwrite.`,
      );
    }

    for (const file of files) {
      const output = resolve(file);
      mkdirSync(dirname(output), { recursive: true });
      writeFileSync(output, readFileSync(join(setDir, file), 'utf8'), 'utf8');
      this.log(`Generated: ${file}`);
    }
  }

  protected async selectFrom(): Promise<string> {
    const choices = readdirSync(getPipelineTemplatesDir(), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => ({ name: d.name, value: d.name }));

    if (choices.length === 1) return choices[0].value;

    return select({
      choices,
      message: 'From which CI/CD platform will you deploy?',
    });
  }

  protected async selectTo(from: string): Promise<string> {
    const fromDir = resolve(getPipelineTemplatesDir(), from);
    const choices = readdirSync(fromDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => ({ name: d.name, value: d.name }));

    if (choices.length === 1) return choices[0].value;

    return select({
      choices,
      message: 'To which hosting platform will it be deployed?',
    });
  }
}
