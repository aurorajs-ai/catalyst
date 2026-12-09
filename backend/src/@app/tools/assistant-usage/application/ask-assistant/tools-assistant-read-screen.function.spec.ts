import { BadRequestException } from '@nestjs/common';
import {
  TOOLS_ASSISTANT_SCREEN_LIMITS as LIMITS,
  toolsAssistantReadScreen,
} from './tools-assistant-read-screen.function.js';

const SCREEN_ID = 'business-partner-portal.purchase-invoice-header';

const fullScreen = () => ({
  screenId: SCREEN_ID,
  status: { label: 'In review' },
  issues: ['Doubtful document'],
  actions: [
    { label: 'Accept review', available: false, missingConditions: ['Supplier assigned'] },
    { label: 'Reprocess', available: true, missingConditions: [] },
  ],
  facts: [{ label: 'Total amount', value: '1.210,00' }],
  rows: [
    {
      label: 'Lines',
      count: 8,
      rows: [{ label: '3. Bolts M6', warnings: ['The tax is not in the catalog.'] }],
    },
  ],
});

const text = (length: number) => 'x'.repeat(length);

/** The section the invalid-screen error names. */
const rejectedSection = (value: unknown): string => {
  try {
    toolsAssistantReadScreen(value);
  } catch (error) {
    expect(error).toBeInstanceOf(BadRequestException);
    const body = (error as BadRequestException).getResponse() as {
      translation: string;
      placeholders: { section: string };
    };
    expect(body.translation).toBe('tools.error.assistantInvalidScreen');
    return body.placeholders.section;
  }
  throw new Error('expected the screen to be rejected');
};

