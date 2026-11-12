import {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';
import type { BusinessPartnerPortalExtractionStepTwoDecisionField } from './business-partner-portal-extraction-step-two-decision.types.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_TEXT_CONSTRAINTS,
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_VALUE_TYPES,
  businessPartnerPortalConvertExtractionAnswer,
  businessPartnerPortalIsEmptyExtractionValue,
  businessPartnerPortalResolveOptionAnswer,
  businessPartnerPortalToComparableExtractionValue,
  businessPartnerPortalToComparableOptionValue,
} from './business-partner-portal-extraction-step-two-field-values.function.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_OUTCOME as OUTCOME,
  type BusinessPartnerPortalExtractionStepTwoDroppedLine,
  type BusinessPartnerPortalExtractionStepTwoDroppedTaxBreakdown,
  type BusinessPartnerPortalExtractionStepTwoFieldRead,
  type BusinessPartnerPortalExtractionStepTwoOutcome,
  type BusinessPartnerPortalExtractionStepTwoPositionWrites,
  type BusinessPartnerPortalExtractionStepTwoReconciliation,
  type BusinessPartnerPortalExtractionStepTwoTaxBreakdownRead,
  type BusinessPartnerPortalExtractionStepTwoTaxBreakdownWrites,
} from './business-partner-portal-extraction-step-two-reconciliation.types.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_VALUE_TYPE as VALUE_TYPE,
  type BusinessPartnerPortalExtractionStepTwoCurrentValues,
  type BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition,
  type BusinessPartnerPortalExtractionStepTwoSnapshot,
  type BusinessPartnerPortalExtractionStepTwoValues,
} from './business-partner-portal-extraction-step-two-values.types.js';
import type {
  BusinessPartnerPortalExtractionStepTwoAnswer,
  BusinessPartnerPortalExtractionStepTwoAnswerField,
  BusinessPartnerPortalExtractionStepTwoReviewFields,
} from './business-partner-portal-extraction-step-two.types.js';

const { HEADER, LINE } = BusinessPartnerPortalExtractionFieldScopeEnum;
const { FIXED, CUSTOM } = BusinessPartnerPortalExtractionFieldOriginEnum;

type TypedValue = string | number | boolean | null;
type WrittenValue = TypedValue | string[];
type RawAnswer = string | string[] | null;

interface StepOneValue {
  value: unknown;
}

const NOTHING_EXTRACTED: StepOneValue = { value: null };

const UNSUPPORTED_DEFINITION: BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition = {
  type: VALUE_TYPE.UNSUPPORTED,
  options: [],
};

/**
 * Reconciles the step 2 answer with step 1 and with what the invoice holds now. For every
 * requested field (a line field on every stored position) it compares three values: the CURRENT
 * one, the one the pipeline EXTRACTED (the snapshot, or its `extraFields` for a header custom
 * field; extracted empty when there is none, and always for a line custom field) and the ANSWER.
 *
 * - The answer equals the current value: `EQUAL`, nothing to write.
 * - No answer, or one that cannot be read as the field type: `NOT_FOUND`, the value stays (nothing is
 *   ever written) and the raw answer is kept in the trace.
 * - The current value still equals the extracted one: `REPLACED`. Otherwise a person changed it
 *   after step 1 and it stays (`KEPT_HUMAN_CORRECTION`).
 * - A field is discrepant when the extracted and the step 2 values both exist and differ, so a gap
 *   step 2 filled is not a discrepancy.
 *
 * A SELECT or MULTISELECT custom field is read in code space: an answer is written as the id of the
 * active option whose code it equals (a MULTISELECT keeps the valid codes, discards the rest and
 * records them; none valid is `NOT_FOUND`), and the values are compared by code, as a set for a
 * MULTISELECT. An unknown type is `UNSUPPORTED` (raw answer traced). An ENCRYPTED one is never
 * written and its trace entry carries no value at all, neither the step 1 nor the step 2 text.
 *
 * It returns the typed writes, a copy of the snapshot with each replaced value, the trace
 * entries and the answers for positions the invoice does not have. It never creates a position and mutates nothing it receives.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-017
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-046
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-068
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-070
 */
