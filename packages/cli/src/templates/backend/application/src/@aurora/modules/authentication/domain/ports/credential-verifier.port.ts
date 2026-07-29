export interface ICredentialVerifier {
  verify(username: string, password: string): Promise<{ accountId: string } | null>;
}
