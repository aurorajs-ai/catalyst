import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideTransloco } from '@jsverse/transloco';
import { StringList } from '@aurora';
import { type BusinessPartnerPortalPartnerExtractionField } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { getQuery as getPivotQuery } from '../../business-partner-legal-entity/data-access/business-partner-legal-entity.graphql';
import { getQuery as getTemplateFieldsQuery } from '../../extraction-template-field';
import { getQuery as getLegalEntityFieldsQuery } from '../../legal-entity-extraction-field';
import { PartnerExtractionFieldFormEmbedComponent } from './partner-extraction-field-form-embed.component';

const GLOBAL_ROW = {
  id: 'template-1',
  extractionFieldId: 'field-1',
  isRequired: true,
  context: 'G',
  admittedValues: ['G1'],
};
const LEGAL_ENTITY_ROW = {
  id: 'le-row-1',
  legalEntityId: 'le-1',
  extractionFieldId: 'field-1',
  isRequired: false,
  context: 'L',
  admittedValues: ['L1', 'L2'],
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

describe('PartnerExtractionFieldFormEmbedComponent prefill', () => {
  function setup(inputs: {
    mode: 'new' | 'edit';
    pivotRows?: unknown[];
    legalEntityRows?: unknown[];
    globalRows?: unknown[];
  }) {
    const query = vi.fn((options: { query: unknown; variables?: unknown }) => {
      if (options.query === getPivotQuery) {
        return of({ data: { objects: inputs.pivotRows ?? [] } });
      }
      if (options.query === getLegalEntityFieldsQuery) {
        return of({ data: { objects: rowsOfPickedField(inputs.legalEntityRows, options) } });
      }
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
    const fixture = TestBed.createComponent(PartnerExtractionFieldFormEmbedComponent);
    fixture.componentRef.setInput('mode', inputs.mode);
    fixture.componentRef.setInput('parentValue', 'partner-1');
    if (inputs.mode === 'edit') {
      fixture.componentRef.setInput('initial', {
        id: 'row-1',
        extractionFieldId: 'field-1',
        isRequired: false,
        context: 'own',
        admittedValues: ['own-value'],
      } as BusinessPartnerPortalPartnerExtractionField);
    }
    fixture.detectChanges();
    const emitted: BusinessPartnerPortalPartnerExtractionField[] = [];
    fixture.componentInstance.save.subscribe((value) => emitted.push(value));
    const form = fixture.componentInstance.signalForm;
    const pick = (id: string) => {
      form.extractionFieldId().value.set(id);
      fixture.detectChanges();
    };
    const documentsQueried = () => query.mock.calls.map(([options]) => options.query);
    /* Value held by the rendered au-string-list: fails if its [formField] binding is lost. */
    const renderedAdmittedValues = () =>
      fixture.debugElement.query(By.directive(StringList)).componentInstance.value();
    return {
      component: fixture.componentInstance,
      form,
      query,
      pick,
      emitted,
      documentsQueried,
      renderedAdmittedValues,
    };
  }

  const PIVOT_ROWS = [
    { businessPartnerId: 'partner-1', legalEntityId: 'le-1' },
    { businessPartnerId: 'partner-1', legalEntityId: 'le-2' },
  ];

  it('takes the row of the supplier legal entities, ahead of the global row', () => {
    const { form, query, pick, documentsQueried, renderedAdmittedValues } = setup({
      mode: 'new',
      pivotRows: PIVOT_ROWS,
      legalEntityRows: [LEGAL_ENTITY_ROW],
      globalRows: [GLOBAL_ROW],
    });

    pick('field-1');

    expect(query.mock.calls[0][0]).toMatchObject({
      query: getPivotQuery,
      variables: { query: { where: { businessPartnerId: { eq: 'partner-1' } } } },
    });
    expect(query.mock.calls[1][0]).toMatchObject({
      query: getLegalEntityFieldsQuery,
      variables: {
        query: {
          where: {
            legalEntityId: { in: ['le-1', 'le-2'] },
            extractionFieldId: { eq: 'field-1' },
          },
          limit: 1,
        },
      },
    });
    expect(documentsQueried()).not.toContain(getTemplateFieldsQuery);
    expect(form.isRequired().value()).toBe(false);
    expect(form.context().value()).toBe('L');
    expect(form.admittedValues().value()).toEqual(['L1', 'L2']);
    expect(renderedAdmittedValues()).toEqual(['L1', 'L2']);
  });

  it('falls back to the global row when no legal entity has a row for the field', () => {
    const { form, query, pick } = setup({
      mode: 'new',
      pivotRows: PIVOT_ROWS,
      legalEntityRows: [],
      globalRows: [GLOBAL_ROW],
    });

    pick('field-1');

    expect(query.mock.calls[2][0]).toMatchObject({
      query: getTemplateFieldsQuery,
      variables: { query: { where: { extractionFieldId: { eq: 'field-1' } } } },
    });
    expect(form.isRequired().value()).toBe(true);
    expect(form.context().value()).toBe('G');
    expect(form.admittedValues().value()).toEqual(['G1']);
  });

  it('goes straight to the global row when the supplier has no legal entity', () => {
    const { form, pick, documentsQueried } = setup({
      mode: 'new',
      pivotRows: [],
      globalRows: [GLOBAL_ROW],
    });

    pick('field-1');

    expect(documentsQueried()).not.toContain(getLegalEntityFieldsQuery);
    expect(form.context().value()).toBe('G');
  });

  it('resets to the defaults when the next picked field has no row above', () => {
    const { form, pick } = setup({
      mode: 'new',
      pivotRows: PIVOT_ROWS,
      legalEntityRows: [LEGAL_ENTITY_ROW],
      globalRows: [GLOBAL_ROW],
    });

    pick('field-1');
    pick('field-2');

    expect(form.isRequired().value()).toBe(false);
    expect(form.context().value()).toBe('');
    expect(form.admittedValues().value()).toEqual([]);
  });

  it('keeps the defaults when no row exists above', () => {
    const { form, pick } = setup({ mode: 'new', pivotRows: PIVOT_ROWS });

    pick('field-1');

    expect(form.isRequired().value()).toBe(false);
    expect(form.context().value()).toBe('');
    expect(form.admittedValues().value()).toEqual([]);
  });

  it('saves the prefilled values under the supplier, with no link to the row above', async () => {
    const { component, emitted, pick } = setup({
      mode: 'new',
      pivotRows: PIVOT_ROWS,
      legalEntityRows: [LEGAL_ENTITY_ROW],
    });

    pick('field-1');
    component.submit();
    await Promise.resolve();

    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toMatchObject({
      businessPartnerId: 'partner-1',
      extractionFieldId: 'field-1',
      context: 'L',
      admittedValues: ['L1', 'L2'],
    });
    expect(emitted[0]).not.toHaveProperty('legalEntityId');
    expect(emitted[0].id).not.toBe('le-row-1');
  });

  it('never queries in edit mode and keeps the stored values', () => {
    const { form, query } = setup({
      mode: 'edit',
      pivotRows: PIVOT_ROWS,
      legalEntityRows: [LEGAL_ENTITY_ROW],
      globalRows: [GLOBAL_ROW],
    });

    expect(query).not.toHaveBeenCalled();
    expect(form.context().value()).toBe('own');
    expect(form.admittedValues().value()).toEqual(['own-value']);
  });
});
