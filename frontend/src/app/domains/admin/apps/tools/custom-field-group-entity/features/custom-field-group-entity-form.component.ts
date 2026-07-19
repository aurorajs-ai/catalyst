/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type ToolsCustomFieldGroupEntity } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-custom-field-group-entity-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
  ],
  providers: [provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <form
        id="custom-field-group-entity-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="entityType"
          >
            {{ t('tools.custom-field-group-entity.EntityType') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="entityType"
            aria-required="true"
            [formField]="signalForm.entityType"
            hlmInput
          />
          @for (error of signalForm.entityType().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class CustomFieldGroupEntityFormComponent {
  // inputs
  readonly initial = input<ToolsCustomFieldGroupEntity | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<ToolsCustomFieldGroupEntity>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    groupId: string | null;
    entityType: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      groupId: init?.groupId ?? null,
      entityType: init?.entityType ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.entityType);
    maxLength(path.entityType, 128);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ToolsCustomFieldGroupEntity);
    });
  }
}
