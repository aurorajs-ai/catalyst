export interface Environment {
  production: boolean;
  /** Absolute URLs: a native application has no origin of its own. */
  api: {
    graphql: string;
  };
  lang: {
    /** Language used when the device language is not served, and for missing keys. */
    fallback: string;
    langs: string[];
  };
}
