import type { CodegenConfig } from '@graphql-codegen/cli';

const typesConfig = {
  useTypeImports: true,
  enumsAsTypes: false,
  namingConvention: {
    enumValues: 'keep',
  },
  strictScalars: true,
  defaultScalarType: 'unknown',
  scalars: {
    GraphQLString: 'string',
    GraphQLInt: 'number',
    GraphQLFloat: 'number',
    GraphQLBoolean: 'boolean',
    GraphQLISODateTime: 'string',
    GraphQLTimestamp: 'number',
    JSON: 'any',
    Any: 'any',
    Upload: 'File',
  },
};

const config: CodegenConfig = {
  schema: '../backend/src/**/*.graphql',
  documents: ['src/**/*.{graphql,widgets}.ts'],
  // Without this the output diverges from the committed (Prettier-formatted) file on every
  // prestart/prebuild, and that local diff collides with every PR that regenerates the types.
  hooks: { afterOneFileWrite: ['prettier --write'] },
  // Two files because typescript-operations 7 declares the enum and input types its operations use:
  // in the same file as the `typescript` plugin (the schema object types the app imports) every one
  // of them is declared twice. aurora.types.ts re-exports the operations, so imports stay unchanged.
  generates: {
    './src/app/aurora.types.ts': {
      plugins: [
        'typescript',
        { add: { placement: 'append', content: "export type * from './aurora.operations';" } },
      ],
      config: typesConfig,
    },
    './src/app/aurora.operations.ts': {
      plugins: ['typescript-operations'],
      config: { ...typesConfig, importSchemaTypesFrom: './src/app/aurora.types.ts' },
    },
  },
};
export default config;
