export interface ManualSearchDocument {
  id: string;
  title: string;
  text: string;
}

export interface ManualSearchHit {
  id: string;
  /** Short passage of the section around the matched words. */
  excerpt: string;
}

/**
 * Lexical search over the manual sections. Owned by the manual module; the adapter is bound in
 * `@config/manual` so no engine type reaches the handlers (HR-PORTS-001, HR-ACL-002).
 */
export abstract class ManualSearchEngine {
  /** Replaces what was indexed for `lang`. Throws when the engine cannot handle that language. */
  abstract index(lang: string, documents: ManualSearchDocument[]): Promise<void>;

  /** Every matching section of `lang`, most relevant first; empty for an unindexed language. */
  abstract search(lang: string, query: string): Promise<ManualSearchHit[]>;
}
