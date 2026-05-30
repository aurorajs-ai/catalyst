export interface SignedToken {
  token: string;
  expiresAt: Date;
}

export interface IJwtSigner {
  signAccess(payload: { aci: string }): Promise<SignedToken>;
  signRefresh(): Promise<SignedToken>;
}
