/** What the server says about the signed-in account. */
export interface AccountSnapshot {
  permissions: readonly string[];
  /** Language code (`iso6392` of the catalog) of the account; null when it has none or it is unknown. */
  language: string | null;
}

/**
 * Where the data of the signed-in account comes from. It rejects when the permissions cannot be
 * read: the caller decides what that means. A language that cannot be resolved is not a failure,
 * it is `language: null`.
 */
export abstract class AccountSource {
  abstract load(): Promise<AccountSnapshot>;
}
