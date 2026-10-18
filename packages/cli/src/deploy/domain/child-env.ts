/**
 * The secrets the CLI itself reads from its environment. No child process it spawns (ssh, scp, gh,
 * sops, git, ssh-keygen) receives them: a child gets a secret only through the variable it
 * documents as its own secret input (`GH_TOKEN` for gh, `SOPS_AGE_KEY_FILE` for sops), which are
 * not in this list.
 */
export const CLI_SECRET_ENV_VARS: readonly string[] = [
  'CATALYST_BACKUP_AZURE_KEY',
  'CATALYST_BACKUP_ENCRYPTION_PASSWORD',
  'CATALYST_BACKUP_FTPS_PASSWORD',
  'CATALYST_BACKUP_S3_ACCESS_KEY',
  'CATALYST_BACKUP_S3_SECRET_KEY',
  'CATALYST_BACKUP_SFTP_PASSWORD',
  'CATALYST_COOLIFY_ADMIN_PASSWORD',
  'CATALYST_GHCR_TOKEN',
  'CATALYST_SUDO_PASSWORD',
  'IONOS_API_KEY',
  'PLESK_API_KEY',
  'SOPS_AGE_SECRET_KEY',
];

/** `source` without the CLI's own secrets, plus the tool's documented inputs in `extra`. */
export function childEnvironment(
  extra: Record<string, string | undefined> = {},
  source: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const kept = Object.entries(source).filter(([name]) => !CLI_SECRET_ENV_VARS.includes(name));

  return { ...Object.fromEntries(kept), ...extra };
}
