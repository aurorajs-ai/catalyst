import '@angular/compiler';
import { Component, computed, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { applyEach, disabled, form } from '@angular/forms/signals';
import { TranslocoService } from '@jsverse/transloco';
import { of, type Observable } from 'rxjs';
import { CustomFieldCaptureForm } from './custom-field-capture-form.component';
import { buildCustomFieldCaptureModel } from './lib/build-custom-field-capture-model';
import { buildCustomFieldSubmission } from './lib/build-custom-field-submission';
import { customFieldCaptureEntrySchema } from './lib/custom-field-capture-entry-schema';
import type {
  CustomFieldCaptureDefinition,
  CustomFieldCaptureGroup,
  CustomFieldCaptureValue,
} from './lib/custom-field-capture-form.types';

/** Echoes the key so assertions don't depend on rendered i18n text — mirrors
 * validation-message.pipe.spec.ts's mock, extended for the encrypted control's
 * `| transloco` PIPE usage (design.md D5): unlike `ValidationMessagePipe`
 * (which calls `translocoService.translate()` directly), the built-in
 * `TranslocoPipe` also reads `config.reRenderOnLangChange`, subscribes to
 * `langChanges$`, and resolves its scope through `_loadDependencies`. */
class TranslocoServiceMock {
  readonly config = { reRenderOnLangChange: false };
  readonly langChanges$ = of('en');
  getActiveLang(): string {
    return 'en';
  }
  translate(key: string): string {
    return key;
  }
  _loadDependencies(): Observable<unknown> {
    return of({});
  }
}

interface HostModel {
  customFieldValues: Record<string, CustomFieldCaptureValue>;
}

/**
 * Minimal host for the presentational `CustomFieldCaptureForm` (design D1).
 * The host — not the component under test — owns the Signal Form: it builds
 * `customFieldValues` with `applyEach` + `customFieldCaptureEntrySchema`,
 * and a `disabled()` rule driven by its own signal, exactly like a generated
 * form/form-embed does. The component binds `[fields]` straight to
 * `signalForm.customFieldValues`.
 */
@Component({
  selector: 'au-test-host',
  imports: [CustomFieldCaptureForm],
  template: `
    <au-custom-field-capture-form
      [fields]="signalForm.customFieldValues"
      [groups]="groups()"
      [showGroupHeader]="showGroupHeader()"
    />
  `,
})
class TestHostComponent {
  readonly groups = signal<CustomFieldCaptureGroup[]>([]);
  readonly disabledSignal = signal(false);
  readonly showGroupHeader = signal(true);
  readonly model = signal<HostModel>({ customFieldValues: {} });

  private readonly definitionsById = computed<ReadonlyMap<string, CustomFieldCaptureDefinition>>(
    () =>
      new Map(
        this.groups()
          .flatMap((group) => group.definitions)
          .map((d) => [d.definitionId, d]),
      ),
  );

  // add-encrypted-custom-field-type, design.md D6: empty in every test here — none of them
  // seed a persisted row, so this signal leaves the ordinary required rule unaffected. The
  // dedicated encrypted-required tests below set it explicitly via `setGroups`' overrides.
  readonly persistedDefinitionIds = signal<ReadonlySet<string>>(new Set());

  readonly signalForm = form(this.model, (path) => {
    applyEach(
      path.customFieldValues,
      customFieldCaptureEntrySchema(this.definitionsById, this.persistedDefinitionIds),
    );
    disabled(path.customFieldValues, { when: () => this.disabledSignal() });
  });
}

describe('CustomFieldCaptureForm (presentational, D1)', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  /** Seeds the model with the type's empty default for every definition
   * (mirrors `buildCustomFieldCaptureModel`, which the generated host calls
   * in production), then overlays `overrides` — the already-persisted values
   * a test wants to start from. */
  function setGroups(
    groups: CustomFieldCaptureGroup[],
    overrides: Record<string, CustomFieldCaptureValue> = {},
  ): void {
    host.groups.set(groups);
    const definitions = groups.flatMap((group) => group.definitions);
    const seed = buildCustomFieldCaptureModel(definitions, []);
    host.model.set({ customFieldValues: { ...seed, ...overrides } });
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [{ provide: TranslocoService, useClass: TranslocoServiceMock }],
    });
    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
  });

  it('renders one section per group with its label', () => {
    setGroups([
      {
        groupId: 'g1',
        rowId: 1,
        label: 'Shipping details',
        definitions: [
          { definitionId: 'd1', rowId: 1, type: 'text', label: 'Nickname', required: false },
        ],
      },
    ]);

    const sectionHeadings = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('h3'),
    ).map((el) => el.textContent?.trim());

    expect(sectionHeadings).toEqual(['Shipping details']);
  });

  // design D7: the component binds the D6 class resolvers instead of the literal default
  // classes, renders a group's icon as an <img>, and gains showGroupHeader (default true).
  describe('layout classes, icon and showGroupHeader (design D7)', () => {
    it("merges a definition's classes into its field wrapper (md:col-span-4 replaces the md default, keeps col-span-12)", () => {
      setGroups([
        {
          groupId: 'g1',
          rowId: 1,
          label: 'General',
          definitions: [
            {
              definitionId: 'd1',
              rowId: 1,
              type: 'text',
              label: 'Nickname',
              required: false,
              classes: 'md:col-span-4',
            },
          ],
        },
      ]);

      const field = (fixture.nativeElement as HTMLElement).querySelector('hlm-field');
      expect(field?.className).toContain('md:col-span-4');
      expect(field?.className).toContain('col-span-12');
      expect(field?.className).not.toContain('md:col-span-12');
    });

    it("merges a group's headerClasses into its section header (text-base replaces the default text-sm)", () => {
      setGroups([
        {
          groupId: 'g1',
          rowId: 1,
          label: 'General',
          headerClasses: 'text-base',
          definitions: [
            { definitionId: 'd1', rowId: 1, type: 'text', label: 'Nickname', required: false },
          ],
        },
      ]);

      const heading = (fixture.nativeElement as HTMLElement).querySelector('h3');
      expect(heading?.className).toContain('text-base');
      expect(heading?.className).not.toContain('text-sm');
      expect(heading?.className).toContain('border-b');
    });

    it('a group with icon renders an <img> with that URL and empty alt before its label', () => {
      setGroups([
        {
          groupId: 'g1',
          rowId: 1,
          label: 'General',
          icon: 'https://example.com/icon.svg',
          definitions: [
            { definitionId: 'd1', rowId: 1, type: 'text', label: 'Nickname', required: false },
          ],
        },
      ]);

      const heading = (fixture.nativeElement as HTMLElement).querySelector('h3');
      const img = heading?.querySelector('img');
      expect(img).not.toBeNull();
      expect(img?.getAttribute('src')).toBe('https://example.com/icon.svg');
      expect(img?.getAttribute('alt')).toBe('');
      // the image precedes the label — first element child of the heading, not appended after.
      expect(heading?.firstElementChild).toBe(img);
    });

    it('a group without icon renders no image', () => {
      setGroups([
        {
          groupId: 'g1',
          rowId: 1,
          label: 'General',
          definitions: [
            { definitionId: 'd1', rowId: 1, type: 'text', label: 'Nickname', required: false },
          ],
        },
      ]);

      const img = (fixture.nativeElement as HTMLElement).querySelector('h3 img');
      expect(img).toBeNull();
    });

    it('showGroupHeader: false renders no section header', () => {
      host.showGroupHeader.set(false);
      setGroups([
        {
          groupId: 'g1',
          rowId: 1,
          label: 'General',
          definitions: [
            { definitionId: 'd1', rowId: 1, type: 'text', label: 'Nickname', required: false },
          ],
        },
      ]);

      const heading = (fixture.nativeElement as HTMLElement).querySelector('h3');
      expect(heading).toBeNull();
    });
  });

  it("renders a required field's error under its control, and the host form is invalid", () => {
    setGroups([
      {
        groupId: 'g1',
        rowId: 1,
        label: 'General',
        definitions: [
          { definitionId: 'd1', rowId: 1, type: 'text', label: 'Nickname', required: true },
        ],
      },
    ]);

    const field = (fixture.nativeElement as HTMLElement).querySelector('hlm-field');
    const errorEl = field?.querySelector('hlm-field-error');
    expect(errorEl).not.toBeNull();
    expect(host.signalForm().invalid()).toBe(true);
  });

  it('typing into a text control updates the host model and the host form becomes dirty', () => {
    setGroups([
      {
        groupId: 'g1',
        rowId: 1,
        label: 'General',
        definitions: [
          { definitionId: 'd1', rowId: 1, type: 'text', label: 'Nickname', required: false },
        ],
      },
    ]);
    expect(host.signalForm().dirty()).toBe(false);

    const input = (fixture.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
    input.value = 'Alice';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(host.model().customFieldValues['d1']).toBe('Alice');
    expect(host.signalForm().dirty()).toBe(true);
  });

  it('clearing a number control writes null into the host model', () => {
    setGroups(
      [
        {
          groupId: 'g1',
          rowId: 1,
          label: 'General',
          definitions: [
            { definitionId: 'd1', rowId: 1, type: 'number', label: 'Amount', required: false },
          ],
        },
      ],
      { d1: 5 },
    );

    const input = (fixture.nativeElement as HTMLElement).querySelector(
      'input[type="number"]',
    ) as HTMLInputElement;
    input.value = '';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(host.model().customFieldValues['d1']).toBeNull();
  });

  it('a required boolean left at false makes the host form valid (answered, not missing)', () => {
    setGroups([
      {
        groupId: 'g1',
        rowId: 1,
        label: 'General',
        definitions: [
          { definitionId: 'd1', rowId: 1, type: 'boolean', label: 'Consent', required: true },
        ],
      },
    ]);

    expect(host.signalForm().invalid()).toBe(false);
  });

  it('an invalid select option makes the host form invalid', () => {
    setGroups(
      [
        {
          groupId: 'g1',
          rowId: 1,
          label: 'General',
          definitions: [
            {
              definitionId: 'd1',
              rowId: 1,
              type: 'select',
              label: 'Channel',
              required: false,
              options: [{ id: 'opt-1', label: 'Email' }],
            },
          ],
        },
      ],
      { d1: 'opt-9' },
    );

    expect(host.signalForm().invalid()).toBe(true);
  });

  it('with the subtree disabled, an empty required custom field leaves the host form valid and not dirty', () => {
    setGroups([
      {
        groupId: 'g1',
        rowId: 1,
        label: 'General',
        definitions: [
          { definitionId: 'd1', rowId: 1, type: 'text', label: 'Nickname', required: true },
        ],
      },
    ]);
    expect(host.signalForm().invalid()).toBe(true);

    // Type first, so the host form is genuinely dirty from real interaction before it is
    // disabled — otherwise "not dirty" would hold trivially (the form starts non-dirty).
    const input = (fixture.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
    input.value = 'Alice';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(host.signalForm().dirty()).toBe(true);

    host.disabledSignal.set(true);
    fixture.detectChanges();

    expect(host.signalForm().invalid()).toBe(false);
    expect(host.signalForm().dirty()).toBe(false);
  });

  // add-encrypted-custom-field-type, design.md D5: a write-only masked input, never seeded —
  // the API never returns the stored value, so the control always starts empty.
  describe('encrypted control (design.md D5)', () => {
    it('renders aurora-password-input with no generate button, starting empty', () => {
      setGroups([
        {
          groupId: 'g1',
          rowId: 1,
          label: 'General',
          definitions: [
            {
              definitionId: 'enc-1',
              rowId: 1,
              type: 'encrypted',
              label: 'API token',
              required: false,
            },
          ],
        },
      ]);

      const passwordInput = (fixture.nativeElement as HTMLElement).querySelector(
        'aurora-password-input',
      );
      expect(passwordInput).not.toBeNull();
      expect(passwordInput?.querySelector('[data-testid="generate-password"]')).toBeNull();
      const input = passwordInput?.querySelector('input') as HTMLInputElement | null;
      expect(input?.value ?? '').toBe('');
    });

    it('typing into the encrypted control writes the plaintext into the host record', () => {
      setGroups([
        {
          groupId: 'g1',
          rowId: 1,
          label: 'General',
          definitions: [
            {
              definitionId: 'enc-1',
              rowId: 1,
              type: 'encrypted',
              label: 'API token',
              required: false,
            },
          ],
        },
      ]);

      const input = (fixture.nativeElement as HTMLElement).querySelector(
        'aurora-password-input input',
      ) as HTMLInputElement;
      input.value = 's3cr3t-Pa55';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(host.model().customFieldValues['enc-1']).toBe('s3cr3t-Pa55');
    });

    it('typing then clearing the encrypted control back to empty emits nothing in the submission', () => {
      const definitions: CustomFieldCaptureDefinition[] = [
        { definitionId: 'enc-1', rowId: 1, type: 'encrypted', label: 'API token', required: false },
      ];
      setGroups([{ groupId: 'g1', rowId: 1, label: 'General', definitions }]);
      const seed = buildCustomFieldCaptureModel(definitions, []);

      const input = (fixture.nativeElement as HTMLElement).querySelector(
        'aurora-password-input input',
      ) as HTMLInputElement;
      input.value = 's3cr3t-Pa55';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(host.model().customFieldValues['enc-1']).toBe('s3cr3t-Pa55');

      input.value = '';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      const submission = buildCustomFieldSubmission(
        definitions,
        host.model().customFieldValues,
        seed,
      );
      expect(submission).toEqual([]);
    });

    it('a required encrypted definition with its id in the persisted set does not block the host form', () => {
      const groups: CustomFieldCaptureGroup[] = [
        {
          groupId: 'g1',
          rowId: 1,
          label: 'General',
          definitions: [
            {
              definitionId: 'enc-1',
              rowId: 1,
              type: 'encrypted',
              label: 'API token',
              required: true,
            },
          ],
        },
      ];
      host.persistedDefinitionIds.set(new Set(['enc-1']));
      setGroups(groups);

      expect(host.signalForm().invalid()).toBe(false);
    });

    it('a required encrypted definition with no persisted row and an empty input blocks the host form', () => {
      setGroups([
        {
          groupId: 'g1',
          rowId: 1,
          label: 'General',
          definitions: [
            {
              definitionId: 'enc-1',
              rowId: 1,
              type: 'encrypted',
              label: 'API token',
              required: true,
            },
          ],
        },
      ]);

      expect(host.signalForm().invalid()).toBe(true);
    });
  });
});
