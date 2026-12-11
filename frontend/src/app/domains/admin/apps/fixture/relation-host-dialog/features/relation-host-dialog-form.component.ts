/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import {
  AsyncMultipleSearchSelect,
  AsyncSearchSelect,
  expandDisplayFieldTemplate,
  GridSelectElement,
  itemLabelOf,
  MultipleSearchSelect,
  SearchSelect,
  ToOptionsPipe,
  ValidationMessagePipe,
  type DataTableColumnDef,
  type DataTableData,
  type ServerTableState,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import {
  type FixtureLargeCatalogItem,
  type FixtureRelationHostDialog,
  type FixtureSmallCatalogItem,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-relation-host-dialog-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
    SearchSelect,
    MultipleSearchSelect,
    AsyncSearchSelect,
    AsyncMultipleSearchSelect,
    GridSelectElement,
    ToOptionsPipe,
  ],
  providers: [provideTranslocoScope('fixture')],
  template: `
    <ng-container *transloco="let t; scope: 'fixture'">
      <form
        id="relation-host-dialog-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('fixture.relation-host-dialog.Code') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="code"
            aria-required="true"
            [formField]="signalForm.code"
            hlmInput
          />
          @for (error of signalForm.code().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('fixture.relation-host-dialog.SelectItemId') }}
          </label>
          <hlm-select
            [formField]="signalForm.selectItemId"
            [itemToString]="selectItemItemToString"
          >
            <hlm-select-trigger
              class="w-full"
              buttonId="selectItemId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of selectItemOptions(); track option.id) {
                <hlm-select-item [value]="option.id">
                  {{ option.code }} - {{ option.name }}
                </hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.selectItemId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('fixture.relation-host-dialog.SearchItemId') }}
          </label>
          <au-search-select
            [inputId]="'searchItemId'"
            [formField]="signalForm.searchItemId"
            [options]="searchItemOptions() | toOptions: '{code} - {name}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.searchItemId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('fixture.relation-host-dialog.AsyncItemId') }}
          </label>
          <au-async-search-select
            [inputId]="'asyncItemId'"
            [formField]="signalForm.asyncItemId"
            [options]="asyncItemOptions() | toOptions: '{code} - {name}'"
            [loading]="asyncItemLoading()"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
            (searchChange)="asyncItemSearch.emit($event)"
            (loadMore)="asyncItemLoadMore.emit()"
          />
          @for (error of signalForm.asyncItemId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('fixture.relation-host-dialog.GridItemId') }}
          </label>
          <au-grid-select-element
            [inputId]="'gridItemId'"
            [formField]="signalForm.gridItemId"
            [data]="gridItemData()"
            [loading]="gridItemLoading()"
            [columns]="gridItemColumns()"
            [selected]="initial()?.gridItem"
            [displayWith]="gridItemDisplayWith"
            [placeholder]="t('Select')"
            [dialogTitle]="t('fixture.relation-host-dialog.GridItemId')"
            [emptyMessage]="t('NoResults')"
            (stateChange)="gridItemStateChange.emit($event)"
            showClear
          />
          @for (error of signalForm.gridItemId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('fixture.relation-host-dialog.MultipleSelectItemIds') }}
          </label>
          <hlm-select-multiple
            [formField]="signalForm.multipleSelectItemIds"
            [itemToString]="multipleSelectItemItemToString"
          >
            <hlm-select-trigger
              class="w-full"
              buttonId="multipleSelectItemIds"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValues
                let-values
              >
                <hlm-select-values-content>
                  <span class="truncate">{{ multipleSelectItemItemToString(values[0]) }}</span>
                  @if (values.length > 1) {
                    <span class="shrink-0">(+{{ values.length - 1 }})</span>
                  }
                </hlm-select-values-content>
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of multipleSelectItemOptions(); track option.id) {
                <hlm-select-item [value]="option.id">
                  {{ option.code }} - {{ option.name }}
                </hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select-multiple>
          @for (error of signalForm.multipleSelectItemIds().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('fixture.relation-host-dialog.MultipleSearchItemIds') }}
          </label>
          <au-multiple-search-select
            [inputId]="'multipleSearchItemIds'"
            [formField]="signalForm.multipleSearchItemIds"
            [options]="multipleSearchItemOptions() | toOptions: '{code} - {name}'"
            [selected]="initial()?.multipleSearchItems | toOptions: '{code} - {name}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.multipleSearchItemIds().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('fixture.relation-host-dialog.AsyncMultipleItemIds') }}
          </label>
          <au-async-multiple-search-select
            [inputId]="'asyncMultipleItemIds'"
            [formField]="signalForm.asyncMultipleItemIds"
            [options]="asyncMultipleItemOptions() | toOptions: '{code} - {name}'"
            [selected]="initial()?.asyncMultipleItems | toOptions: '{code} - {name}'"
            [loading]="asyncMultipleItemLoading()"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
            (searchChange)="asyncMultipleItemSearch.emit($event)"
            (loadMore)="asyncMultipleItemLoadMore.emit()"
          />
          @for (error of signalForm.asyncMultipleItemIds().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class RelationHostDialogFormComponent {
  // inputs
  readonly initial = input<FixtureRelationHostDialog | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  // createOnly (add-create-only-property-semantics): distinct from `mode`,
  // which stays the ROUTE/presentation mode — it drives the verb and title
  // upstream (view-frame.eta, the detail shell's breadcrumb) and is
  // untouched by this input. `transportMode`, when bound, is the mode this
  // save actually travels as. The two diverge on an embedded-i18n
  // aggregate's "create the first translation of an EXISTING row" route
  // (`new/:id/:langId`): the route mode is 'new', but the row already
  // exists, so the save goes out as an update. Optional and always
  // declared (like `mode`) — falls back to `mode()` wherever the caller has
  // nothing different to report, which is every non-i18n or table-strategy
  // caller.
  readonly transportMode = input<'new' | 'edit'>();

  // outputs
  readonly save = output<FixtureRelationHostDialog>();
  readonly cancel = output<void>();
  readonly asyncItemSearch = output<string>();
  readonly asyncItemLoadMore = output<void>();
  readonly asyncMultipleItemSearch = output<string>();
  readonly asyncMultipleItemLoadMore = output<void>();
  readonly selectItemOptions = input<FixtureSmallCatalogItem[]>([]);
  readonly searchItemOptions = input<FixtureLargeCatalogItem[]>([]);
  readonly asyncItemOptions = input<FixtureLargeCatalogItem[]>([]);
  readonly asyncItemLoading = input<boolean>(false);
  readonly gridItemData = input<DataTableData<FixtureLargeCatalogItem>>({
    count: 0,
    total: 0,
    rows: [],
  });
  readonly gridItemLoading = input<boolean>(false);
  readonly gridItemColumns = input<DataTableColumnDef<FixtureLargeCatalogItem>[]>([]);
  readonly gridItemStateChange = output<ServerTableState>();
  protected readonly gridItemDisplayWith = (entity: FixtureLargeCatalogItem): string =>
    expandDisplayFieldTemplate('{code} - {name}', entity);
  readonly multipleSelectItemOptions = input<FixtureSmallCatalogItem[]>([]);
  readonly multipleSearchItemOptions = input<FixtureLargeCatalogItem[]>([]);
  readonly asyncMultipleItemOptions = input<FixtureLargeCatalogItem[]>([]);
  readonly asyncMultipleItemLoading = input<boolean>(false);

  protected readonly selectItemItemToString = itemLabelOf(
    this.selectItemOptions,
    '{code} - {name}',
  );
  protected readonly multipleSelectItemItemToString = itemLabelOf(
    this.multipleSelectItemOptions,
    '{code} - {name}',
  );

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    code: string;
    selectItemId: string | null;
    searchItemId: string | null;
    asyncItemId: string | null;
    gridItemId: string | null;
    multipleSelectItemIds: string[];
    multipleSearchItemIds: string[];
    asyncMultipleItemIds: string[];
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      code: init?.code ?? '',
      selectItemId: init?.selectItemId ?? null,
      searchItemId: init?.searchItemId ?? null,
      asyncItemId: init?.asyncItemId ?? null,
      gridItemId: init?.gridItemId ?? null,
      multipleSelectItemIds: (init?.multipleSelectItems ?? []).flatMap((item) =>
        item?.id ? [item.id] : [],
      ),
      multipleSearchItemIds: (init?.multipleSearchItems ?? []).flatMap((item) =>
        item?.id ? [item.id] : [],
      ),
      asyncMultipleItemIds: (init?.asyncMultipleItems ?? []).flatMap((item) =>
        item?.id ? [item.id] : [],
      ),
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.code);
    maxLength(path.code, 64);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as FixtureRelationHostDialog);
    });
  }
}
