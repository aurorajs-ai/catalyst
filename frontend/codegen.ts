import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  schema: '../backend/src/**/*.graphql',
  documents: ['src/**/*.{graphql,widgets}.ts'],
  // Without this the output diverges from the committed (Prettier-formatted) file on every
  // prestart/prebuild, and that local diff collides with every PR that regenerates the types.
  hooks: { afterOneFileWrite: ['prettier --write'] },
  generates: {
    './src/app/aurora.types.ts': {
      plugins: ['typescript', 'typescript-operations'],
      config: {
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
      },
    },
  },
};
export default config;