export function businessPartnerPortalReconcileExtractionStepTwo(input: {
  requestedFields: readonly BusinessPartnerPortalExtractionStepTwoDecisionField[];
  current: BusinessPartnerPortalExtractionStepTwoCurrentValues;
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null;
  answer: BusinessPartnerPortalExtractionStepTwoAnswer;
  /**
   * The values of the doubt review that passed the operation check (header and stored lines). They
   * are read as fixed fields through the same rules as the profile ones, so a human correction is
   * kept and a value is replaced only when it still equals what step 1 extracted. A profile
   * answer for the same field wins. Null or absent when no review was asked.
   */
  review?: BusinessPartnerPortalExtractionStepTwoReviewFields | null;
  /** The definition of each custom field, keyed `SCOPE:code`; one not listed is `UNSUPPORTED`; an ENCRYPTED one is `ENCRYPTED`. */
  customFields: Readonly<
    Record<string, BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition>
  >;
}): BusinessPartnerPortalExtractionStepTwoReconciliation {
  const { current } = input;
  const { requestedFields, answer } = withReview(input);
  const breakdowns = reconcileTaxBreakdowns(input.review ?? null, current, input.snapshot);
  const snapshot = input.snapshot ? structuredClone(input.snapshot) : null;
  const entries: BusinessPartnerPortalExtractionStepTwoFieldRead[] = [];
  const headerWrites: BusinessPartnerPortalExtractionStepTwoValues = { fixed: {}, custom: {} };
  const positionWrites = new Map<string, BusinessPartnerPortalExtractionStepTwoPositionWrites>();

  const readOne = (
    field: BusinessPartnerPortalExtractionStepTwoDecisionField,
    target: { positionId: string | null; positionNumber: number | null },
    currentValue: unknown,
    stepOne: StepOneValue,
    rawAnswer: RawAnswer,
  ): FieldDecision => {
    const definition = definitionOf(field, input.customFields);
    // An ENCRYPTED value is never stored in the clear: not written, and not traced either.
    const isEncrypted = definition.type === VALUE_TYPE.ENCRYPTED;
    const decision = isEncrypted
      ? notFound(null)
      : decide(definition, currentValue, stepOne.value, rawAnswer);

    entries.push({
      scope: field.scope,
      origin: field.origin,
      code: field.code,
      positionId: target.positionId,
      positionNumber: target.positionNumber,
      stepOneValue: isEncrypted ? null : (stepOne.value ?? null),
      stepTwoValue: decision.stepTwoValue,
      discardedValues: decision.discardedValues,
      outcome: decision.outcome,
      isDiscrepant: decision.isDiscrepant,
    });

    return decision;
  };

  for (const field of requestedFields) {
    if (field.scope === HEADER) {
      const currentValues = field.origin === FIXED ? current.header.fixed : current.header.custom;
      const decision = readOne(
        field,
        { positionId: null, positionNumber: null },
        currentValues[field.code],
        headerStepOne(field, snapshot),
        rawAnswerOf(answer.header, field.code),
      );

      if (decision.outcome === OUTCOME.REPLACED) {
        (field.origin === FIXED ? headerWrites.fixed : headerWrites.custom)[field.code] =
          decision.newValue;
        applyToSnapshot(snapshot, field, null, decision.snapshotValue);
      }
      continue;
    }

    for (const position of current.positions) {
      const currentValues = field.origin === FIXED ? position.fixed : position.custom;
      const answerLine = answer.lines.find(
        (line) => line.positionNumber === position.positionNumber,
      );
      const decision = readOne(
        field,
        { positionId: position.id, positionNumber: position.positionNumber },
        currentValues[field.code],
        lineStepOne(field, position.positionNumber, snapshot),
        rawAnswerOf(answerLine?.fields ?? [], field.code),
      );

      if (decision.outcome === OUTCOME.REPLACED) {
        const writes = positionWritesOf(positionWrites, position.id, position.positionNumber);
        (field.origin === FIXED ? writes.fixed : writes.custom)[field.code] = decision.newValue;
        applyToSnapshot(snapshot, field, position.positionNumber, decision.snapshotValue);
      }
    }
  }

  if (snapshot?.taxBreakdowns) {
    for (const { breakdownNumber, code, snapshotValue } of breakdowns.replaced) {
      const row = snapshot.taxBreakdowns[breakdownNumber - 1];
      if (row) {
        row[code] = snapshotValue;
      }
    }
  }

  return {
    writes: {
      header: headerWrites,
      positions: [...positionWrites.values()],
      taxBreakdowns: breakdowns.writes,
    },
    snapshot,
    entries,
    droppedLines: droppedLinesOf(requestedFields, current, answer, input.customFields),
    breakdownEntries: breakdowns.entries,
    droppedTaxBreakdowns: breakdowns.dropped,
  };
}

