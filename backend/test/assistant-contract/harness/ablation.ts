export interface AblationVariant {
  label: string;
  system: string;
}

export interface AblationRun {
  passedIds: string[];
  failedIds: string[];
}

export type AblationVerdict = 'surplus' | 'needed' | 'harmful' | 'changed';

const LABEL_LENGTH = 60;

/** The full prompt, then one variant per instruction line (a line is one instruction). */
export function ablationVariants(system: string): AblationVariant[] {
  const lines = system.split('\n');

  return [
    { label: 'full', system },
    ...lines.map((line, index) => ({
      label: `without: ${line.slice(0, LABEL_LENGTH)}`,
      system: lines.filter((_, other) => other !== index).join('\n'),
    })),
  ];
}

/** An instruction whose removal changes nothing is surplus: it costs tokens for nothing. */
export function ablationVerdict(full: AblationRun, variant: AblationRun): AblationVerdict {
  if (sameIds(full.passedIds, variant.passedIds)) return 'surplus';
  if (variant.passedIds.length < full.passedIds.length) return 'needed';
  if (variant.passedIds.length > full.passedIds.length) return 'harmful';
  return 'changed';
}

const sameIds = (a: string[], b: string[]): boolean =>
  a.length === b.length && a.every((id) => b.includes(id));
