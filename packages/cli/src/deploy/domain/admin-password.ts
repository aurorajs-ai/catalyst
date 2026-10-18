const PASSWORD_ENV_VAR = 'CATALYST_COOLIFY_ADMIN_PASSWORD';
const MIN_LENGTH = 8;

const RULES: ReadonlyArray<{ description: string; test: (value: string) => boolean }> = [
  { description: `at least ${MIN_LENGTH} characters`, test: (value) => value.length >= MIN_LENGTH },
  { description: 'an uppercase letter', test: (value) => /[A-Z]/.test(value) },
  { description: 'a lowercase letter', test: (value) => /[a-z]/.test(value) },
  { description: 'a digit', test: (value) => /\d/.test(value) },
  { description: 'a symbol', test: (value) => /[^A-Za-z0-9]/.test(value) },
];

/**
 * Checks the Coolify admin password against Coolify's own rules. The message
 * names the variable and the unmet rules, never the value.
 */
export function assertCoolifyAdminPassword(password: string | undefined): void {
  if (!password) {
    throw new Error(
      `${PASSWORD_ENV_VAR} is required because the Coolify admin account does not exist on the server yet.`,
    );
  }

  const unmet = RULES.filter((rule) => !rule.test(password)).map(
    (rule) => rule.description,
  );

  if (unmet.length > 0) {
    throw new Error(
      `${PASSWORD_ENV_VAR} does not meet Coolify's password rules. It needs: ${unmet.join(', ')}.`,
    );
  }
}