/**
 * Adds the fields of the review to the requested ones and its values to the answer, only for fixed
 * fields the invoice has and the profile did not answer with a value: the review sets values, it never adds a
 * field. Returns the same inputs when there is no review.
 */
function withReview(input: {
  requestedFields: readonly BusinessPartnerPortalExtractionStepTwoDecisionField[];
  answer: BusinessPartnerPortalExtractionStepTwoAnswer;
  review?: BusinessPartnerPortalExtractionStepTwoReviewFields | null;
}): {
  requestedFields: readonly BusinessPartnerPortalExtractionStepTwoDecisionField[];
  answer: BusinessPartnerPortalExtractionStepTwoAnswer;
} {
  const { review } = input;

  if (!review) {
    return input;
  }

  const requestedFields = [...input.requestedFields];
  const isRequested = (scope: BusinessPartnerPortalExtractionFieldScopeEnum, code: string) =>
    requestedFields.some(
      (candidate) =>
        candidate.scope === scope && candidate.origin === FIXED && candidate.code === code,
    );
  const reviewField = (
    scope: BusinessPartnerPortalExtractionFieldScopeEnum,
    code: string,
  ): BusinessPartnerPortalExtractionStepTwoDecisionField => ({
    scope,
    origin: FIXED,
    code,
    dictionaryContext: null,
    profileContext: null,
    admittedValues: [],
    choices: null,
    isRequired: false,
  });
  // The profile answer wins only when it carries a value: a null one gives way to the review.
  const hasValue = (
    fields: readonly BusinessPartnerPortalExtractionStepTwoAnswerField[],
    code: string,
  ) =>
    fields.some(
      (field) => field.code === code && !businessPartnerPortalIsEmptyExtractionValue(field.value),
    );
  let header = [...input.answer.header];
  const lines = input.answer.lines.map((line) => ({ ...line, fields: [...line.fields] }));

  for (const entry of review.header) {
    if (
      !BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_VALUE_TYPES.HEADER[entry.code] ||
      hasValue(header, entry.code)
    ) {
      continue;
    }

    if (!isRequested(HEADER, entry.code)) {
      requestedFields.push(reviewField(HEADER, entry.code));
    }
    header = [...header.filter((candidate) => candidate.code !== entry.code), entry];
  }

  for (const line of review.lines) {
    for (const entry of line.fields) {
      if (!BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_VALUE_TYPES.LINE[entry.code]) {
        continue;
      }

      // A line field the profile answered with a value keeps its own answer for that position.
      const profileLine = lines.find(
        (candidate) => candidate.positionNumber === line.positionNumber,
      );
      if (profileLine && hasValue(profileLine.fields, entry.code)) {
        continue;
      }
      if (profileLine) {
        profileLine.fields = profileLine.fields.filter(
          (candidate) => candidate.code !== entry.code,
        );
      }

      if (!isRequested(LINE, entry.code)) {
        requestedFields.push(reviewField(LINE, entry.code));
      }

      if (profileLine) {
        profileLine.fields.push(entry);
      } else {
        lines.push({ positionNumber: line.positionNumber, fields: [entry] });
      }
    }
  }

  return { requestedFields, answer: { ...input.answer, header, lines } };
}

