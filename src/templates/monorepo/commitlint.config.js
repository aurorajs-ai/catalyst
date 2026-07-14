// Template payload: executes DOWNSTREAM as CommonJS (the scaffolded monorepo
// root has no "type": "module"), where `module` is defined. This repo lints
// it as ESM, hence the targeted exception.
// eslint-disable-next-line no-undef
module.exports = {
  extends: ['@commitlint/config-conventional'],
  // ignore commit messages that are just version numbers
  // e.g., "v1.0.0"
  ignores: [(message) => /^v\d+\.\d+\.\d+$/.test(message)],
  rules: {
    // subject-max-length not set — header-max-length (100) is sufficient
    // Body
    'body-max-line-length': [2, 'always', 100],
    // Header
    'header-max-length': [2, 'always', 100],
    // Subject (disabled to allow uppercase in file names like CONTEXT.md)
    'subject-case': [0],
    'subject-empty': [2, 'never'],
    'type-enum': [
      2,
      'always',
      [
        'feat',
        'fix',
        'refactor',
        'docs',
        'style',
        'test',
        'chore',
        'perf',
        'ci',
        'build',
        'revert',
      ],
    ],
  },
};
