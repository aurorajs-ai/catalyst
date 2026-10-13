import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type ProductionPlanningProductionOrderPosition } from '@src/src/app/aurora.types';
import { ProductionOrderPositionFormEmbedComponent } from './production-order-position-form-embed.component';

/**
 * Resource-assignment selectors (roomIds / equipments) added on top of the
 * generated form. Template is NOT rendered (no `detectChanges`), following
 * `o-auth/scope/features/scope-form.component.spec.ts` — only the model and
 * `submit()` are exercised, so the lazy transloco scope loader never fires.
 */
describe('ProductionOrderPositionFormEmbedComponent (resource-assignment selectors)', () => {
  let fixture: ComponentFixture<ProductionOrderPositionFormEmbedComponent>;
  let component: ProductionOrderPositionFormEmbedComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        ProductionOrderPositionFormEmbedComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });
    fixture = TestBed.createComponent(ProductionOrderPositionFormEmbedComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('mode', 'new');
    fixture.componentRef.setInput('parentValue', 'header-1');
  });

  it('hydrates roomIds and equipmentSelectionKeys from a persisted position in edit mode, including two entries of the same equipment with different formats', () => {
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('initial', {
      id: 'position-1',
      roomIds: ['room-1', 'room-2'],
      equipments: [
        {
          equipmentId: 'equipment-1',
          equipmentName: 'Sieve',
          equipmentFormatId: 'format-fine',
          equipmentFormatName: 'Fine mesh',
          equipmentProcesses: [],
        },
        {
          equipmentId: 'equipment-1',
          equipmentName: 'Sieve',
          equipmentFormatId: 'format-coarse',
          equipmentFormatName: 'Coarse mesh',
          equipmentProcesses: [],
        },
      ],
    } as unknown as ProductionPlanningProductionOrderPosition);

    expect(component.signalForm.roomIds().value()).toEqual(['room-1', 'room-2']);
    expect(component.signalForm.equipmentSelectionKeys().value()).toEqual([
      'equipment-1:format-fine',
      'equipment-1:format-coarse',
    ]);
  });

  it('save payload composes equipments from the selection and never carries the equipmentSelectionKeys key', () => {
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('initial', {
      id: 'position-1',
      roomIds: ['room-1'],
      equipments: [],
    } as unknown as ProductionPlanningProductionOrderPosition);
    fixture.componentRef.setInput('equipmentOptions', [
      {
        id: 'equipment-1',
        name: 'Sieve',
        type: 'STATIONARY',
        roomId: 'room-1',
        equipmentFormats: [],
        processes: [
          {
            id: 'process-1',
            name: 'Sieving',
            rowId: 1,
            isWeightRequired: false,
            isEquipmentRequired: true,
          },
        ],
      },
    ]);

    // Simulate the user having picked the combination through the selector — the
    // effect/computed wiring is exercised separately; here only the submit contract matters.
    component.signalForm.equipmentSelectionKeys().value.set(['equipment-1:']);

    const saved: ProductionPlanningProductionOrderPosition[] = [];
    component.save.subscribe((value) => saved.push(value));
    component.submit();

    expect(saved).toHaveLength(1);
    expect(saved[0]).not.toHaveProperty('equipmentSelectionKeys');
    expect(saved[0].equipments).toEqual([
      {
        equipmentId: 'equipment-1',
        equipmentName: 'Sieve',
        equipmentFormatId: null,
        equipmentFormatName: null,
        equipmentProcesses: [
          {
            id: 'process-1',
            name: 'Sieving',
            rowId: 1,
            isWeightRequired: false,
            isEquipmentRequired: true,
          },
        ],
      },
    ]);
  });

  it('emits an empty equipments snapshot when no combination is selected', () => {
    const saved: ProductionPlanningProductionOrderPosition[] = [];
    component.save.subscribe((value) => saved.push(value));
    component.submit();

    expect(saved).toHaveLength(1);
    expect(saved[0].equipments).toEqual([]);
  });

  it('hydrates accountIds from initial.accounts in edit mode', () => {
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('initial', {
      id: 'position-1',
      accounts: [{ id: 'account-1' }, { id: 'account-2' }],
    } as unknown as ProductionPlanningProductionOrderPosition);

    expect(component.signalForm.accountIds().value()).toEqual(['account-1', 'account-2']);
  });

  it('save payload contains accountIds when the operator catalog is available and never carries equipmentSelectionKeys', () => {
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('initial', {
      id: 'position-1',
      accounts: [{ id: 'account-1' }],
    } as unknown as ProductionPlanningProductionOrderPosition);
    // Catalog present -> the selector is rendered and the field is representable.
    fixture.componentRef.setInput('operatorOptions', [{ value: 'account-1', label: 'Op One' }]);

    const saved: ProductionPlanningProductionOrderPosition[] = [];
    component.save.subscribe((value) => saved.push(value));
    component.submit();

    expect(saved).toHaveLength(1);
    expect(saved[0]).toHaveProperty('accountIds', ['account-1']);
    expect(saved[0]).not.toHaveProperty('equipmentSelectionKeys');
  });

  it('omits accountIds from the save payload when the operator catalog is empty (edit mode) — the pivot is left untouched', () => {
    // Mirrors the real dialog opening: `initial` (with a persisted operator selection) arrives
    // synchronously, but `operatorOptions` stays at its `input([])` default — either because the
    // catalog is global and loaded once by the owning list and hasn't resolved yet, or because
    // `productionPlanning.operatorAccount.roleId` is missing/inactive and the backend always returns
    // `[]` (tasks.md 6.5). Either way the selector is not rendered (`operatorOptions().length > 0`
    // template gate), so the user could not have touched `accountIds` in this submission, and the
    // guard must omit the key rather than resend it — "absent field = do not touch the pivot".
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('initial', {
      id: 'position-1',
      accounts: [{ id: 'account-1' }],
    } as unknown as ProductionPlanningProductionOrderPosition);

    TestBed.tick();

    // D5: no invalidation effect prunes the model — the hydrated selection survives in the form.
    expect(component.signalForm.accountIds().value()).toEqual(['account-1']);

    const saved: ProductionPlanningProductionOrderPosition[] = [];
    component.save.subscribe((value) => saved.push(value));
    component.submit();

    expect(saved).toHaveLength(1);
    expect(saved[0]).not.toHaveProperty('accountIds');
  });

  it('create mode: omits accountIds from the save payload when there is no selection, even with a non-empty catalog', () => {
    fixture.componentRef.setInput('operatorOptions', [{ value: 'account-1', label: 'Op One' }]);

    const saved: ProductionPlanningProductionOrderPosition[] = [];
    component.save.subscribe((value) => saved.push(value));
    component.submit();

    expect(saved).toHaveLength(1);
    expect(saved[0]).not.toHaveProperty('accountIds');
  });

  it('create mode: includes accountIds in the save payload when there is a selection', () => {
    fixture.componentRef.setInput('operatorOptions', [{ value: 'account-1', label: 'Op One' }]);
    component.signalForm.accountIds().value.set(['account-1']);

    const saved: ProductionPlanningProductionOrderPosition[] = [];
    component.save.subscribe((value) => saved.push(value));
    component.submit();

    expect(saved).toHaveLength(1);
    expect(saved[0]).toHaveProperty('accountIds', ['account-1']);
  });

  it('preserves a persisted equipment selection through the async room/equipment catalog load (data-loss race)', () => {
    // Mirrors the real dialog opening: `initial` (with a persisted selection) arrives
    // synchronously, but `equipmentOptions` only arrives once useGraphqlGet's fetch resolves
    // (list.component.ts loadDialogOptions()). Nothing sets `equipmentOptions` yet here — it
    // stays at its `input([])` default, exactly like the pre-fetch instant.
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('initial', {
      id: 'position-1',
      roomIds: ['room-1'],
      equipments: [
        {
          equipmentId: 'equipment-1',
          equipmentName: 'Sieve',
          equipmentFormatId: 'format-fine',
          equipmentFormatName: 'Fine mesh',
          equipmentProcesses: [],
        },
      ],
    } as unknown as ProductionPlanningProductionOrderPosition);

    // Flush the constructor's invalidation effect (Angular 22 zoneless scheduler) with the
    // catalog still unloaded.
    TestBed.tick();

    expect(component.signalForm.equipmentSelectionKeys().value()).toEqual([
      'equipment-1:format-fine',
    ]);

    // The fetch now resolves and the owning list passes the loaded catalog down.
    fixture.componentRef.setInput('equipmentOptions', [
      {
        id: 'equipment-1',
        name: 'Sieve',
        type: 'STATIONARY',
        roomId: 'room-1',
        equipmentFormats: [{ id: 'format-fine', name: 'Fine mesh' }],
        processes: [],
      },
    ]);
    TestBed.tick();

    expect(component.signalForm.equipmentSelectionKeys().value()).toEqual([
      'equipment-1:format-fine',
    ]);
  });
});
