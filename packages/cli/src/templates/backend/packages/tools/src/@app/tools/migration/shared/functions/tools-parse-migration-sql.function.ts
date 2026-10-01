export interface ToolsParsedMigrationSql {
  upScript: string;
  downScript: string;
}

/**
 * Parses a migration `.sql` file that contains both the up and down sections
 * separated by `-- @up` and `-- @down` delimiters.
 *
 * Unlike the procedure parser, this function does NOT derive a `type` field —
 * migrations are one-shot imperative scripts, not live catalog objects. The
 * returned object has exactly two fields: `upScript` and `downScript`.
 *
 * Layout convention:
 *   -- @up
 *   ALTER TABLE "User" ADD COLUMN "phone" varchar(32);
 *
 *   -- @down
 *   ALTER TABLE "User" DROP COLUMN "phone";
 *
 * @param content - Raw file content
 * @param filePath - Path used in error messages when the file is malformed
 * @throws Error naming `filePath` when a delimiter is missing or a section is empty.
 */
export function toolsParseMigrationSql(content: string, filePath: string): ToolsParsedMigrationSql {
  const UP_DELIMITER = '-- @up';
  const DOWN_DELIMITER = '-- @down';

  const upIndex = content.indexOf(UP_DELIMITER);
  const downIndex = content.indexOf(DOWN_DELIMITER);

  if (upIndex === -1) {
    throw new Error(`Malformed migration SQL file "${filePath}": missing "-- @up" delimiter.`);
  }

  if (downIndex === -1) {
    throw new Error(`Malformed migration SQL file "${filePath}": missing "-- @down" delimiter.`);
  }

  const upScript = content.slice(upIndex + UP_DELIMITER.length, downIndex).trim();
  const downScript = content.slice(downIndex + DOWN_DELIMITER.length).trim();

  if (!upScript) {
    throw new Error(`Malformed migration SQL file "${filePath}": the "-- @up" section is empty.`);
  }

  if (!downScript) {
    throw new Error(`Malformed migration SQL file "${filePath}": the "-- @down" section is empty.`);
  }

  return { upScript, downScript };
}
