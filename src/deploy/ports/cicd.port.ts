export interface CiCdPort {
  setSecrets(params: {
    repo: string;
    secrets: Record<string, string>;
  }): Promise<void>;

  setVariables(params: {
    repo: string;
    variables: Record<string, string>;
  }): Promise<void>;

  verifyAuth(): Promise<void>;
}
