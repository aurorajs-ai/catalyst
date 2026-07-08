/**
 * Pure parsers for the opaque `study.fullReport` GraphQL `JSON` scalar (codegen types it `any`).
 * These are the ONLY sanctioned way to read `.delta_vs_previous` / `.appendix` off that payload —
 * see report.types.ts (HR-ACL-001, no `as unknown as`).
 *
 * Defensive by design (design.md "honestidad de datos"): a missing or malformed slice NEVER throws
 * and NEVER gets coerced into a "close enough" shape — it returns `null` so the page can render its
 * `error`/`empty` state honestly instead of silently rendering garbage.
 */
import { GapFinderStudyVerdictEnum } from '@src/src/app/aurora.types';
import {
  STUDY_DELTA_ATTRIBUTION,
  type ReportSectionView,
  type StudyDeltaAttribution,
  type StudyDeltaVerdictTransition,
  type StudyDeltaView,
  type StudyReportAppendix,
} from './report.types';

/** Matches a markdown "## Title" header at the start of a line — the section boundary the 13-section
 * narrative template (`plantilla-informe-estudio.md`) uses for every `## N. …` heading. */
const SECTION_HEADER_PATTERN = /^##[ \t]+(.+)$/gm;

const VALID_VERDICTS: readonly string[] = Object.values(GapFinderStudyVerdictEnum);
const VALID_ATTRIBUTIONS: readonly string[] = Object.values(STUDY_DELTA_ATTRIBUTION);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isVerdict(value: unknown): value is GapFinderStudyVerdictEnum {
  return typeof value === 'string' && VALID_VERDICTS.includes(value);
}

function isNumberOrNull(value: unknown): value is number | null {
  return typeof value === 'number' || value === null || value === undefined;
}

function isAttributionOrNull(value: unknown): value is StudyDeltaAttribution | null {
  return value === null || value === undefined || VALID_ATTRIBUTIONS.includes(value as string);
}

/** `undefined` (field absent) parses to `null` — no transition recorded is not a malformed payload. */
function parseVerdictTransition(value: unknown): StudyDeltaVerdictTransition | null | 'invalid' {
  if (value === null || value === undefined) return null;
  if (!isRecord(value)) return 'invalid';
  if (!isVerdict(value['previous']) || !isVerdict(value['current'])) return 'invalid';
  return { previous: value['previous'], current: value['current'] };
}

/**
 * Parses `study.fullReport.delta_vs_previous` into a typed `StudyDeltaView`, or `null` when the
 * payload is absent or does not match the expected shape. Never throws.
 */
export function parseStudyDelta(fullReport: unknown): StudyDeltaView | null {
  if (!isRecord(fullReport)) return null;

  const delta = fullReport['delta_vs_previous'];
  if (!isRecord(delta)) return null;
  if (typeof delta['hasPrevious'] !== 'boolean') return null;
  if (typeof delta['comparable'] !== 'boolean') return null;
  if (!isNumberOrNull(delta['deltaScore'])) return null;
  if (!isNumberOrNull(delta['deltaUpsideBasePct'])) return null;
  if (!isAttributionOrNull(delta['attribution'])) return null;

  const deltaVerdict = parseVerdictTransition(delta['deltaVerdict']);
  if (deltaVerdict === 'invalid') return null;

  return {
    hasPrevious: delta['hasPrevious'],
    reason: typeof delta['reason'] === 'string' ? delta['reason'] : undefined,
    deltaScore: (delta['deltaScore'] as number | null | undefined) ?? null,
    deltaUpsideBasePct: (delta['deltaUpsideBasePct'] as number | null | undefined) ?? null,
    deltaVerdict,
    attribution: (delta['attribution'] as StudyDeltaAttribution | null | undefined) ?? null,
    comparable: delta['comparable'],
  };
}

/**
 * Parses `study.fullReport.appendix` into a typed `StudyReportAppendix`, or `null` when the
 * appendix itself is absent/malformed. Individual missing fields fall back to `null` (partial
 * appendix is honest, not an error) — never throws.
 */
export function parseReportAppendix(fullReport: unknown): StudyReportAppendix | null {
  if (!isRecord(fullReport)) return null;

  const appendix = fullReport['appendix'];
  if (!isRecord(appendix)) return null;

  return {
    engineVersion: typeof appendix['engine_version'] === 'string' ? appendix['engine_version'] : null,
    generatedAt: typeof appendix['generated_at'] === 'string' ? appendix['generated_at'] : null,
  };
}

/**
 * Parses `study.fullReport.narrative_md` into one `ReportSectionView` per `## ` markdown header, or
 * `[]` when the field is absent, `null`, not a string, empty, or has no header at all — the
 * narrative layer does not exist yet (no AI layer), so `ReportSections` renders its first-class
 * "sin dato" empty state on `[]` rather than a fake section list. Never throws.
 */
export function parseReportSections(fullReport: unknown): ReportSectionView[] {
  if (!isRecord(fullReport)) return [];

  const narrativeMd = fullReport['narrative_md'];
  if (typeof narrativeMd !== 'string' || narrativeMd.trim() === '') return [];

  const headers = [...narrativeMd.matchAll(SECTION_HEADER_PATTERN)];
  if (headers.length === 0) return [];

  return headers.map((header, index) => {
    const title = header[1].trim();
    const bodyStart = (header.index ?? 0) + header[0].length;
    const bodyEnd = headers[index + 1]?.index ?? narrativeMd.length;
    const body = narrativeMd.slice(bodyStart, bodyEnd).trim();
    const wordCount = body === '' ? 0 : body.split(/\s+/).filter(Boolean).length;

    return { title, wordCount, body };
  });
}
