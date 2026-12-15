/**
 * Where the permissions of the signed-in account come from. It rejects when the server cannot be
 * reached or does not answer: the caller decides what that means.
 */
export abstract class PermissionSource {
  abstract load(): Promise<readonly string[]>;
}
