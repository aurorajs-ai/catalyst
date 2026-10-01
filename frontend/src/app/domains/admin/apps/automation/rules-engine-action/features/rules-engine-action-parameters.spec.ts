/**
 * The `parameters` jsonb of a rules-engine action is edited as JSON text: the generator excludes
 * jsonb by design, so both action forms carry a hand-written textarea. Only the form model is
 * exercised (no detectChanges), as in key-value-form.component.spec.ts.
 */
import '@angular/compiler';
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type AutomationRulesEngineAction } from '@src/src/app/aurora.types';
import { RulesEngineActionFormEmbedComponent } from './rules-engine-action-form-embed.component';
import { RulesEngineActionFormComponent } from './rules-engine-action-form.component';

type ActionForm = RulesEngineActionFormComponent | RulesEngineActionFormEmbedComponent;

const forms: [string, Type<ActionForm>][] = [
  ['RulesEngineActionFormComponent', RulesEngineActionFormComponent],
  ['RulesEngineActionFormEmbedComponent', RulesEngineActionFormEmbedComponent],
];

describe.each(forms)('%s — parameters as JSON text', (_name, componentType) => {
  const create = (initial: Partial<AutomationRulesEngineAction> | null = null) => {
    TestBed.configureTestingModule({
      imports: [
        componentType,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });
    const fixture = TestBed.createComponent(componentType);
    fixture.componentRef.setInput('mode', 'new');
    fixture.componentRef.setInput('initial', initial);
    if (componentType === RulesEngineActionFormEmbedComponent) {
      fixture.componentRef.setInput('parentValue', 'r1');
    }
    const component = fixture.componentInstance;
    const saved: AutomationRulesEngineAction[] = [];
    component.save.subscribe((value) => saved.push(value));
    return { component, saved };
  };

  const validBase = { id: 'a1', ruleId: 'r1', actionTypeId: 't1', sort: 0 };

  it('renders an existing value pretty-printed', () => {
    const { component } = create({ ...validBase, parameters: { stateCode: 'READY' } });

    expect(component.signalForm.parameters().value()).toBe('{\n  "stateCode": "READY"\n}');
  });

  it('renders a NULL value as empty text', () => {
    const { component } = create({ ...validBase, parameters: null });

    expect(component.signalForm.parameters().value()).toBe('');
  });

  it('is invalid, with an invalidJson error, while the text is not parseable JSON', () => {
    const { component } = create({ ...validBase, parameters: null });

    component.signalForm.parameters().value.set('{ not json');

    expect(component.signalForm().invalid()).toBe(true);
    expect(
      component.signalForm
        .parameters()
        .errors()
        .map((e) => e.kind),
    ).toEqual(['invalidJson']);
  });

  it('is valid for parseable JSON and for empty text', () => {
    const { component } = create({ ...validBase, parameters: null });

    component.signalForm.parameters().value.set('{"destinationCode":"1"}');
    expect(component.signalForm.parameters().errors()).toEqual([]);

    component.signalForm.parameters().value.set('   ');
    expect(component.signalForm.parameters().errors()).toEqual([]);
  });

  it.each(['[]', '5', '"x"', 'true', 'null'])(
    'is invalid when the text parses to %s, which is not a JSON object',
    (text) => {
      const { component } = create({ ...validBase, parameters: null });

      component.signalForm.parameters().value.set(text);

      expect(
        component.signalForm
          .parameters()
          .errors()
          .map((e) => e.kind),
      ).toEqual(['invalidJson']);
    },
  );

  it.each(['{}', '{"a":1}'])('is valid when the text is the JSON object %s', (text) => {
    const { component } = create({ ...validBase, parameters: null });

    component.signalForm.parameters().value.set(text);

    expect(component.signalForm.parameters().errors()).toEqual([]);
  });

  it('does not emit save while the text is invalid', async () => {
    const { component, saved } = create({ ...validBase, parameters: null });
    component.signalForm.parameters().value.set('{ not json');

    component.submit();
    await Promise.resolve();

    expect(saved).toEqual([]);
  });

  it('emits the parsed object on submit', async () => {
    const { component, saved } = create({ ...validBase, parameters: null });
    component.signalForm.parameters().value.set('{"destinationField":"CHANNEL"}');

    component.submit();
    await Promise.resolve();

    expect(saved).toHaveLength(1);
    expect(saved[0].parameters).toEqual({ destinationField: 'CHANNEL' });
  });

  it('emits null on submit when the text is empty', async () => {
    const { component, saved } = create({ ...validBase, parameters: { a: 1 } });
    component.signalForm.parameters().value.set('');

    component.submit();
    await Promise.resolve();

    expect(saved).toHaveLength(1);
    expect(saved[0].parameters).toBeNull();
  });
});
