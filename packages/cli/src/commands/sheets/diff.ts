import select from '@inquirer/select';
import { Command, Flags } from '@oclif/core';
import * as jsYaml from 'js-yaml';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ora from 'ora';

import type { AuroraSchema } from '../../sheets/domain/types.ts';

import { loadConfig } from '../../deploy/domain/config.ts';
import { BLUEPRINT_FOLDER, SCHEMA_DEFINITION_EXTENSION } from '../../generator/domain/config.ts';
import { authenticateSheetsApi } from '../../sheets/domain/auth.ts';
import {
  formatDiff,
  formatDiffSummary,
  type SchemaDiff,
} from '../../sheets/sync/diff-engine.ts';
import { listModulesInSheet } from '../../sheets/sync/sheet-to-yaml.ts';

export default class Diff extends Command {
  static override description =
    'Show differences between Aurora YAML schemas and Google Sheets.';
  static override examples = [
    '<%= config.bin %> sheets diff --bc iam',
    '<%= config.bin %> sheets diff --all',
    '<%= config.bin %> sheets diff --all --summary',
  ];
  static override flags = {
    all: Flags.boolean({
      description: 'Diff all bounded contexts',
      exclusive: ['bc'],
    }),
    bc: Flags.string({
      description: 'Bounded context name',
    }),
    config: Flags.string({
      char: 'c',
      default: './aurora.yaml',
      description: 'Path to aurora.yaml config file',
    }),
    summary: Flags.boolean({
      description: 'Show only summary',
    }),
  };

  public async run(): Promise<void> {
    const { flags } = await this.parse(Diff);

    const config = loadConfig(flags.config);

    if (!config.sheets) {
      this.error(
        'No "sheets" section found in aurora.yaml.\n' +
          'Add a sheets.bounded_contexts block to your config.',
      );
    }

    const allNames = Object.keys(config.sheets.boundedContexts);

    if (allNames.length === 0) {
      this.error('No bounded contexts configured in sheets section.');
    }

    let boundedContexts: string[];
    if (flags.all) {
      boundedContexts = allNames;
    } else if (flags.bc) {
      if (!config.sheets.boundedContexts[flags.bc]) {
        this.error(
          `Bounded context "${flags.bc}" not found.\nAvailable: ${allNames.join(', ')}`,
        );
      }

      boundedContexts = [flags.bc];
    } else {
      const selected = await select({
        choices: allNames.map((name) => ({
          description: config.sheets!.boundedContexts[name].description,
          name,
          value: name,
        })),
        message: 'Select a bounded context to diff:',
      });
      boundedContexts = [selected];
    }

    const spinner = ora();
    const sheetsApi = await authenticateSheetsApi(spinner);

    const allDiffs: SchemaDiff[] = [];

     
    for (const bc of boundedContexts) {
      spinner.start(`Comparing: ${bc}`);

      const bcConfig = config.sheets.boundedContexts[bc];
      // eslint-disable-next-line no-await-in-loop
      const diffs = await this.diffBoundedContext(
        sheetsApi,
        bcConfig.spreadsheetId,
        bc,
      );

      allDiffs.push(...diffs);
      spinner.succeed(`Compared: ${bc}`);

      if (!flags.summary) {
        for (const diff of diffs) {
          this.log(formatDiff(diff));
        }
      }
    }

    this.log(formatDiffSummary(allDiffs));
  }

  private async diffBoundedContext(
    sheetsApi: Awaited<ReturnType<typeof authenticateSheetsApi>>,
    spreadsheetId: string,
    boundedContextName: string,
  ): Promise<SchemaDiff[]> {
    const blueprintPath = `./${BLUEPRINT_FOLDER}`;
    const bcPath = join(blueprintPath, boundedContextName);

    const diffs: SchemaDiff[] = [];

    // Load YAML schemas
    const yamlSchemas = new Map<string, AuroraSchema>();
    if (existsSync(bcPath)) {
      const files = readdirSync(bcPath);
      for (const file of files) {
        if (!file.endsWith(SCHEMA_DEFINITION_EXTENSION)) continue;
        const content = readFileSync(join(bcPath, file), 'utf8');
        const schema = jsYaml.load(content) as AuroraSchema;
        yamlSchemas.set(schema.moduleName, schema);
      }
    }

    // Load Sheet modules
    const modules = await listModulesInSheet(sheetsApi, spreadsheetId);

    // Compare
    for (const [name] of yamlSchemas) {
      if (modules.includes(name)) {
        diffs.push({
          hasChanges: false,
          metadataChanges: {},
          moduleName: name,
          pivotsChanged: [],
          propertiesAdded: [],
          propertiesModified: [],
          propertiesRemoved: [],
        });
      } else {
        diffs.push({
          hasChanges: true,
          metadataChanges: {},
          moduleName: name,
          pivotsChanged: [],
          propertiesAdded: [],
          propertiesModified: [],
          propertiesRemoved: [],
        });
      }
    }

    // Modules only in Sheet
    for (const mod of modules) {
      if (!yamlSchemas.has(mod)) {
        diffs.push({
          hasChanges: true,
          metadataChanges: {
            _note: { sheet: '(exists)', yaml: '(not found)' },
          },
          moduleName: mod,
          pivotsChanged: [],
          propertiesAdded: [],
          propertiesModified: [],
          propertiesRemoved: [],
        });
      }
    }

    return diffs;
  }
}
