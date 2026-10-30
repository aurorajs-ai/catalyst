import { OverlayContainer } from '@angular/cdk/overlay';
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AsyncSearchSelect, StringList } from '@aurora';
import { TranslocoTestingModule, type Translation } from '@jsverse/transloco';
import {
  AutomationRulesEngineDefinitionColumnKindEnum as ColumnKind,
  AutomationRulesEngineOperatorValueKindEnum as ValueKind,
  AutomationRulesEngineFieldValueTypeEnum as ValueType,
  type AutomationGetOptionsRulesEngineEntityInput,
  type AutomationRulesEngineOption,
} from '@src/src/app/aurora.types';
import { Observable, of, Subject } from 'rxjs';
import automationEn from '../../../../../../../../public/i18n/automation/en.json';
import rootEn from '../../../../../../../../public/i18n/en.json';
import {
  DRAFT_ISSUE,
  type DraftCell,
  type DraftColumn,
  type DraftIssue,
  type RulesEngineCatalog,
} from '../data-access';
import {
  RulesEngineDefinitionCell,
  type RulesEngineOptionsLoader,
} from './rules-engine-definition-cell.component';

const catalog: RulesEngineCatalog = {
  fields: [
    { id: 'f-code', code: 'CODE', label: 'Code', valueType: ValueType.TEXT },
    { id: 'f-amount', code: 'AMOUNT', label: 'Amount', valueType: ValueType.NUMBER },
    { id: 'f-state', code: 'STATE', label: 'State', valueType: ValueType.OPTIONS },
    { id: 'f-partner', code: 'PARTNER', label: 'Partner', valueType: ValueType.REFERENCE },
    { id: 'f-urgent', code: 'IS_URGENT', label: 'Is urgent', valueType: ValueType.BOOLEAN },
  ],
  operators: [
    {
      id: 'o-eq',
      code: 'EQUALS',
      label: 'equals',
      valueKind: ValueKind.SINGLE,
      valueTypes: ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE', 'BOOLEAN'],
    },
    {
      id: 'o-exists',
      code: 'EXISTS',
      label: 'exists',
      valueKind: ValueKind.NONE,
      valueTypes: ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE'],
    },
    {
      id: 'o-in',
      code: 'IN',
      label: 'is one of',
      valueKind: ValueKind.LIST,
      valueTypes: ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE'],
    },
  ],
  actionTypes: [
    {
      id: 'a-forward',
      code: 'FORWARD',
      label: 'Forward',
      parameters: [{ code: 'recipients', label: 'Recipients', type: 'EMAIL_LIST', required: true }],
    },
    {
      id: 'a-hold',
      code: 'HOLD',
      label: 'Hold',
      parameters: [{ code: 'days', label: 'Days', type: 'NUMBER', required: true }],
    },
    {
      id: 'a-associate',
      code: 'ASSOCIATE_PARTNER',
      label: 'Associate partner',
      parameters: [{ code: 'partnerCode', label: 'Partner', type: 'REFERENCE', required: true }],
    },
    {
      id: 'a-move',
      code: 'MOVE_TO_STATE',
      label: 'Move to state',
      parameters: [{ code: 'stateCode', label: 'State', type: 'OPTIONS', required: true }],
    },
    {
      id: 'a-note',
      code: 'NOTE',
      label: 'Note',
      parameters: [
        { code: 'text', label: 'Text', type: 'TEXT', required: false },
        { code: 'days', label: 'Days', type: 'NUMBER', required: false },
      ],
    },
    {
      id: 'a-forward-pdf',
      code: 'FORWARD_PDF',
      label: 'Forward PDF',
      parameters: [
        { code: 'subject', label: 'Subject', type: 'TEXT', required: false },
        { code: 'body', label: 'Body', type: 'MULTILINE_TEXT', required: false },
      ],
    },
    { id: 'a-fail', code: 'FAIL', label: 'Fail', parameters: null },
  ],
};