describe('toolsAssistantReadScreen', () => {
  it.each([[null], [undefined]])('returns null for %s', (value) => {
    expect(toolsAssistantReadScreen(value)).toBeNull();
  });

  it('passes a screen with the five sections through unchanged', () => {
    const screen = fullScreen();

    expect(toolsAssistantReadScreen(screen)).toEqual(screen);
  });

  it('accepts a screen that carries only its id', () => {
    expect(toolsAssistantReadScreen({ screenId: SCREEN_ID })).toEqual({ screenId: SCREEN_ID });
  });

  it('treats a null section as an absent one', () => {
    const result = toolsAssistantReadScreen({ screenId: SCREEN_ID, status: null, issues: null });

    expect(result).toEqual({ screenId: SCREEN_ID });
  });

  describe('limits: the value at the limit passes and limit + 1 names its section', () => {
    const action = { label: 'a', available: true, missingConditions: [] as string[] };
    const row = { label: 'a', warnings: ['w'] };
    const table = { label: 'a', count: 1, rows: [] as unknown[] };

    // [section, screen fragment holding a value of size n, limit of that value]
    const cases: [string, string, (n: number) => object, number][] = [
      ['screenId', 'length', (n) => ({ screenId: `a.${text(n - 2)}` }), LIMITS.screenId.maxLength],
      ['status', 'label', (n) => ({ status: { label: text(n) } }), LIMITS.status.labelMaxLength],
      ['issues', 'items', (n) => ({ issues: Array(n).fill('a') }), LIMITS.issues.maxItems],
      ['issues', 'text', (n) => ({ issues: [text(n)] }), LIMITS.issues.textMaxLength],
      ['actions', 'items', (n) => ({ actions: Array(n).fill(action) }), LIMITS.actions.maxItems],
      [
        'actions',
        'label',
        (n) => ({ actions: [{ ...action, label: text(n) }] }),
        LIMITS.actions.labelMaxLength,
      ],
      [
        'actions',
        'conditions',
        (n) => ({ actions: [{ ...action, missingConditions: Array(n).fill('a') }] }),
        LIMITS.actions.missingConditionsMaxItems,
      ],
      [
        'actions',
        'condition text',
        (n) => ({ actions: [{ ...action, missingConditions: [text(n)] }] }),
        LIMITS.actions.conditionMaxLength,
      ],
      [
        'facts',
        'items',
        (n) => ({ facts: Array(n).fill({ label: 'a', value: 'b' }) }),
        LIMITS.facts.maxItems,
      ],
      [
        'facts',
        'label',
        (n) => ({ facts: [{ label: text(n), value: 'b' }] }),
        LIMITS.facts.labelMaxLength,
      ],
      [
        'facts',
        'value',
        (n) => ({ facts: [{ label: 'a', value: text(n) }] }),
        LIMITS.facts.valueMaxLength,
      ],
      ['rows', 'tables', (n) => ({ rows: Array(n).fill(table) }), LIMITS.rows.maxTables],
      [
        'rows',
        'table label',
        (n) => ({ rows: [{ ...table, label: text(n) }] }),
        LIMITS.rows.tableLabelMaxLength,
      ],
      ['rows', 'count', (n) => ({ rows: [{ ...table, count: n }] }), LIMITS.rows.maxCount],
      [
        'rows',
        'warned rows',
        (n) => ({ rows: [{ ...table, rows: Array(n).fill(row) }] }),
        LIMITS.rows.maxWarnedRows,
      ],
      [
        'rows',
        'row label',
        (n) => ({ rows: [{ ...table, rows: [{ ...row, label: text(n) }] }] }),
        LIMITS.rows.rowLabelMaxLength,
      ],
      [
        'rows',
        'warnings',
        (n) => ({ rows: [{ ...table, rows: [{ ...row, warnings: Array(n).fill('w') }] }] }),
        LIMITS.rows.maxWarnings,
      ],
      [
        'rows',
        'warning text',
        (n) => ({ rows: [{ ...table, rows: [{ ...row, warnings: [text(n)] }] }] }),
        LIMITS.rows.warningMaxLength,
      ],
    ];

    it.each(cases)('%s: %s', (section, _what, build, limit) => {
      const screen = (n: number) => ({ screenId: SCREEN_ID, ...build(n) });

      expect(() => toolsAssistantReadScreen(screen(limit))).not.toThrow();
      expect(rejectedSection(screen(limit + 1))).toBe(section);
    });

    it('fits a line label of 510 description characters and a warning with a tax label prefix', () => {
      const rows = (label: string, warnings: string[]) => ({
        screenId: SCREEN_ID,
        rows: [{ label: 'a', count: 1, rows: [{ label, warnings }] }],
      });

      expect(() => toolsAssistantReadScreen(rows(text(600), ['w']))).not.toThrow();
      expect(rejectedSection(rows(text(601), ['w']))).toBe('rows');
      expect(() => toolsAssistantReadScreen(rows('a', Array(10).fill('w')))).not.toThrow();
      expect(rejectedSection(rows('a', Array(11).fill('w')))).toBe('rows');
      expect(() => toolsAssistantReadScreen(rows('a', [text(450)]))).not.toThrow();
      expect(rejectedSection(rows('a', [text(451)]))).toBe('rows');
    });

    it('accepts a fact value of 0 characters and rejects an empty fact label', () => {
      const screen = (label: string, value: string) => ({
        screenId: SCREEN_ID,
        facts: [{ label, value }],
      });

      expect(() => toolsAssistantReadScreen(screen('a', ''))).not.toThrow();
      expect(rejectedSection(screen('', 'b'))).toBe('facts');
    });

    it('rejects a warned row with no warnings and a negative count', () => {
      const rows = (count: number, warnings: string[]) => ({
        screenId: SCREEN_ID,
        rows: [{ label: 'a', count, rows: [{ label: 'a', warnings }] }],
      });

      expect(rejectedSection(rows(1, []))).toBe('rows');
      expect(rejectedSection(rows(-1, ['w']))).toBe('rows');
    });
  });

  describe('malformed shapes', () => {
    it.each([
      ['a screen that is not an object', 'screen', 'a string'],
      ['a missing screenId', 'screenId', { status: { label: 'a' } }],
      ['a screenId without the bc.module pattern', 'screenId', { screenId: 'invoice' }],
      ['a screenId in uppercase', 'screenId', { screenId: 'Bpp.Invoice' }],
      ['a status that is not an object', 'status', { screenId: SCREEN_ID, status: 'a' }],
      ['issues that are not a list', 'issues', { screenId: SCREEN_ID, issues: 'a' }],
      ['an issue that is not a string', 'issues', { screenId: SCREEN_ID, issues: [1] }],
      [
        'an action without available',
        'actions',
        { screenId: SCREEN_ID, actions: [{ label: 'a', missingConditions: [] }] },
      ],
      [
        'an action available that is not a boolean',
        'actions',
        { screenId: SCREEN_ID, actions: [{ label: 'a', available: 'yes', missingConditions: [] }] },
      ],
      [
        'an action without missingConditions',
        'actions',
        { screenId: SCREEN_ID, actions: [{ label: 'a', available: true }] },
      ],
      ['a fact without a value', 'facts', { screenId: SCREEN_ID, facts: [{ label: 'a' }] }],
      [
        'a count that is not an integer',
        'rows',
        { screenId: SCREEN_ID, rows: [{ label: 'a', count: 1.5, rows: [] }] },
      ],
      ['a table without rows', 'rows', { screenId: SCREEN_ID, rows: [{ label: 'a', count: 1 }] }],
      ['a section outside the vocabulary', 'screen', { screenId: SCREEN_ID, notes: ['a'] }],
      [
        'a status with an extra key',
        'status',
        { screenId: SCREEN_ID, status: { label: 'a', color: 'red' } },
      ],
      [
        'an action with an extra key',
        'actions',
        {
          screenId: SCREEN_ID,
          actions: [{ label: 'a', available: true, missingConditions: [], id: 'SAVE' }],
        },
      ],
      [
        'a fact with an extra key',
        'facts',
        { screenId: SCREEN_ID, facts: [{ label: 'a', value: 'b', hint: 'c' }] },
      ],
      [
        'a table with an extra key',
        'rows',
        { screenId: SCREEN_ID, rows: [{ label: 'a', count: 0, rows: [], total: 1 }] },
      ],
      [
        'a warned row with an extra key',
        'rows',
        {
          screenId: SCREEN_ID,
          rows: [{ label: 'a', count: 1, rows: [{ label: 'r', warnings: ['w'], id: 'x' }] }],
        },
      ],
    ])('%s throws naming %s', (_name, section, value) => {
      expect(rejectedSection(value)).toBe(section);
    });
  });
});
