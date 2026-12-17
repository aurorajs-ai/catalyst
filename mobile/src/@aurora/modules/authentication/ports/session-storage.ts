/**
 * Where the session of the user lives between launches. Asynchronous because the device adapters
 * talk to native code; the session service hydrates it before the first navigation.
 */
export abstract class SessionStorage {
  abstract get(key: string): Promise<string | null>;
  abstract set(key: string, value: string): Promise<void>;
  abstract remove(key: string): Promise<void>;
  /** Removes every entry of this application. */
  abstract clear(): Promise<void>;
}
