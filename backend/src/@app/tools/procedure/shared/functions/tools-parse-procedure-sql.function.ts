import { ToolsProcedureTypeEnum } from '@api/graphql.js';

export interface ToolsParsedProcedureSql {
  upScript: string;
  downScript: string;
  type: ToolsProcedureTypeEnum;
}

/** Regex that captures the object type from the first CREATE statement in the @up body. */
const CREATE_TYPE_REGEX =
  /CREATE\s+(?:OR\s+REPLACE\s+)?(?:TEMP\s+|TEMPORARY\s+)?(FUNCTION|PROCEDURE|TRIGGER)\b/i;

/**
 * Parses a procedure `.sql` file that contains both the up and down sections
 * separated by `-- @up` and `-- @down` delimiters.
 *
 * Also derives the `ToolsProcedureTypeEnum` value by scanning the @up body for
 * the first `CREATE [OR REPLACE] (FUNCTION|PROCEDURE|TRIGGER)` statement.
 *
 * Layout convention:
 *   -- @up
 *   CREATE OR REPLACE FUNCTION ...
 *
 *   -- @down
 *   DROP FUNCTION IF EXISTS ...
 *
 * @param content - Raw file content
 * @param filePath - Path used in error messages when the file is malformed
 * @throws Error naming `filePath` when a delimiter is missing, a section is empty,
 *   or no recognised CREATE keyword is found in the @up body.
 */
export function toolsParseProcedureSql(content: string, filePath: string): ToolsParsedProcedureSql {
  const UP_DELIMITER = '-- @up';
  const DOWN_DELIMITER = '-- @down';

  const upIndex = content.indexOf(UP_DELIMITER);
  const downIndex = content.indexOf(DOWN_DELIMITER);

  if (upIndex === -1) {
    throw new Error(`Malformed procedure SQL file "${filePath}": missing "-- @up" delimiter.`);
  }

  if (downIndex === -1) {
    throw new Error(`Malformed procedure SQL file "${filePath}": missing "-- @down" delimiter.`);
  }

  const upScript = content.slice(upIndex + UP_DELIMITER.length, downIndex).trim();
  const downScript = content.slice(downIndex + DOWN_DELIMITER.length).trim();

  if (!upScript) {
    throw new Error(`Malformed procedure SQL file "${filePath}": the "-- @up" section is empty.`);
  }

  if (!downScript) {
    throw new Error(`Malformed procedure SQL file "${filePath}": the "-- @down" section is empty.`);
  }

  const typeMatch = CREATE_TYPE_REGEX.exec(upScript);
  if (!typeMatch) {
    throw new Error(
      `Malformed procedure SQL file "${filePath}": cannot determine type — ` +
        `no CREATE FUNCTION / PROCEDURE / TRIGGER found in the @up section.`,
    );
  }

  const type = typeMatch[1].toUpperCase() as ToolsProcedureTypeEnum;

  return { upScript, downScript, type };
}
