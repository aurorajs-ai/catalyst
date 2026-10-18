import path from 'node:path';

/**
 * Dotfiles a scaffold ships that `npm pack` always drops from a tarball, whatever `files` says.
 * The mirror (`packages/cli/src/templates/**`) stores them under the undotted name and
 * `copyDirRecursive` (`packages/cli/src/generator/handlers/handler-utils.ts`) restores the dot on
 * copy; keep both tables equal.
 */
export const SCAFFOLD_DOTFILES = {
  '.gitignore': 'gitignore',
  '.npmrc': 'npmrc',
};

/** Path a packager must write for `file`: the undotted name for a declared dotfile, else `file`. */
export function mirrorPath(file) {
  const name = path.posix.basename(file);
  const undotted = Object.hasOwn(SCAFFOLD_DOTFILES, name) ? SCAFFOLD_DOTFILES[name] : undefined;
  return undotted ? path.posix.join(path.posix.dirname(file), undotted) : file;
}