const BREAKDOWN_NUMBER_CODES = ['percentage', 'base', 'amount'];

const BREAKDOWN_DEFINITION: BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition = {
  type: VALUE_TYPE.NUMBER,
  options: [],
};

/**
 * Reads the tax breakdown values of the doubt review with the same rules as any other field: a
 * value replaces the stored one only while that still equals what step 1 extracted (the snapshot
 * row of the same number), a human correction is kept, an unreadable answer is `NOT_FOUND`. Only
 * rows that exist receive a value; an answer for another one is listed, never applied.
 */
function reconcileTaxBreakdowns(
  review: BusinessPartnerPortalExtractionStepTwoReviewFields | null,
  current: BusinessPartnerPortalExtractionStepTwoCurrentValues,
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null,
): {
  writes: BusinessPartnerPortalExtractionStepTwoTaxBreakdownWrites[];
  entries: BusinessPartnerPortalExtractionStepTwoTaxBreakdownRead[];
  dropped: BusinessPartnerPortalExtractionStepTwoDroppedTaxBreakdown[];
  replaced: { breakdownNumber: number; code: string; snapshotValue: TypedValue }[];
} {
  const writes = new Map<string, BusinessPartnerPortalExtractionStepTwoTaxBreakdownWrites>();
  const entries: BusinessPartnerPortalExtractionStepTwoTaxBreakdownRead[] = [];
  const dropped: BusinessPartnerPortalExtractionStepTwoDroppedTaxBreakdown[] = [];
  const replaced: { breakdownNumber: number; code: string; snapshotValue: TypedValue }[] = [];

  for (const { breakdownNumber, fields } of review?.taxBreakdowns ?? []) {
    const row = current.taxBreakdowns.find(
      (candidate) => candidate.breakdownNumber === breakdownNumber,
    );

    for (const { code, value } of fields) {
      if (!BREAKDOWN_NUMBER_CODES.includes(code)) {
        continue;
      }

      if (!row) {
        dropped.push({ breakdownNumber, code, value });
        continue;
      }

      const rawAnswer = businessPartnerPortalIsEmptyExtractionValue(value) ? null : value;
      const extracted = snapshot?.taxBreakdowns?.[breakdownNumber - 1]?.[code];
      const decision = decide(BREAKDOWN_DEFINITION, row.fixed[code], extracted, rawAnswer);

      entries.push({
        breakdownId: row.id,
        breakdownNumber,
        code,
        stepOneValue: extracted ?? null,
        stepTwoValue: typeof decision.stepTwoValue === 'number' ? decision.stepTwoValue : null,
        outcome: decision.outcome,
        isDiscrepant: decision.isDiscrepant,
      });

      if (decision.outcome === OUTCOME.REPLACED && typeof decision.newValue === 'number') {
        const rowWrites = writes.get(row.id) ?? {
          breakdownId: row.id,
          breakdownNumber,
          fixed: {},
        };
        rowWrites.fixed[code] = decision.newValue;
        writes.set(row.id, rowWrites);
        replaced.push({ breakdownNumber, code, snapshotValue: decision.snapshotValue });
      }
    }
  }

  return { writes: [...writes.values()], entries, dropped, replaced };
}

interface FieldDecision {
  outcome: BusinessPartnerPortalExtractionStepTwoOutcome;
  stepTwoValue: WrittenValue;
  discardedValues: string[];
  isDiscrepant: boolean;
  /** What the invoice or the value store receives: an option id (or ids) for a choice field. */
  newValue: WrittenValue;
  /** What the snapshot keeps: the code of a choice field, never its id. */
  snapshotValue: TypedValue;
}