function condition(fieldId: string, operatorId = 'o-eq', allowedValues?: string[]): DraftColumn {
  return {
    id: `c-${fieldId}-${operatorId}`,
    kind: ColumnKind.CONDITION,
    fieldId,
    operatorId,
    actionTypeId: null,
    allowedValues: allowedValues ?? null,
  };
}

function action(actionTypeId: string): DraftColumn {
  return {
    id: `c-${actionTypeId}`,
    kind: ColumnKind.ACTION,
    fieldId: null,
    operatorId: null,
    actionTypeId,
    allowedValues: null,
  };
}

const STATES: AutomationRulesEngineOption[] = [
  { code: 'OPEN', label: 'Open' },
  { code: 'CLOSED', label: 'Closed' },
];
const PARTNERS: AutomationRulesEngineOption[] = [
  { code: 'P-1', label: 'Acme Ltd' },
  { code: 'P-2', label: 'Globex' },
];

/** Answers like the options query: by `codes`, by `search`, or the plain list. */
function optionsLoader(): ReturnType<typeof vi.fn<RulesEngineOptionsLoader>> {
  return vi.fn<RulesEngineOptionsLoader>(
    (
      payload: AutomationGetOptionsRulesEngineEntityInput,
    ): Observable<AutomationRulesEngineOption[]> => {
      const all =
        payload.fieldCode === 'STATE' || payload.parameterCode === 'stateCode' ? STATES : PARTNERS;

      if (payload.codes) {
        return of(all.filter((option) => payload.codes!.includes(option.code)));
      }

      return of(
        payload.search
          ? all.filter((option) =>
              option.label.toLowerCase().includes(payload.search!.toLowerCase()),
            )
          : all,
      );
    },
  );
}

interface SetupOptions {
  column: DraftColumn;
  cell?: DraftCell;
  disabled?: boolean;
  issues?: DraftIssue[];
  loadOptions?: RulesEngineOptionsLoader;
}

