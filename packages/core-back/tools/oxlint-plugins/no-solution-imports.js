/**
 * oxlint jsPlugin replacing ESLint's `no-restricted-imports` for this package.
 *
 * oxlint has no native `no-restricted-imports` rule (confirmed against `oxlint --rules`), so the
 * framework/solution boundary this package's former `eslint.config.mjs` enforced is reimplemented
 * here as a minimal local plugin instead of pulling in `eslint-plugin-boundaries` — that plugin
 * classifies paths it can resolve inside ITS OWN project tree, while the forbidden specifiers here
 * (`@app/*`, `@api/*`, ...) belong to `backend/`'s tsconfig, not this package's, and never resolve
 * from here.
 */

const FORBIDDEN_PATTERNS = [
  { test: /(^|\/)backend\/src\//, label: '**/backend/src/**' },
  { test: /^@app\//, label: '@app/*' },
  { test: /^@api\//, label: '@api/*' },
  { test: /^@bridges\//, label: '@bridges/*' },
  { test: /^@config\//, label: '@config/*' },
];

const MESSAGE =
  'The framework package cannot import solution code (matched "{{pattern}}"). Invert the ' +
  'dependency: declare a port here and let the solution supply the adapter.';

/** @param {{ report: Function }} context @param {import('estree').Node} node @param {string} source */
function checkSource(context, node, source) {
  const match = FORBIDDEN_PATTERNS.find((p) => p.test.test(source));
  if (match) {
    context.report({ node, message: MESSAGE.replace('{{pattern}}', match.label) });
  }
}

export default {
  meta: { name: 'no-solution-imports' },
  rules: {
    'no-solution-imports': {
      create(context) {
        return {
          ImportDeclaration(node) {
            checkSource(context, node, node.source.value);
          },
          ExportNamedDeclaration(node) {
            if (node.source) checkSource(context, node, node.source.value);
          },
          ExportAllDeclaration(node) {
            checkSource(context, node, node.source.value);
          },
          ImportExpression(node) {
            if (node.source.type === 'Literal' && typeof node.source.value === 'string') {
              checkSource(context, node, node.source.value);
            }
          },
        };
      },
    },
  },
};
