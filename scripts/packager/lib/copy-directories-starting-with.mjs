import fse from 'fs-extra';

/**
 * Copy the subdirectories of `from` whose name starts with `prefix` into `to`.
 *
 * The Postgres procedures a bounded context ships are one folder each, named with the bounded
 * context's prefix, so a publisher selects them by that prefix instead of listing them.
 */
export async function copyDirectoriesStartingWith(from, to, prefix) {
  const entries = await fse.readdir(from, { withFileTypes: true });
  await Promise.all(
    entries
      .filter((entry) => entry.isDirectory() && entry.name.startsWith(prefix))
      .map((entry) => fse.copy(`${from}/${entry.name}`, `${to}/${entry.name}`)),
  );
}
