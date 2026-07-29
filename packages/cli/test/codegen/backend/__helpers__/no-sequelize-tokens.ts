/**
 * Shared assertion for re-targeted Drizzle template render tests: proves the
 * ABSENCE of Sequelize-shaped output. See tasks.md §1.2.
 */

interface ForbiddenToken {
  label: string;
  pattern: RegExp;
}

const FORBIDDEN_TOKENS: ForbiddenToken[] = [
  { label: '@Table', pattern: /@Table/ },
  { label: 'DataTypes.', pattern: /DataTypes\./ },
  { label: 'SequelizeModule.forFeature', pattern: /SequelizeModule\.forFeature/ },
  { label: '.$add(', pattern: /\.\$add\(/ },
  { label: '.$set(', pattern: /\.\$set\(/ },
  { label: 'updateOnDuplicate', pattern: /updateOnDuplicate/ },
  { label: 'SequelizeCatalystRepository', pattern: /SequelizeCatalystRepository/ },
];

/**
 * Throws if `rendered` contains any Sequelize-coupled token. Collects every
 * match (not just the first) so a single failing assertion reports the full
 * list of leftover Sequelize tokens. The error message uses the LITERAL token
 * text (not the regex source) so tests can assert on it with a plain
 * substring-shaped regex.
 */
export function assertNoSequelizeTokens(rendered: string): void {
  const found = FORBIDDEN_TOKENS.filter(({ pattern }) => pattern.test(rendered)).map(
    ({ label }) => label,
  );

  if (found.length > 0) {
    throw new Error(
      `Expected no Sequelize tokens in rendered output, but found: ${found.join(', ')}`,
    );
  }
}
