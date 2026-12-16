import type { CodegenConfig } from '@graphql-codegen/cli';

// Reads the committed `.graphql` files of the backend: no running backend is needed.
const config: CodegenConfig = {
  schema: '../backend/src/**/*.graphql',
  documents: ['src/**/*.graphql.ts'],
  hooks: { afterOneFileWrite: ['prettier --write'] },
  generates: {
    './src/app/aurora.types.ts': {
      plugins: ['typescript', 'typescript-operations'],
      config: {
        useTypeImports: true,
        enumsAsTypes: false,
        // Only what the operations of this application use: the whole schema is 1.5 MB
        onlyOperationTypes: true,
        namingConvention: { enumValues: 'keep' },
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
