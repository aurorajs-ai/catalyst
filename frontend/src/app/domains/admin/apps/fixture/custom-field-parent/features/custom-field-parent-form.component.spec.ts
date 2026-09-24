import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  CustomFieldCatalogService,
  type CustomFieldCatalog,
  type CustomFieldCatalogDefinition,
} from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type FixtureCustomFieldParent } from '@src/src/app/aurora.types';
import { Subject } from 'rxjs';
import { CustomFieldParentFormComponent } from './custom-field-parent-form.component';

/**
 * Characterization suite for the generated host's `customFieldValues`
 * `linkedSignal` (migrate-custom-field-capture-to-signal-forms, D1-D5). No
 * other spec exercises this component's own merge/reseed logic end to end —
 * `custom-field-capture-form.component.spec.ts` only covers the
 * presentational child, and `merge-custom-field-capture-model.spec.ts` only
 * covers the pure helper it calls.
 *
 * `CustomFieldCatalogService.fetch` is stubbed with a `Subject` so the
 * catalog can be made to arrive (or re-arrive) at an arbitrary point in the
 * test, independent of when `initial`/`mode` are bound.
 */
describe('CustomFieldParentFormComponent — customFieldValues linkedSignal (Signal Forms)', () => {
  let fixture: ComponentFixture<CustomFieldParentFormComponent>;
  let component: CustomFieldParentFormComponent;
  let catalog$: Subject<CustomFieldCatalog>;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function setField(getFieldTree: () => any, value: unknown): void {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    getFieldTree()().value.set(value);
  }

  function textDefinition(
    id: string,
    overrides: Partial<CustomFieldCatalogDefinition> = {},
  ): CustomFieldCatalogDefinition {
    return {
      definitionId: id,
      rowId: 1,
      key: id,
      type: 'text',
      label: 'Nickname',
      required: false,
      searchable: false,
      filterable: false,
      ...overrides,
    };
  }

  function catalogWith(...definitions: CustomFieldCatalogDefinition[]): CustomFieldCatalog {
    return { groups: [{ groupId: 'g1', rowId: 1, label: 'General', definitions }] };
  }

  function parentEntity(
    overrides: Partial<FixtureCustomFieldParent> = {},
  ): FixtureCustomFieldParent {
    return {
      id: 'parent-1',
      code: 'PARENT-1',
      name: 'Parent One',
      customFieldValues: [],
      ...overrides,
    } as unknown as FixtureCustomFieldParent;
  }

  beforeEach(() => {
    catalog$ = new Subject<CustomFieldCatalog>();
    TestBed.configureTestingModule({
      imports: [
        CustomFieldParentFormComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en', 'es'] },
        }),
      ],
      providers: [
        { provide: CustomFieldCatalogService, useValue: { fetch: () => catalog$.asObservable() } },
      ],
    });
    fixture = TestBed.createComponent(CustomFieldParentFormComponent);
    component = fixture.componentInstance;
  });

  it('(a) a re-arriving catalog (same `initial`) merges: typed static AND custom values survive', () => {
    fixture.componentRef.setInput('mode', 'new');
    fixture.detectChanges();

    catalog$.next(catalogWith(textDefinition('text-1')));
    fixture.detectChanges();

    setField(() => component.signalForm.code, 'PARENT-TYPED');
    setField(() => component.signalForm.name, 'Typed Name');
    setField(() => component.signalForm.customFieldValues['text-1'], 'hello');

    // The catalog re-arrives (e.g. a background refresh of the same entity type). `initial`
    // is untouched (still null), so the linkedSignal must take the MERGE branch — not a full
    // reseed that would wipe the values just typed.
    catalog$.next(catalogWith(textDefinition('text-1', { label: 'Nickname (updated)' })));
    fixture.detectChanges();

    expect(component.signalForm.code().value()).toBe('PARENT-TYPED');
    expect(component.signalForm.name().value()).toBe('Typed Name');
    expect(component.signalForm.customFieldValues['text-1']().value()).toBe('hello');
  });

  it('(b) a late-arriving definition seeds its PERSISTED value, and an untouched save omits it', async () => {
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput(
      'initial',
      parentEntity({
        customFieldValues: [
          {
            id: 'cfv-1',
            customFieldParentId: 'parent-1',
            definitionId: 'text-1',
            valueText: 'existing-value',
          },
        ],
      } as unknown as Partial<FixtureCustomFieldParent>),
    );
    fixture.detectChanges();

    // The catalog arrives AFTER `initial` is already bound.
    catalog$.next(catalogWith(textDefinition('text-1')));
    fixture.detectChanges();

    expect(component.signalForm.customFieldValues['text-1']().value()).toBe('existing-value');

    const emitted: FixtureCustomFieldParent[] = [];
    component.save.subscribe((value) => emitted.push(value));
    component.submit();
    await Promise.resolve();

    expect(emitted).toHaveLength(1);
    const payload = emitted[0] as unknown as {
      customFieldValues?: ReadonlyArray<{ definitionId: string }>;
    };
    // An empty array, not an absent key: the host still sends the section, it just has no
    // changed value in it.
    expect(payload.customFieldValues).toEqual([]);
  });

  it('(c) a new `initial` (different entity) triggers a full reseed of static and custom values', () => {
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput(
      'initial',
      parentEntity({
        id: 'parent-1',
        code: 'PARENT-1',
        name: 'Parent One',
        customFieldValues: [
          {
            id: 'cfv-1',
            customFieldParentId: 'parent-1',
            definitionId: 'text-1',
            valueText: 'entity1-value',
          },
        ],
      } as unknown as Partial<FixtureCustomFieldParent>),
    );
    fixture.detectChanges();
    catalog$.next(catalogWith(textDefinition('text-1')));
    fixture.detectChanges();

    setField(() => component.signalForm.code, 'CHANGED');
    setField(() => component.signalForm.customFieldValues['text-1'], 'changed-value');

    const entity2 = parentEntity({
      id: 'parent-2',
      code: 'PARENT-2',
      name: 'Parent Two',
      customFieldValues: [
        {
          id: 'cfv-2',
          customFieldParentId: 'parent-2',
          definitionId: 'text-1',
          valueText: 'entity2-value',
        },
      ],
    } as unknown as Partial<FixtureCustomFieldParent>);
    fixture.componentRef.setInput('initial', entity2);
    fixture.detectChanges();

    expect(component.signalForm.code().value()).toBe('PARENT-2');
    expect(component.signalForm.name().value()).toBe('Parent Two');
    expect(component.signalForm.customFieldValues['text-1']().value()).toBe('entity2-value');
  });

  it('(d) editing a custom value then reverting it keeps the form dirty, and the save payload omits it', async () => {
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput(
      'initial',
      parentEntity({
        customFieldValues: [
          {
            id: 'cfv-1',
            customFieldParentId: 'parent-1',
            definitionId: 'text-1',
            valueText: 'original-value',
          },
        ],
      } as unknown as Partial<FixtureCustomFieldParent>),
    );
    fixture.detectChanges();
    catalog$.next(catalogWith(textDefinition('text-1')));
    fixture.detectChanges();

    expect(component.signalForm().dirty()).toBe(false);

    // `FieldState.value.set()` (via `setField`) writes the model WITHOUT going through the
    // control-value binding that marks a field dirty — real typing does, so this drives the
    // rendered `<input>` instead, exactly like a user editing the field.
    const input = (fixture.nativeElement as HTMLElement).querySelector(
      '#text-1',
    ) as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(input.value).toBe('original-value');

    input.value = 'temp-value';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(component.signalForm().dirty()).toBe(true);

    // D5: `dirty` is a touched flag, not a value-equality check — reverting the value must
    // NOT clear it.
    input.value = 'original-value';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(component.signalForm().dirty()).toBe(true);

    const emitted: FixtureCustomFieldParent[] = [];
    component.save.subscribe((value) => emitted.push(value));
    component.submit();
    await Promise.resolve();

    expect(emitted).toHaveLength(1);
    const payload = emitted[0] as unknown as {
      customFieldValues?: ReadonlyArray<{ definitionId: string }>;
    };
    // An empty array, not an absent key: the host still sends the section, it just has no
    // changed value in it.
    expect(payload.customFieldValues).toEqual([]);
  });
});
