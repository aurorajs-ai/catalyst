/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideNfc } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BillerCustomer,
  type BillerDevice,
  type BillerTariff,
} from '@src/src/app/aurora.types';
import { DEVICE_DETAIL_CONFIG } from '../data-access/device.detail-config';
import { DEVICE_LIST_CONFIG } from '../data-access/device.list-config';
import { DeviceFormComponent } from './device-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    DeviceFormComponent,
  ],
  providers: [provideIcons({ lucideNfc }), provideTranslocoScope('biller')],
  template: `
    <ng-container *transloco="let t; scope: 'biller'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideNfc"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }} {{ t('biller.device.Device') }}
          </h1>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <button
            hlmBtn
            variant="outline"
            size="sm"
            (click)="onCancel()"
          >
            {{ t('Cancel') }}
          </button>
          <button
            type="submit"
            [disabled]="
              form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
            "
            hlmBtn
            size="sm"
            form="device-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('biller.device.DeviceDetails') }}</h3>
            <p hlmCardDescription>{{ t('biller.device.DeviceDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <au-device-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [customerOptions]="customerOptions()"
              [tariffOptions]="tariffOptions()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class DeviceDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<BillerDevice>({
    listConfig: DEVICE_LIST_CONFIG,
    detailConfig: DEVICE_DETAIL_CONFIG,
  });

  readonly customerOptions = signal<BillerCustomer[]>([]);
  readonly tariffOptions = signal<BillerTariff[]>([]);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.Devices', link: '/biller/device' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: BillerDevice | null;
          customerOptions?: BillerCustomer[];
          tariffOptions?: BillerTariff[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.customerOptions.set(data?.customerOptions ?? []);
    this.tariffOptions.set(data?.tariffOptions ?? []);
  }

  async onSave(value: BillerDevice): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/biller/device']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/biller/device']);
  }
}
