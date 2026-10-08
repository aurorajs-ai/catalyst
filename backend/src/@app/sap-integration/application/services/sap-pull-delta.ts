import {
  SapIntegrationSapSyncErrorStageEnum,
  type SapIntegrationSapPullSource,
} from '@api/graphql.js';

/** Source-row columns that name the properties the delta reads. */
export type SapPullFields = Pick<
  SapIntegrationSapPullSource,
  'keyField' | 'creationDateField' | 'creationTimeField' | 'changeDateField' | 'changeTimeField'
>;

/** Pass A reads changed records, pass B never-modified ones. */
export type SapPullPass = 'A' | 'B';

/** SAP-side wall-clock pair, no time zone. */
export interface SapPullTimestamp {
  /** `YYYY-MM-DD` */
  date: string;
  /** `HH:MM:SS` */
  time: string;
}

export interface SapPullPosition extends SapPullTimestamp {
  key: string;
}

/**
 * Carries the failure stage across the BullMQ `failed` event, which runs in-process
 * and so receives the instance intact.
 */
export class SapPullStageError extends Error {
  constructor(
    public readonly stage: SapIntegrationSapSyncErrorStageEnum,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'SapPullStageError';
  }
}

const pad = (n: number, width = 2): string => String(n).padStart(width, '0');

const formatDate = (d: Date): string =>
  `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

const formatTime = (d: Date): string =>
  `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;

/** `/Date(<ms>)/` to `YYYY-MM-DD`; SAP sends day-only dates as UTC midnight. */
export function parseSapDate(value: unknown): string | null {
  if (value === null || value === undefined) return null;

  const match = typeof value === 'string' ? /^\/Date\((-?\d+)(?:[+-]\d+)?\)\/$/.exec(value) : null;
  if (match === null) {
    throw new SapPullStageError(
      SapIntegrationSapSyncErrorStageEnum.PROJECT,
      `Unparseable SAP date ${JSON.stringify(value)}`,
    );
  }

  return formatDate(new Date(Number(match[1])));
}

/** `PTxxHxxMxxS` to `HH:MM:SS`. */
export function parseSapTime(value: unknown): string | null {
  if (value === null || value === undefined) return null;

  const match =
    typeof value === 'string' ? /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(value) : null;
  if (match === null) {
    throw new SapPullStageError(
      SapIntegrationSapSyncErrorStageEnum.PROJECT,
      `Unparseable SAP time ${JSON.stringify(value)}`,
    );
  }

  return `${pad(Number(match[1] ?? 0))}:${pad(Number(match[2] ?? 0))}:${pad(Number(match[3] ?? 0))}`;
}

const passFields = (fields: SapPullFields, pass: SapPullPass) =>
  pass === 'A'
    ? { date: fields.changeDateField, time: fields.changeTimeField }
    : { date: fields.creationDateField, time: fields.creationTimeField };

/**
 * Reads the keyset position of a record in a pass. A set date with a null time breaks the
 * keyset (`gt` on null is never true), so it fails instead of guessing a time.
 */
export function readPassPosition(
  record: Record<string, unknown>,
  fields: SapPullFields,
  pass: SapPullPass,
): SapPullPosition {
  const names = passFields(fields, pass);
  const rawKey = record[fields.keyField];

  // buildDeltaFilter quotes the key, which is only valid for an Edm.String key.
  if (typeof rawKey !== 'string' || rawKey === '') {
    throw new SapPullStageError(
      SapIntegrationSapSyncErrorStageEnum.PROJECT,
      `Key field "${fields.keyField}" is missing or not a non-empty string: the keyset filter ` +
        'supports only Edm.String keys',
    );
  }
  const key = rawKey;

  const date = parseSapDate(record[names.date]);
  if (date === null) {
    throw new SapPullStageError(
      SapIntegrationSapSyncErrorStageEnum.PROJECT,
      `Record "${key}" has a null "${names.date}" in pass ${pass}`,
    );
  }

  const time = parseSapTime(record[names.time]);
  if (time === null) {
    throw new SapPullStageError(
      SapIntegrationSapSyncErrorStageEnum.PROJECT,
      `Record "${key}" has "${names.date}" set but "${names.time}" null`,
    );
  }

  return { date, time, key };
}

/** Subtracts `seconds` from the pair in UTC arithmetic, so no local zone or DST applies. */
export function subtractOverlap(date: string, time: string, seconds: number): SapPullTimestamp {
  const shifted = new Date(Date.parse(`${date}T${time}Z`) - seconds * 1000);
  return { date: formatDate(shifted), time: formatTime(shifted) };
}

const dateLiteral = (date: string): string => `datetime'${date}T00:00:00'`;

const timeLiteral = (time: string): string => {
  const [h, m, s] = time.split(':');
  return `time'PT${h}H${m}M${s}S'`;
};

const stringLiteral = (value: string): string => `'${value.replace(/'/g, "''")}'`;

/**
 * `$filter` of one page of a pass. With `after` it continues strictly after the last record
 * read (`cutoff` is ignored: the overlap applies to the first page only); otherwise it starts
 * at `cutoff`, or at the whole pass when there is none.
 */
export function buildDeltaFilter(
  fields: SapPullFields,
  pass: SapPullPass,
  cutoff: SapPullTimestamp | null,
  after: SapPullPosition | null,
): string {
  const { date, time } = passFields(fields, pass);
  const base = `${fields.changeDateField} ${pass === 'A' ? 'ne' : 'eq'} null`;

  if (after !== null) {
    const d = dateLiteral(after.date);
    const t = timeLiteral(after.time);
    return (
      `${base} and (${date} gt ${d} or (${date} eq ${d} and ` +
      `(${time} gt ${t} or (${time} eq ${t} and ${fields.keyField} gt ${stringLiteral(after.key)}))))`
    );
  }

  if (cutoff !== null) {
    const d = dateLiteral(cutoff.date);
    const t = timeLiteral(cutoff.time);
    return `${base} and (${date} gt ${d} or (${date} eq ${d} and ${time} gt ${t}))`;
  }

  return base;
}

export function deltaOrderBy(fields: SapPullFields, pass: SapPullPass): string[] {
  const { date, time } = passFields(fields, pass);
  return [date, time, fields.keyField];
}

/** In-process doorbell: rows are pending for this business object; it carries no data. */
export function sapPullPendingEvent(businessObjectCode: string): string {
  return `sapIntegration.sapPullRecord.pending.${businessObjectCode}`;
}
