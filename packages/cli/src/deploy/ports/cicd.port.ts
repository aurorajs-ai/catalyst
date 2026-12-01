/**
 * Port for pushing secrets and variables to a CI/CD provider (GitHub Actions,
 * GitLab CI, etc.) so generated workflows can consume them at deploy time.
 *
 * The reference adapter targets GitHub (`src/deploy/adapters/github-cicd`).
 */
/** A self-hosted runner as the provider lists it. */
export interface CiCdRunner {
  id: number;
  name: string;
}

export interface CiCdPort {
  /**
   * Create a one-hour registration token for a self-hosted runner of the repository.
   * The token is returned to the caller and never logged; callers MUST NOT put it in an argument list.
   *
   * @param params.repo - `owner/name` slug of the target repository.
   */
  createRunnerRegistrationToken(params: { repo: string }): Promise<string>;

  /** Delete a self-hosted runner registration by id. */
  deleteRunner(params: { id: number; repo: string }): Promise<void>;

  /**
   * Delete repository variables. A name the repository does not hold is an error:
   * callers delete only what `listVariables` showed.
   */
  deleteVariables(params: { names: string[]; repo: string }): Promise<void>;

  /**
   * The self-hosted runner whose name equals `params.name` exactly, across every page of the
   * repository's runners, or `undefined` when none matches.
   */
  findRunnerByName(params: {
    name: string;
    repo: string;
  }): Promise<CiCdRunner | undefined>;

  /**
   * Names of the repository secrets. Values are never readable, so a caller
   * can only learn whether a secret exists.
   *
   * @param params.repo - `owner/name` slug of the target repository.
   */
  listSecretNames(params: { repo: string }): Promise<string[]>;

  /**
   * Repository variables as a name → value map.
   *
   * @param params.repo - `owner/name` slug of the target repository.
   */
  listVariables(params: { repo: string }): Promise<Record<string, string>>;

  /**
   * Create or update encrypted repository secrets in bulk.
   *
   * @param params.repo - `owner/name` slug of the target repository.
   * @param params.secrets - Secret name → value map. Each entry is upserted.
   *   Adapters MUST deliver each value out of band (stdin), never in an argument list.
   */
  setSecrets(params: {
    repo: string;
    secrets: Record<string, string>;
  }): Promise<void>;

  /**
   * Create or update non-secret repository variables in bulk.
   * Variables are visible in workflow runs and safe for non-sensitive values.
   */
  setVariables(params: {
    repo: string;
    variables: Record<string, string>;
  }): Promise<void>;

  /**
   * Validate that the configured credentials can authenticate against the
   * provider. Throws with a descriptive error otherwise.
   */
  verifyAuth(): Promise<void>;
}