function notFound(stepTwoValue: WrittenValue, discardedValues: string[] = []): FieldDecision {
  return {
    outcome: OUTCOME.NOT_FOUND,
    stepTwoValue,
    discardedValues,
    isDiscrepant: false,
    newValue: null,
    snapshotValue: null,
  };
}

function decide(
  definition: BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition,
  currentValue: unknown,
  extractedValue: unknown,
  rawAnswer: RawAnswer,
): FieldDecision {
  if (rawAnswer === null) {
    return notFound(null);
  }

  const { type, options } = definition;
  const isChoice = type === VALUE_TYPE.SELECT || type === VALUE_TYPE.MULTISELECT;

  if (isChoice) {
    const resolved = businessPartnerPortalResolveOptionAnswer(rawAnswer, type, options);
    if (!resolved.isResolved) {
      return notFound(rawAnswer, resolved.discarded);
    }

    const codes = resolved.options.map((option) => option.code);
    const ids = resolved.options.map((option) => option.id);
    const isMultiple = type === VALUE_TYPE.MULTISELECT;
    const comparable = (value: unknown) =>
      businessPartnerPortalToComparableOptionValue(value, type, options);

    return classify({
      stepTwo: comparable(codes),
      extracted: comparable(extractedValue),
      current: comparable(currentValue),
      stepTwoValue: isMultiple ? codes : (codes[0] ?? null),
      newValue: isMultiple ? ids : (ids[0] ?? null),
      snapshotValue: codes.join(','),
      discardedValues: resolved.discarded,
    });
  }

  // A list only makes sense for a MULTISELECT: any other type cannot read it.
  if (typeof rawAnswer !== 'string') {
    return notFound(rawAnswer);
  }

  const conversion = businessPartnerPortalConvertExtractionAnswer(
    rawAnswer,
    type,
    definition.textConstraint,
  );
  if (!conversion.isConverted) {
    return notFound(rawAnswer);
  }

  const comparable = (value: unknown) =>
    businessPartnerPortalToComparableExtractionValue(value, type);

  return classify({
    stepTwo: comparable(conversion.value),
    extracted: comparable(extractedValue),
    current: comparable(currentValue),
    stepTwoValue: conversion.value,
    newValue: conversion.value,
    snapshotValue: conversion.value,
    discardedValues: [],
  });
}

function classify(input: {
  stepTwo: TypedValue;
  extracted: TypedValue;
  current: TypedValue;
  stepTwoValue: WrittenValue;
  newValue: WrittenValue;
  snapshotValue: TypedValue;
  discardedValues: string[];
}): FieldDecision {
  const { stepTwo, extracted, current, ...carried } = input;
  const base = {
    ...carried,
    isDiscrepant: extracted !== null && stepTwo !== null && extracted !== stepTwo,
  };

  if (current === stepTwo) {
    return { ...base, outcome: OUTCOME.EQUAL };
  }

  return {
    ...base,
    outcome: current === extracted ? OUTCOME.REPLACED : OUTCOME.KEPT_HUMAN_CORRECTION,
  };
}

function definitionOf(
  field: BusinessPartnerPortalExtractionStepTwoDecisionField,
  customFields: Readonly<
    Record<string, BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition>
  >,
): BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition {
  if (field.origin === CUSTOM) {
    return customFields[`${field.scope}:${field.code}`] ?? UNSUPPORTED_DEFINITION;
  }

  const scopeKey = field.scope === HEADER ? 'HEADER' : 'LINE';

  return {
    type:
      BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_VALUE_TYPES[scopeKey][field.code] ??
      VALUE_TYPE.UNSUPPORTED,
    options: [],
    textConstraint:
      BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_TEXT_CONSTRAINTS[scopeKey][field.code],
  };
}

// An answer that carries no text is the model not finding the field.
function rawAnswerOf(
  fields: readonly BusinessPartnerPortalExtractionStepTwoAnswerField[],
  code: string,
): RawAnswer {
  const value = fields.find((field) => field.code === code)?.value;

  return businessPartnerPortalIsEmptyExtractionValue(value) ? null : (value ?? null);
}

