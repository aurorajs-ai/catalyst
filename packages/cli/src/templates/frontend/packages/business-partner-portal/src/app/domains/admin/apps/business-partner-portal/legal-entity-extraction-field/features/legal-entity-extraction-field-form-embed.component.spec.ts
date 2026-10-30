import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideTransloco } from '@jsverse/transloco';
import { StringList } from '@aurora';
import { type BusinessPartnerPortalLegalEntityExtractionField } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { getQuery as getTemplateFieldsQuery } from '../../extraction-template-field';
import { LegalEntityExtractionFieldFormEmbedComponent } from './legal-entity-extraction-field-form-embed.component';

const GLOBAL_ROW = {
  id: 'template-1',
  extractionFieldId: 'field-1',
  isRequired: true,
  context: 'G',
  admittedValues: ['A1', 'A2'],
};

// Like the real `where: { extractionFieldId: { eq } }`: only rows of the picked field.
function rowsOfPickedField(
  rows: unknown[] | undefined,
  options: { variables?: unknown },
): unknown[] {
  const pickedId = (
    options.variables as { query?: { where?: { extractionFieldId?: { eq?: string } } } }
  )?.query?.where?.extractionFieldId?.eq;
  return (rows ?? []).filter(
    (row) => (row as { extractionFieldId: string }).extractionFieldId === pickedId,
  );
}

describe('LegalEntityExtractionFieldFormEmbedComponent prefill', () => {
  function setup(inputs: { mode: 'new' | 'edit'; globalRows?: unknown[] }) {
    const query = vi.fn((options: { query: unknown; variables?: unknown }) => {
      if (options.query === getTemplateFieldsQuery) {
        return of({ data: { objects: rowsOfPickedField(inputs.globalRows, options) } });
      }
      throw new Error('unexpected query document');
    });
    TestBed.configureTestingModule({
      providers: [
        provideTransloco({ config: { availableLangs: ['en'], defaultLang: 'en' } }),
        { provide: Apollo, useValue: { query } },
      ],
    });
    const fixture = TestBed.createComponent(LegalEntityExtractionFieldFormEmbedComponent);
    fixture.componentRef.setInput('mode', inputs.mode);
    fixture.componentRef.setInput('parentValue', 'legal-entity-1');
    if (inputs.mode === 'edit') {
      fixture.componentRef.setInput('initial', {
        id: 'row-1',
        extractionFieldId: 'field-1',
        isRequired: false,
        context: 'own',
        admittedValues: ['own-value'],
      } as BusinessPartnerPortalLegalEntityExtractionField);
    }
    fixture.detectChanges();
    const emitted: BusinessPartnerPortalLegalEntityExtractionField[] = [];
    fixture.componentInstance.save.subscribe((value) => emitted.push(value));
    const form = fixture.componentInstance.signalForm;
    const pick = (id: string) => {
      form.extractionFieldId().value.set(id);
      fixture.detectChanges();
    };
    /* Value held by the rendered au-string-list: fails if its [formField] binding is lost. */
    const renderedAdmittedValues = () =>
      fixture.debugElement.query(By.directive(StringList)).componentInstance.value();
    return { component: fixture.componentInstance, form, query, pick, emitted, renderedAdmittedValues };
  }

  it('takes the global row of the picked field', () => {
    const { form, query, pick, renderedAdmittedValues } = setup({
      mode: 'new',
      globalRows: [GLOBAL_ROW],
    });

    pick('field-1');

    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0][0]).toMatchObject({
      query: getTemplateFieldsQuery,
      variables: { query: { where: { extractionFieldId: { eq: 'field-1' } } } },
    });
    expect(form.isRequired().value()).toBe(true);
    expect(form.context().value()).toBe('G');
    expect(form.admittedValues().value()).toEqual(['A1', 'A2']);
    expect(renderedAdmittedValues()).toEqual(['A1', 'A2']);
  });

  it('resets to the defaults when the next picked field has no row above', () => {
    const { form, pick } = setup({ mode: 'new', globalRows: [GLOBAL_ROW] });

    pick('field-1');
    pick('field-2');

    expect(form.isRequired().value()).toBe(false);
    expect(form.context().value()).toBe('');
    expect(form.admittedValues().value()).toEqual([]);
  });

  it('keeps the defaults when no row exists above', () => {
    const { form, pick } = setup({ mode: 'new', globalRows: [] });

    pick('field-1');

    expect(form.isRequired().value()).toBe(false);
    expect(form.context().value()).toBe('');
    expect(form.admittedValues().value()).toEqual([]);
  });

  it('maps a global row without context or admitted values to the empty defaults', () => {
    const { form, pick } = setup({
      mode: 'new',
      globalRows: [{ ...GLOBAL_ROW, isRequired: false, context: null, admittedValues: null }],
    });

    pick('field-1');

    expect(form.context().value()).toBe('');
    expect(form.admittedValues().value()).toEqual([]);
  });

  it('saves the prefilled values under the legal entity, with no link to the global row', async () => {
    const { component, emitted, pick } = setup({ mode: 'new', globalRows: [GLOBAL_ROW] });

    pick('field-1');
    component.submit();
    await Promise.resolve();

    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toMatchObject({
      legalEntityId: 'legal-entity-1',
      extractionFieldId: 'field-1',
      isRequired: true,
      context: 'G',
      admittedValues: ['A1', 'A2'],
    });
    expect(emitted[0].id).not.toBe('template-1');
  });

  it('never queries in edit mode and keeps the stored values', () => {
    const { form, query } = setup({ mode: 'edit', globalRows: [GLOBAL_ROW] });

    expect(query).not.toHaveBeenCalled();
    expect(form.context().value()).toBe('own');
    expect(form.admittedValues().value()).toEqual(['own-value']);
  });
});