async function setup(options: SetupOptions): Promise<{
  fixture: ComponentFixture<RulesEngineDefinitionCell>;
  emitted: (DraftCell | undefined)[];
}> {
  TestBed.configureTestingModule({
    imports: [
      RulesEngineDefinitionCell,
      TranslocoTestingModule.forRoot({
        langs: {
          en: rootEn as unknown as Translation,
          'automation/en': automationEn as unknown as Translation,
        },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
  });

  const fixture = TestBed.createComponent(RulesEngineDefinitionCell);
  const emitted: (DraftCell | undefined)[] = [];

  fixture.componentRef.setInput('column', options.column);
  fixture.componentRef.setInput('catalog', catalog);
  fixture.componentRef.setInput('cell', options.cell);
  fixture.componentRef.setInput('entityId', 'e-1');
  fixture.componentRef.setInput('ariaLabel', 'Cell');
  fixture.componentRef.setInput('disabled', options.disabled ?? false);
  fixture.componentRef.setInput('issues', options.issues ?? []);
  fixture.componentRef.setInput('loadOptions', options.loadOptions ?? optionsLoader());
  fixture.componentInstance.cellChange.subscribe((cell) => emitted.push(cell));
  await settle(fixture);

  return { fixture, emitted };
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function root(fixture: ComponentFixture<unknown>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

function inputs(fixture: ComponentFixture<unknown>): HTMLInputElement[] {
  return Array.from(root(fixture).querySelectorAll('input'));
}

/** The list dialog is portalled into the CDK overlay container, outside the fixture. */
function overlayElement(): HTMLElement {
  return TestBed.inject(OverlayContainer).getContainerElement();
}

function inDialog<T extends HTMLElement>(testId: string): T | null {
  return overlayElement().querySelector<T>(`[data-testid="string-list-${testId}"]`);
}

async function openList(fixture: ComponentFixture<unknown>): Promise<void> {
  (root(fixture).querySelector('[data-testid="string-list-trigger"]') as HTMLElement).click();
  await settle(fixture);
}

/** Types into the dialog search box and presses Enter, like a user adding one value. */
async function submitInDialog(fixture: ComponentFixture<unknown>, text: string): Promise<void> {
  const input = inDialog<HTMLInputElement>('search')!;

  input.value = text;
  input.dispatchEvent(new Event('input'));
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  await settle(fixture);
}

async function applyDialog(fixture: ComponentFixture<unknown>): Promise<void> {
  inDialog<HTMLButtonElement>('apply')!.click();
  await settle(fixture);
}

function selectElement(fixture: ComponentFixture<unknown>): HTMLSelectElement {
  return root(fixture).querySelector('select') as HTMLSelectElement;
}

function optionTexts(select: HTMLSelectElement): string[] {
  return Array.from(select.options).map((option) => option.textContent!.trim());
}

function typeInto(fixture: ComponentFixture<unknown>, input: HTMLInputElement, text: string): void {
  input.value = text;
  input.dispatchEvent(new Event('input'));
  fixture.detectChanges();
}

function choose(
  fixture: ComponentFixture<unknown>,
  select: HTMLSelectElement,
  value: string,
): void {
  select.value = value;
  select.dispatchEvent(new Event('change'));
  fixture.detectChanges();
}

function clearButton(fixture: ComponentFixture<unknown>): HTMLButtonElement | null {
  return root(fixture).querySelector('button[data-testid="clear"]');
}

function switchOf(fixture: ComponentFixture<unknown>): HTMLElement | null {
  return root(fixture).querySelector('[role="switch"]');
}

function searchSelect(fixture: ComponentFixture<unknown>): AsyncSearchSelect {
  return fixture.debugElement.query(By.directive(AsyncSearchSelect)).componentInstance;
}

describe('RulesEngineDefinitionCell', () => {
  afterEach(() => TestBed.resetTestingModule());

  describe('a text condition', () => {
    it('should show the stored value in a text input and never a JSON text', async () => {
      const { fixture } = await setup({
        column: condition('f-code'),
        cell: { value: 'A-1', values: null, parameters: null },
      });

      expect(inputs(fixture)).toHaveLength(1);
      expect(inputs(fixture)[0].value).toBe('A-1');
      expect(root(fixture).querySelector('textarea')).toBeNull();
      expect(root(fixture).textContent).not.toContain('{');
    });

    it('should offer an empty input named "Any value" when the cell is absent', async () => {
      const { fixture } = await setup({ column: condition('f-code') });

      expect(inputs(fixture)[0].value).toBe('');
      expect(inputs(fixture)[0].placeholder).toBe('Any value');
      expect(clearButton(fixture)).toBeNull();
    });

    it('should create the cell with the typed value', async () => {
      const { fixture, emitted } = await setup({ column: condition('f-code') });

      typeInto(fixture, inputs(fixture)[0], 'B-2');

      expect(emitted).toEqual([{ value: 'B-2', values: null, parameters: null }]);
    });

    it('should keep a blank typed value as a cell, never as an absent one', async () => {
      const { fixture, emitted } = await setup({
        column: condition('f-code'),
        cell: { value: 'A-1', values: null, parameters: null },
      });

      typeInto(fixture, inputs(fixture)[0], '');

      expect(emitted).toEqual([{ value: '', values: null, parameters: null }]);
    });

    it('should make the cell absent with the clear button', async () => {
      const { fixture, emitted } = await setup({
        column: condition('f-code'),
        cell: { value: 'A-1', values: null, parameters: null },
      });

      clearButton(fixture)!.click();

      expect(emitted).toEqual([undefined]);
      expect(clearButton(fixture)!.getAttribute('aria-label')).toBe('Clear Cell');
    });

    it('should mark the input invalid when an issue appears for the cell, and unmark it after', async () => {
      const issue: DraftIssue = { code: DRAFT_ISSUE.VALUE_REQUIRED, columnId: 'c', rowId: 'r' };
      const { fixture } = await setup({ column: condition('f-code') });

      expect(inputs(fixture)[0].getAttribute('aria-invalid')).toBeNull();

      fixture.componentRef.setInput('issues', [issue]);
      await settle(fixture);

      expect(inputs(fixture)[0].getAttribute('aria-invalid')).toBe('true');
      expect(inputs(fixture)[0].getAttribute('data-matches-spartan-invalid')).toBe('true');

      fixture.componentRef.setInput('issues', []);
      await settle(fixture);

      expect(inputs(fixture)[0].getAttribute('aria-invalid')).toBeNull();
    });

    it('should disable every control when disabled', async () => {
      const { fixture } = await setup({
        column: condition('f-code'),
        cell: { value: 'A-1', values: null, parameters: null },
        disabled: true,
      });

      expect(inputs(fixture)[0].disabled).toBe(true);
      expect(clearButton(fixture)!.disabled).toBe(true);
    });
  });

  describe('a number condition', () => {
    it('should use a numeric input and keep the value as the string the draft stores', async () => {
      const { fixture, emitted } = await setup({ column: condition('f-amount') });

      expect(inputs(fixture)[0].type).toBe('number');

      typeInto(fixture, inputs(fixture)[0], '12.5');

      expect(emitted).toEqual([{ value: '12.5', values: null, parameters: null }]);
    });
  });

  describe('a condition with allowed values', () => {
    const column = condition('f-code', 'o-eq', ['A-1', 'B-2']);

    it('should offer exactly the allowed values plus the empty choice', async () => {
      const { fixture } = await setup({
        column,
        cell: { value: 'B-2', values: null, parameters: null },
      });

      expect(inputs(fixture)).toHaveLength(0);
      expect(optionTexts(selectElement(fixture))).toEqual(['Any value', 'A-1', 'B-2']);
      expect(selectElement(fixture).value).toBe('B-2');
    });

    it('should emit the chosen value, and an absent cell for the empty choice', async () => {
      const { fixture, emitted } = await setup({
        column,
        cell: { value: 'B-2', values: null, parameters: null },
      });

      choose(fixture, selectElement(fixture), 'A-1');
      choose(fixture, selectElement(fixture), '');

      expect(emitted).toEqual([{ value: 'A-1', values: null, parameters: null }, undefined]);
    });
  });

  describe('a boolean condition', () => {
    const column = condition('f-urgent');

    it('should offer any value, yes and no in a native select', async () => {
      const { fixture } = await setup({ column });

      expect(inputs(fixture)).toHaveLength(0);
      expect(optionTexts(selectElement(fixture))).toEqual(['Any value', 'Yes', 'No']);
      expect(selectElement(fixture).value).toBe('');
    });

    it('should emit true for yes and false for no', async () => {
      const { fixture, emitted } = await setup({ column });

      choose(fixture, selectElement(fixture), 'true');
      choose(fixture, selectElement(fixture), 'false');

      expect(emitted).toEqual([
        { value: 'true', values: null, parameters: null },
        { value: 'false', values: null, parameters: null },
      ]);
    });

    it('should make the cell absent when any value is chosen', async () => {
      const { fixture, emitted } = await setup({
        column,
        cell: { value: 'true', values: null, parameters: null },
      });

      choose(fixture, selectElement(fixture), '');

      expect(emitted).toEqual([undefined]);
    });

    it('should show a stored true as yes and a stored false as no', async () => {
      const yes = await setup({
        column,
        cell: { value: 'true', values: null, parameters: null },
      });

      expect(yes.fixture.nativeElement.querySelector('select').value).toBe('true');
      expect(selectElement(yes.fixture).selectedOptions[0].textContent!.trim()).toBe('Yes');

      TestBed.resetTestingModule();

      const no = await setup({
        column,
        cell: { value: 'false', values: null, parameters: null },
      });

      expect(selectElement(no.fixture).selectedOptions[0].textContent!.trim()).toBe('No');
    });
  });

  describe('an options condition', () => {
    it('should load the list of the field and show labels, selecting the stored code', async () => {
      const loadOptions = optionsLoader();
      const { fixture } = await setup({
        column: condition('f-state'),
        cell: { value: 'CLOSED', values: null, parameters: null },
        loadOptions,
      });

      expect(loadOptions).toHaveBeenCalledWith({ entityId: 'e-1', fieldCode: 'STATE' });
      expect(optionTexts(selectElement(fixture))).toEqual(['Any value', 'Open', 'Closed']);
      expect(selectElement(fixture).selectedOptions[0].textContent!.trim()).toBe('Closed');
    });

    it('should emit the code of the chosen label', async () => {
      const { fixture, emitted } = await setup({ column: condition('f-state') });

      choose(fixture, selectElement(fixture), 'OPEN');

      expect(emitted).toEqual([{ value: 'OPEN', values: null, parameters: null }]);
    });

    it('should resolve a stored code the list does not hold by its code', async () => {
      const loadOptions = vi.fn<RulesEngineOptionsLoader>((payload) =>
        of(payload.codes ? [{ code: 'ARCHIVED', label: 'Archived' }] : STATES),
      );
      const { fixture } = await setup({
        column: condition('f-state'),
        cell: { value: 'ARCHIVED', values: null, parameters: null },
        loadOptions,
      });

      expect(loadOptions).toHaveBeenCalledWith({
        entityId: 'e-1',
        fieldCode: 'STATE',
        codes: ['ARCHIVED'],
      });
      expect(selectElement(fixture).selectedOptions[0].textContent!.trim()).toBe('Archived');
    });
  });

  describe('a reference condition', () => {
    it('should resolve the label of a stored code by its code, never showing the code', async () => {
      const loadOptions = optionsLoader();
      const { fixture } = await setup({
        column: condition('f-partner'),
        cell: { value: 'P-1', values: null, parameters: null },
        loadOptions,
      });

      expect(loadOptions).toHaveBeenCalledWith({
        entityId: 'e-1',
        fieldCode: 'PARTNER',
        codes: ['P-1'],
      });
      expect(searchSelect(fixture).value()).toBe('P-1');
      expect(searchSelect(fixture).options()).toEqual([{ value: 'P-1', label: 'Acme Ltd' }]);
      expect(inputs(fixture)[0].value).toBe('Acme Ltd');
    });

    it('should not call the options query on an absent cell until the user searches', async () => {
      const loadOptions = optionsLoader();
      const { fixture } = await setup({ column: condition('f-partner'), loadOptions });

      expect(loadOptions).not.toHaveBeenCalled();

      searchSelect(fixture).searchChange.emit('glob');
      await settle(fixture);

      expect(loadOptions).toHaveBeenCalledWith({
        entityId: 'e-1',
        fieldCode: 'PARTNER',
        search: 'glob',
      });
      expect(searchSelect(fixture).options()).toEqual([{ value: 'P-2', label: 'Globex' }]);
    });

    it('should show the spinner while a search is in flight and ignore a stale answer', async () => {
      const first = new Subject<AutomationRulesEngineOption[]>();
      const second = new Subject<AutomationRulesEngineOption[]>();
      const loadOptions = vi
        .fn<RulesEngineOptionsLoader>()
        .mockReturnValueOnce(first)
        .mockReturnValueOnce(second);
      const { fixture } = await setup({ column: condition('f-partner'), loadOptions });

      searchSelect(fixture).searchChange.emit('a');
      searchSelect(fixture).searchChange.emit('ac');
      await settle(fixture);

      expect(searchSelect(fixture).loading()).toBe(true);

      second.next(PARTNERS.slice(0, 1));
      second.complete();
      first.next([{ code: 'STALE', label: 'Stale' }]);
      await settle(fixture);

      expect(searchSelect(fixture).loading()).toBe(false);
      expect(searchSelect(fixture).options()).toEqual([{ value: 'P-1', label: 'Acme Ltd' }]);
    });

    it('should emit the code of the picked option and an absent cell when it is cleared', async () => {
      const { fixture, emitted } = await setup({
        column: condition('f-partner'),
        cell: { value: 'P-1', values: null, parameters: null },
      });

      searchSelect(fixture).value.set('P-2');
      searchSelect(fixture).value.set(null);

      expect(emitted).toEqual([{ value: 'P-2', values: null, parameters: null }, undefined]);
    });
  });

  describe('an operator without a value', () => {
    const column = condition('f-code', 'o-exists');

    it('should be a switch whose state is whether the cell exists', async () => {
      const present = await setup({
        column,
        cell: { value: null, values: null, parameters: null },
      });
      TestBed.resetTestingModule();
      const absent = await setup({ column });

      expect(inputs(present.fixture)).toHaveLength(0);
      expect(switchOf(present.fixture)!.getAttribute('aria-checked')).toBe('true');
      expect(switchOf(absent.fixture)!.getAttribute('aria-checked')).toBe('false');
    });

    it('should create the cell without a value when switched on, and drop it when off', async () => {
      const { fixture, emitted } = await setup({ column });

      switchOf(fixture)!.click();
      fixture.componentRef.setInput('cell', { value: null, values: null, parameters: null });
      await settle(fixture);
      switchOf(fixture)!.click();

      expect(emitted).toEqual([{ value: null, values: null, parameters: null }, undefined]);
    });
  });

  describe('a list condition', () => {
    const listColumn = (fieldId = 'f-code', allowedValues?: string[]) =>
      condition(fieldId, 'o-in', allowedValues);

    it('should offer a list input with its own placeholder and no text input', async () => {
      const { fixture } = await setup({ column: listColumn() });

      expect(fixture.debugElement.query(By.directive(StringList))).not.toBeNull();
      expect(inputs(fixture)).toEqual([]);

      await openList(fixture);

      expect(inDialog<HTMLInputElement>('search')!.placeholder).toBe('Add a value');
    });

    it('should show the stored values as the content of the list', async () => {
      const { fixture } = await setup({
        column: listColumn(),
        cell: { value: null, values: ['A-1', 'B-2'], parameters: null },
      });
      const list = fixture.debugElement.query(By.directive(StringList)).componentInstance;

      expect(list.value()).toEqual(['A-1', 'B-2']);
    });

    it('should emit the committed values as values with no value and no parameters', async () => {
      const { fixture, emitted } = await setup({ column: listColumn() });

      await openList(fixture);
      await submitInDialog(fixture, 'A-1');
      await submitInDialog(fixture, 'B-2');
      expect(emitted).toEqual([]);

      await applyDialog(fixture);

      expect(emitted).toEqual([{ value: null, values: ['A-1', 'B-2'], parameters: null }]);
    });

    it('should keep an emptied list as a blank cell to fix, not as an absent cell', async () => {
      const { fixture, emitted } = await setup({
        column: listColumn(),
        cell: { value: null, values: ['A-1'], parameters: null },
      });

      await openList(fixture);
      (inDialog('remove') as HTMLElement).click();
      await settle(fixture);
      await applyDialog(fixture);

      expect(emitted).toEqual([{ value: null, values: [], parameters: null }]);
    });

    it('should reject an element over 255 characters with the validation message', async () => {
      const { fixture, emitted } = await setup({ column: listColumn() });

      await openList(fixture);
      await submitInDialog(fixture, 'x'.repeat(256));

      expect(inDialog('error')!.textContent).toContain('A value can have up to 255 characters.');
      expect(inDialog<HTMLButtonElement>('apply')!.disabled).toBe(true);
      expect(emitted).toEqual([]);

      await submitInDialog(fixture, 'x'.repeat(255));

      expect(inDialog('error')).toBeNull();
    });

    it('should reject an element that is not a number for a NUMBER field', async () => {
      const { fixture } = await setup({ column: listColumn('f-amount') });

      await openList(fixture);
      await submitInDialog(fixture, 'abc');

      expect(inDialog('error')!.textContent).toContain('The value must be a number.');

      await submitInDialog(fixture, '12.5');

      expect(inDialog('error')).toBeNull();
    });

    it('should reject an element outside the allowed values of the column', async () => {
      const { fixture } = await setup({ column: listColumn('f-code', ['A-1', 'B-2']) });

      await openList(fixture);
      await submitInDialog(fixture, 'Z-9');

      expect(inDialog('error')!.textContent).toContain(
        'The value is not among the allowed values of the column.',
      );

      await submitInDialog(fixture, 'A-1');

      expect(inDialog('error')).toBeNull();
    });

    it('should accept any element of a column with no allowed values', async () => {
      const { fixture } = await setup({ column: listColumn() });

      await openList(fixture);
      await submitInDialog(fixture, 'Z-9');

      expect(inDialog('error')).toBeNull();
    });

    it('should go back to an absent cell with the clear button', async () => {
      const { fixture, emitted } = await setup({
        column: listColumn(),
        cell: { value: null, values: ['A-1'], parameters: null },
      });

      clearButton(fixture)!.click();

      expect(emitted).toEqual([undefined]);
    });

    it('should open the list view-only when the cell is disabled', async () => {
      const { fixture } = await setup({ column: listColumn(), disabled: true });
      const list = fixture.debugElement.query(By.directive(StringList)).componentInstance;

      expect(list.disabled()).toBe(true);
    });
  });

  describe('an action cell', () => {
    it('should edit a MULTILINE_TEXT parameter in a textarea that keeps the line breaks', async () => {
      const { fixture, emitted } = await setup({ column: action('a-forward-pdf') });
      const body = 'Hello,\n\nThe invoice is attached.\n\nRegards';
      const textarea = root(fixture).querySelector('textarea')!;

      textarea.value = body;
      textarea.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(emitted).toEqual([{ value: null, values: null, parameters: { body } }]);
    });

    it('should show a stored MULTILINE_TEXT value with its line breaks', async () => {
      const body = 'Line 1\nLine 2';
      const { fixture } = await setup({
        column: action('a-forward-pdf'),
        cell: { value: null, values: null, parameters: { body } },
      });

      expect(root(fixture).querySelector('textarea')!.value).toBe(body);
    });

    it('should keep a TEXT parameter of the same action in a single-line input', async () => {
      const { fixture } = await setup({ column: action('a-forward-pdf') });

      expect(root(fixture).querySelectorAll('textarea')).toHaveLength(1);
      expect(inputs(fixture)).toHaveLength(1);
    });

    it('should type the recipients of FORWARD as an email list', async () => {
      const { fixture, emitted } = await setup({ column: action('a-forward') });

      expect(fixture.debugElement.query(By.directive(StringList))).not.toBeNull();

      await openList(fixture);
      await submitInDialog(fixture, 'ops@example.com');
      expect(emitted).toEqual([]);

      await applyDialog(fixture);

      expect(emitted).toEqual([
        { value: null, values: null, parameters: { recipients: ['ops@example.com'] } },
      ]);
    });

    it('should reject an invalid email with the automation message and keep the text', async () => {
      const { fixture, emitted } = await setup({ column: action('a-forward') });

      await openList(fixture);
      await submitInDialog(fixture, 'not-an-email');

      expect(inDialog('error')!.textContent).toContain(
        'not-an-email is not a valid email address.',
      );
      expect(inDialog<HTMLInputElement>('search')!.value).toBe('not-an-email');
      expect(inDialog<HTMLButtonElement>('apply')!.disabled).toBe(true);
      expect(emitted).toEqual([]);
    });

    it('should reject a duplicate email', async () => {
      const { fixture, emitted } = await setup({
        column: action('a-forward'),
        cell: { value: null, values: null, parameters: { recipients: ['ops@example.com'] } },
      });

      await openList(fixture);
      await submitInDialog(fixture, 'ops@example.com');

      expect(inDialog('error')!.textContent).toContain('is already in the list');
      expect(emitted).toEqual([]);
    });

    it('should open the email list view-only when the cell is disabled', async () => {
      const { fixture } = await setup({ column: action('a-forward'), disabled: true });
      const list = fixture.debugElement.query(By.directive(StringList)).componentInstance;

      expect(list.disabled()).toBe(true);

      await openList(fixture);

      expect(inDialog('apply')).toBeNull();
      expect(inDialog('bulk-toggle')).toBeNull();
    });

    it('should keep the email placeholder the old input showed', async () => {
      const { fixture } = await setup({ column: action('a-forward') });

      await openList(fixture);

      expect(inDialog<HTMLInputElement>('search')!.placeholder).toBe('name@example.com');
    });

    it('should type the days of HOLD as a number, not as text', async () => {
      const { fixture, emitted } = await setup({ column: action('a-hold') });

      typeInto(fixture, inputs(fixture)[0], '7');

      expect(inputs(fixture)[0].type).toBe('number');
      expect(emitted).toEqual([{ value: null, values: null, parameters: { days: 7 } }]);
    });

    it('should drop an optional parameter the user empties and keep its siblings', async () => {
      const { fixture, emitted } = await setup({
        column: action('a-note'),
        cell: { value: null, values: null, parameters: { text: 'hi', days: 3 } },
      });
      const [text, days] = inputs(fixture);

      expect(text.type).toBe('text');
      expect(text.value).toBe('hi');
      expect(days.value).toBe('3');
      expect(root(fixture).textContent).toContain('Text');
      expect(root(fixture).textContent).toContain('Days');

      typeInto(fixture, days, '');

      expect(emitted).toEqual([{ value: null, values: null, parameters: { text: 'hi' } }]);
    });

    it('should not mutate the parameters object it received', async () => {
      const parameters = { text: 'hi', days: 3 };
      const { fixture } = await setup({
        column: action('a-note'),
        cell: { value: null, values: null, parameters },
      });

      typeInto(fixture, inputs(fixture)[1], '9');

      expect(parameters).toEqual({ text: 'hi', days: 3 });
    });

    it('should pick the state of MOVE_TO_STATE from the action parameter list', async () => {
      const loadOptions = optionsLoader();
      const { fixture, emitted } = await setup({ column: action('a-move'), loadOptions });

      expect(loadOptions).toHaveBeenCalledWith({
        entityId: 'e-1',
        actionTypeCode: 'MOVE_TO_STATE',
        parameterCode: 'stateCode',
      });

      choose(fixture, selectElement(fixture), 'CLOSED');

      expect(emitted).toEqual([{ value: null, values: null, parameters: { stateCode: 'CLOSED' } }]);
    });

    it('should search the partner of ASSOCIATE_PARTNER and show a stored one by label', async () => {
      const loadOptions = optionsLoader();
      const { fixture, emitted } = await setup({
        column: action('a-associate'),
        cell: { value: null, values: null, parameters: { partnerCode: 'P-1' } },
        loadOptions,
      });

      expect(loadOptions).toHaveBeenCalledWith({
        entityId: 'e-1',
        actionTypeCode: 'ASSOCIATE_PARTNER',
        parameterCode: 'partnerCode',
        codes: ['P-1'],
      });
      expect(inputs(fixture)[0].value).toBe('Acme Ltd');

      searchSelect(fixture).value.set('P-2');

      expect(emitted).toEqual([{ value: null, values: null, parameters: { partnerCode: 'P-2' } }]);
    });

    it('should be a switch for an action type with no parameters', async () => {
      const { fixture, emitted } = await setup({ column: action('a-fail') });

      switchOf(fixture)!.click();

      expect(emitted).toEqual([{ value: null, values: null, parameters: null }]);
    });

    it('should mark only the parameter an issue names', async () => {
      const { fixture } = await setup({
        column: action('a-note'),
        cell: { value: null, values: null, parameters: { text: 'hi', days: 3 } },
      });

      fixture.componentRef.setInput('issues', [
        { code: DRAFT_ISSUE.PARAMETER_INVALID, columnId: 'c', rowId: 'r', parameterCode: 'days' },
      ]);
      await settle(fixture);
      const [text, days] = inputs(fixture);

      expect(days.getAttribute('aria-invalid')).toBe('true');
      expect(text.getAttribute('aria-invalid')).toBeNull();
    });
  });

  it('should render nothing to edit while the column has not picked its field and operator', async () => {
    const { fixture } = await setup({
      column: { ...condition('f-code'), operatorId: null },
    });

    expect(inputs(fixture)).toHaveLength(0);
    expect(selectElement(fixture)).toBeNull();
  });
});