function headerStepOne(
  field: BusinessPartnerPortalExtractionStepTwoDecisionField,
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null,
): StepOneValue {
  if (!snapshot) {
    return NOTHING_EXTRACTED;
  }

  if (field.origin === CUSTOM) {
    const extraField = snapshot.extraFields?.find((candidate) => candidate.name === field.code);
    return extraField ? { value: extraField.value } : NOTHING_EXTRACTED;
  }

  return { value: snapshot.header[field.code] };
}

function lineStepOne(
  field: BusinessPartnerPortalExtractionStepTwoDecisionField,
  positionNumber: number,
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null,
): StepOneValue {
  // Step 1 never read a line custom field, so it counts as extracted empty.
  if (!snapshot || field.origin === CUSTOM) {
    return NOTHING_EXTRACTED;
  }

  const snapshotPosition = snapshot.positions.find(
    (candidate) => candidate.position.positionNumber === positionNumber,
  );

  return snapshotPosition ? { value: snapshotPosition.position[field.code] } : NOTHING_EXTRACTED;
}

// The snapshot is the copy this function owns: a replaced value goes in.
function applyToSnapshot(
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null,
  field: BusinessPartnerPortalExtractionStepTwoDecisionField,
  positionNumber: number | null,
  value: TypedValue,
): void {
  if (!snapshot) {
    return;
  }

  if (field.scope === HEADER && field.origin === FIXED) {
    snapshot.header[field.code] = value;
    return;
  }

  if (field.scope === HEADER) {
    const text = String(value);
    const entry = snapshot.extraFields?.find((candidate) => candidate.name === field.code);

    if (entry) {
      entry.value = text;
    } else {
      snapshot.extraFields = [...(snapshot.extraFields ?? []), { name: field.code, value: text }];
    }
    return;
  }

  // A line custom value never lived in the snapshot, so only a fixed line value is updated.
  if (field.scope === LINE && field.origin === FIXED) {
    const snapshotPosition = snapshot.positions.find(
      (candidate) => candidate.position.positionNumber === positionNumber,
    );

    if (snapshotPosition) {
      snapshotPosition.position[field.code] = value;
    }
  }
}

function positionWritesOf(
  writes: Map<string, BusinessPartnerPortalExtractionStepTwoPositionWrites>,
  positionId: string,
  positionNumber: number,
): BusinessPartnerPortalExtractionStepTwoPositionWrites {
  const known = writes.get(positionId);
  if (known) {
    return known;
  }

  const created: BusinessPartnerPortalExtractionStepTwoPositionWrites = {
    positionId,
    positionNumber,
    fixed: {},
    custom: {},
  };
  writes.set(positionId, created);

  return created;
}

function droppedLinesOf(
  requestedFields: readonly BusinessPartnerPortalExtractionStepTwoDecisionField[],
  current: BusinessPartnerPortalExtractionStepTwoCurrentValues,
  answer: BusinessPartnerPortalExtractionStepTwoAnswer,
  customFields: Readonly<
    Record<string, BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition>
  >,
): BusinessPartnerPortalExtractionStepTwoDroppedLine[] {
  const storedNumbers = new Set(current.positions.map((position) => position.positionNumber));
  const requestedLineFields = new Map(
    requestedFields.filter((field) => field.scope === LINE).map((field) => [field.code, field]),
  );
  const dropped: BusinessPartnerPortalExtractionStepTwoDroppedLine[] = [];

  for (const line of answer.lines) {
    if (storedNumbers.has(line.positionNumber)) {
      continue;
    }

    for (const field of line.fields) {
      const requested = requestedLineFields.get(field.code);
      if (requested) {
        // An ENCRYPTED answer never reaches the trace in the clear.
        const isEncrypted = definitionOf(requested, customFields).type === VALUE_TYPE.ENCRYPTED;
        dropped.push({
          positionNumber: line.positionNumber,
          code: field.code,
          value: isEncrypted ? null : field.value,
        });
      }
    }
  }

  return dropped;
}
