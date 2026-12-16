/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import { DatePipe, JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideHistory } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { type AuditingDataChange } from '@src/src/app/aurora.types';

@Component({
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmCardImports, DatePipe, JsonPipe],
  providers: [provideIcons({ lucideHistory }), provideTranslocoScope('auditing')],
  template: `
    <ng-container *transloco="let t; scope: 'auditing'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div
          class="mb-2 flex items-center justify-between"
          data-tour="auditing.data-change.header"
        >
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideHistory"
              class="text-[1em]"
            />
            {{ t('auditing.data-change.DataChange') }}
          </h1>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <button
            hlmBtn
            variant="outline"
            size="sm"
            data-tour="auditing.data-change.back"
            (click)="onBack()"
          >
            {{ t('Back') }}
          </button>
        </div>

        <!-- Record card -->
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('auditing.data-change.DataChangeDetails') }}</h3>
          </div>
          <div hlmCardContent>
            <dl class="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">{{ t('auditing.data-change.Event') }}</dt>
                <dd class="mt-1 text-sm break-words">
                  {{ item()?.event ? t('auditing.data-change.Event.' + item()?.event) : '' }}
                </dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.data-change.ModelPath') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.modelPath }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.data-change.ModelName') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.modelName }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.data-change.AuditableId') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.auditableId }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.data-change.OldValue') }}
                </dt>
                <dd class="mt-1">
                  <pre class="bg-muted overflow-x-auto rounded-md p-2 text-xs">{{
                    item()?.oldValue | json
                  }}</pre>
                </dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.data-change.NewValue') }}
                </dt>
                <dd class="mt-1">
                  <pre class="bg-muted overflow-x-auto rounded-md p-2 text-xs">{{
                    item()?.newValue | json
                  }}</pre>
                </dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.data-change.ActorKind') }}
                </dt>
                <dd class="mt-1 text-sm break-words">
                  {{
                    item()?.actorKind
                      ? t('auditing.data-change.ActorKind.' + item()?.actorKind)
                      : ''
                  }}
                </dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.data-change.ActorId') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.actorId }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.data-change.ImpersonatedBy') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.impersonatedBy }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.data-change.TenantIds') }}
                </dt>
                <dd class="mt-1">
                  <pre class="bg-muted overflow-x-auto rounded-md p-2 text-xs">{{
                    item()?.tenantIds | json
                  }}</pre>
                </dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.data-change.CorrelationId') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.correlationId }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.data-change.CreatedAt') }}
                </dt>
                <dd class="mt-1 text-sm">{{ item()?.createdAt | date: 'dd-MM-yyyy HH:mm' }}</dd>
              </div>
            </dl>
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class DataChangeDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  // state
  protected readonly item = signal(
    this.route.snapshot.data['item'] as AuditingDataChange | null | undefined,
  );

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.DataChanges', link: '/auditing/data-change' },
    { translation: 'View' },
  ]);

  onBack(): void {
    this.router.navigate(['/auditing/data-change']);
  }
}
