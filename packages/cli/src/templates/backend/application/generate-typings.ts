import { GraphQLDefinitionsFactory } from '@nestjs/graphql';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'path';
import * as prettier from 'prettier';

const outputPath = join(process.cwd(), 'src/@api/graphql.ts');

const definitionsFactory = new GraphQLDefinitionsFactory();
await definitionsFactory.generate({
  typePaths: ['./src/**/*.graphql'],
  path: outputPath,
});

// The factory writes its own style, not the project's: without this step a later Prettier pass
// over the file and the next regeneration rewrite it back and forth (~13k lines each way).
const prettierConfig = await prettier.resolveConfig(outputPath);
const generated = await readFile(outputPath, 'utf8');
await writeFile(
  outputPath,
  await prettier.format(generated, { ...prettierConfig, filepath: outputPath }),
);
