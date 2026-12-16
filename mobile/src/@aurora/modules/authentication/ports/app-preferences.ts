/**
 * Non-secret application preferences. They are removed together with the application, which is
 * what makes them a reliable "has this installation run before" mark: the iOS Keychain is not.
 */
export abstract class AppPreferences {
  abstract get(key: string): Promise<string | null>;
  abstract set(key: string, value: string): Promise<void>;
}
