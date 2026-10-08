import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule, type Translation } from '@jsverse/transloco';
import automationEn from '../../../../../../../../public/i18n/automation/en.json';
import { RulesEngineStringListInput } from './rules-engine-string-list-input.component';

async function setup(
  inputs: { values?: string[]; validateEmail?: boolean; disabled?: boolean } = {},
): Promise<{ fixture: ComponentFixture<RulesEngineStringListInput>; emitted: string[][] }> {
  TestBed.configureTestingModule({
    imports: [
      RulesEngineStringListInput,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, 'automation/en': automationEn as unknown as Translation },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
  });

  const fixture = TestBed.createComponent(RulesEngineStringListInput);
  const emitted: string[][] = [];

  fixture.componentRef.setInput('values', inputs.values ?? []);
  fixture.componentRef.setInput('ariaLabel', 'Recipients');
  fixture.componentRef.setInput('validateEmail', inputs.validateEmail ?? false);
  fixture.componentRef.setInput('disabled', inputs.disabled ?? false);
  fixture.componentInstance.valuesChange.subscribe((values) => emitted.push(values));
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();

  return { fixture, emitted };
}

function textInput(fixture: ComponentFixture<unknown>): HTMLInputElement {
  return fixture.nativeElement.querySelector('input') as HTMLInputElement;
}

function buttonByLabel(fixture: ComponentFixture<unknown>, label: string): HTMLButtonElement {
  return fixture.nativeElement.querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement;
}

function addButton(fixture: ComponentFixture<unknown>): HTMLButtonElement {
  return fixture.nativeElement.querySelector('button[data-testid="add"]') as HTMLButtonElement;
}

function type(fixture: ComponentFixture<unknown>, text: string): void {
  const input = textInput(fixture);

  input.value = text;
  input.dispatchEvent(new Event('input'));
  fixture.detectChanges();
}

describe('RulesEngineStringListInput', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('should show each value with a translated remove button', async () => {
    const { fixture } = await setup({ values: ['a@x.com', 'b@x.com'] });

    expect(fixture.nativeElement.textContent).toContain('a@x.com');
    expect(buttonByLabel(fixture, 'Remove b@x.com')).not.toBeNull();
  });

  it('should emit the list without the removed value, keeping the order of the rest', async () => {
    const { fixture, emitted } = await setup({ values: ['a', 'b', 'c'] });

    buttonByLabel(fixture, 'Remove b').click();

    expect(emitted).toEqual([['a', 'c']]);
  });

  it('should append the trimmed text on Add and clear the box', async () => {
    const { fixture, emitted } = await setup({ values: ['a'] });

    type(fixture, '  b  ');
    addButton(fixture).click();
    fixture.detectChanges();

    expect(emitted).toEqual([['a', 'b']]);
    expect(textInput(fixture).value).toBe('');
  });

  it('should add on Enter without submitting an enclosing form', async () => {
    const { fixture, emitted } = await setup();
    const event = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });

    type(fixture, 'x');
    textInput(fixture).dispatchEvent(event);

    expect(emitted).toEqual([['x']]);
    expect(event.defaultPrevented).toBe(true);
  });

  it('should ignore blank text', async () => {
    const { fixture, emitted } = await setup();

    type(fixture, '   ');
    addButton(fixture).click();

    expect(emitted).toEqual([]);
  });

  it('should reject a duplicate, keep the text and say so', async () => {
    const { fixture, emitted } = await setup({ values: ['a'] });

    type(fixture, 'a');
    addButton(fixture).click();
    fixture.detectChanges();

    expect(emitted).toEqual([]);
    expect(textInput(fixture).value).toBe('a');
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'a is already in the list.',
    );
    expect(textInput(fixture).getAttribute('aria-invalid')).toBe('true');
  });

  it('should drop the error as soon as the user edits again', async () => {
    const { fixture } = await setup({ values: ['a'] });

    type(fixture, 'a');
    addButton(fixture).click();
    type(fixture, 'ab');

    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(textInput(fixture).getAttribute('aria-invalid')).toBeNull();
  });

  it('should accept any text when email validation is off', async () => {
    const { fixture, emitted } = await setup({ validateEmail: false });

    type(fixture, 'not an email');
    addButton(fixture).click();

    expect(emitted).toEqual([['not an email']]);
  });

  it('should reject text that is not an email when email validation is on', async () => {
    const { fixture, emitted } = await setup({ validateEmail: true });

    type(fixture, 'ops');
    addButton(fixture).click();
    fixture.detectChanges();

    expect(emitted).toEqual([]);
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'ops is not a valid email address.',
    );
  });

  it('should accept an email when email validation is on', async () => {
    const { fixture, emitted } = await setup({ validateEmail: true });

    type(fixture, 'ops@example.com');
    addButton(fixture).click();

    expect(emitted).toEqual([['ops@example.com']]);
  });

  it('should block adding and removing while disabled', async () => {
    const { fixture, emitted } = await setup({ values: ['a'], disabled: true });

    expect(textInput(fixture).disabled).toBe(true);
    expect(addButton(fixture).disabled).toBe(true);
    expect(buttonByLabel(fixture, 'Remove a').disabled).toBe(true);

    type(fixture, 'b');
    textInput(fixture).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(emitted).toEqual([]);
  });
});
