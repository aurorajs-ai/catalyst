/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import { DatePipe, JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGlobe } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { type AuditingHttpCommunication } from '@src/src/app/aurora.types';
import HttpCommunicationBodyComponent from './http-communication-body.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    DatePipe,
    JsonPipe,
    HttpCommunicationBodyComponent,
  ],
  providers: [provideIcons({ lucideGlobe }), provideTranslocoScope('auditing')],
  template: `
    <ng-container *transloco="let t; scope: 'auditing'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div
          class="mb-2 flex items-center justify-between"
          data-tour="auditing.http-communication.header"
        >
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideGlobe"
              class="text-[1em]"
            />
            {{ t('auditing.http-communication.HttpCommunication') }}
          </h1>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <button
            hlmBtn
            variant="outline"
            size="sm"
            data-tour="auditing.http-communication.back"
            (click)="onBack()"
          >
            {{ t('Back') }}
          </button>
        </div>

        <!-- Record card -->
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('auditing.http-communication.HttpCommunicationDetails') }}</h3>
          </div>
          <div hlmCardContent>
            <dl class="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.System') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.system }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.CaptureLevel') }}
                </dt>
                <dd class="mt-1 text-sm break-words">
                  {{
                    item()?.captureLevel
                      ? t('auditing.http-communication.CaptureLevel.' + item()?.captureLevel)
                      : ''
                  }}
                </dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.Method') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.method }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.Url') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.url }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.Status') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.status }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.DurationMs') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.durationMs }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.Error') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.error }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.ActorKind') }}
                </dt>
                <dd class="mt-1 text-sm break-words">
                  {{
                    item()?.actorKind
                      ? t('auditing.http-communication.ActorKind.' + item()?.actorKind)
                      : ''
                  }}
                </dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.ActorId') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.actorId }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.ImpersonatedBy') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.impersonatedBy }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.TenantIds') }}
                </dt>
                <dd class="mt-1">
                  <pre class="bg-muted overflow-x-auto rounded-md p-2 text-xs">{{
                    item()?.tenantIds | json
                  }}</pre>
                </dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.CorrelationId') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.correlationId }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.BusinessKey') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.businessKey }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.RequestHeaders') }}
                </dt>
                <dd class="mt-1">
                  <pre class="bg-muted overflow-x-auto rounded-md p-2 text-xs">{{
                    item()?.requestHeaders | json
                  }}</pre>
                </dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.ResponseHeaders') }}
                </dt>
                <dd class="mt-1">
                  <pre class="bg-muted overflow-x-auto rounded-md p-2 text-xs">{{
                    item()?.responseHeaders | json
                  }}</pre>
                </dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.RequestBodySize') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.requestBodySize }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.ResponseBodySize') }}
                </dt>
                <dd class="mt-1 text-sm break-words">{{ item()?.responseBodySize }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.RequestBodyTruncated') }}
                </dt>
                <dd class="mt-1 text-sm">{{ t(item()?.requestBodyTruncated ? 'Yes' : 'No') }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.ResponseBodyTruncated') }}
                </dt>
                <dd class="mt-1 text-sm">{{ t(item()?.responseBodyTruncated ? 'Yes' : 'No') }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.StartedAt') }}
                </dt>
                <dd class="mt-1 text-sm">{{ item()?.startedAt | date: 'dd-MM-yyyy HH:mm' }}</dd>
              </div>
              <div class="min-w-0">
                <dt class="text-muted-foreground text-sm">
                  {{ t('auditing.http-communication.CreatedAt') }}
                </dt>
                <dd class="mt-1 text-sm">{{ item()?.createdAt | date: 'dd-MM-yyyy HH:mm' }}</dd>
              </div>
            </dl>
          </div>
        </section>

        <!-- #region AI customizations -->
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('auditing.http-communication.RequestBody') }}</h3>
          </div>
          <div hlmCardContent>
            <auditing-http-communication-body
              [body]="item()?.requestBody"
              [size]="item()?.requestBodySize"
              [truncated]="item()?.requestBodyTruncated"
              [captureLevel]="item()?.captureLevel"
            />
          </div>
        </section>
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('auditing.http-communication.ResponseBody') }}</h3>
          </div>
          <div hlmCardContent>
            <auditing-http-communication-body
              [body]="item()?.responseBody"
              [size]="item()?.responseBodySize"
              [truncated]="item()?.responseBodyTruncated"
              [captureLevel]="item()?.captureLevel"
            />
          </div>
        </section>
        <!-- #endregion -->
      </div>
    </ng-container>
  `,
})
export default class HttpCommunicationDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  // state
  protected readonly item = signal(
    this.route.snapshot.data['item'] as AuditingHttpCommunication | null | undefined,
  );

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.HttpCommunications', link: '/auditing/http-communication' },
    { translation: 'View' },
  ]);

  onBack(): void {
    this.router.navigate(['/auditing/http-communication']);
  }
}
