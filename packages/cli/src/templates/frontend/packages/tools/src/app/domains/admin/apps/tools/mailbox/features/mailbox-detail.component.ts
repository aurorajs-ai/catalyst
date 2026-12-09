/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMailbox, lucideMailCheck, lucideSend } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type ToolsMailbox } from '@src/src/app/aurora.types';
import { firstValueFrom } from 'rxjs';
import { MAILBOX_DETAIL_CONFIG } from '../data-access/mailbox.detail-config';
import { MAILBOX_LIST_CONFIG } from '../data-access/mailbox.list-config';
import { MailboxFormComponent } from './mailbox-form.component';
import { MailboxTestOutboundDialogComponent } from './mailbox-test-outbound-dialog.component';
import { useMailboxConnectionTests } from './use-mailbox-connection-tests';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    MailboxFormComponent,
    MailboxTestOutboundDialogComponent,
  ],
  providers: [
    provideIcons({ lucideMailbox, lucideMailCheck, lucideSend }),
    provideTranslocoScope('tools'),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <div>
            <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <ng-icon
                name="lucideMailbox"
                class="text-[1em]"
              />
              {{ mode() === 'new' ? t('Create') : t('Edit') }} {{ t('tools.mailbox.Mailbox') }}
            </h1>
            <p class="text-muted-foreground mt-1 text-sm">{{ t('tools.mailbox.Subtitle') }}</p>
          </div>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <!-- #region customizations -->
          <!-- Each direction tests the secret typed in the form when it was edited (and always in
               create mode); otherwise the stored one, by id. Neither needs the form saved first.
               A direction without provider has nothing to test. -->
          <button
            type="button"
            [disabled]="inboundTestDisabled()"
            data-action="test-inbound"
            hlmBtn
            variant="outline"
            size="sm"
            (click)="onTestInbound()"
          >
            <ng-icon
              name="lucideMailCheck"
              class="text-[1em]"
            />
            {{ t('tools.mailbox.TestInbound') }}
          </button>
          <button
            type="button"
            [disabled]="outboundTestDisabled()"
            data-action="test-outbound"
            hlmBtn
            variant="outline"
            size="sm"
            (click)="outboundTestOpen.set(true)"
          >
            <ng-icon
              name="lucideSend"
              class="text-[1em]"
            />
            {{ t('tools.mailbox.TestOutbound') }}
          </button>
          <!-- #endregion customizations -->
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
            form="mailbox-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section
          class="max-w-3xl"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('tools.mailbox.MailboxDetails') }}</h3>
            <p hlmCardDescription>{{ t('tools.mailbox.MailboxDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <au-mailbox-form
              #form
              [initial]="shell.initial()"
              [refreshed]="shell.detail.item()"
              [mode]="mode()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>

      <!-- #region customizations -->
      <au-mailbox-test-outbound-dialog
        [(open)]="outboundTestOpen"
        (confirmed)="onConfirmTestOutbound($event)"
      />
      <!-- #endregion customizations -->
    </ng-container>
  `,
})
export default class MailboxDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<ToolsMailbox>({
    listConfig: MAILBOX_LIST_CONFIG,
    detailConfig: MAILBOX_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.Mailboxes', link: '/tools/mailbox' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  // #region customizations
  protected readonly outboundTestOpen = signal(false);

  private readonly formCmp = viewChild.required(MailboxFormComponent);

  // After an id-based test only the statuses the form SHOWS are refreshed: `findById` re-reads the
  // record into `shell.detail.item` (bound to the form's `refreshed`) and leaves `shell.initial`,
  // the seed of the form model, alone. `fetchForEdit` would reseed it and wipe unsaved edits.
  protected readonly connectionTests = useMailboxConnectionTests({
    onTested: async (id) => {
      await firstValueFrom(this.shell.detail.findById(id));
    },
  });

  // Per direction: the stateless test is used when that secret was edited, and always in create
  // mode, where there is no stored secret.
  private readonly inboundUnsaved = computed(
    () => this.mode() === 'new' || this.formCmp().inboundSecretEdited(),
  );
  private readonly outboundUnsaved = computed(
    () => this.mode() === 'new' || this.formCmp().outboundSecretEdited(),
  );

  protected readonly inboundTestDisabled = computed(
    () =>
      this.connectionTests.testing() ||
      !this.formCmp().signalForm.inboundProvider().value() ||
      (this.inboundUnsaved() && !this.formCmp().inboundSecretEdited()),
  );
  protected readonly outboundTestDisabled = computed(
    () =>
      this.connectionTests.testing() ||
      !this.formCmp().signalForm.outboundProvider().value() ||
      (this.outboundUnsaved() && !this.formCmp().outboundSecretEdited()),
  );
  // #endregion customizations

  constructor() {
    const item = this.route.snapshot.data['item'] as ToolsMailbox | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  async onSave(value: ToolsMailbox): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/tools/mailbox']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  // #region customizations
  protected onTestInbound(): void {
    if (this.inboundUnsaved()) {
      const input = this.formCmp().unsavedInboundTestInput();
      if (input) void this.connectionTests.testUnsavedInbound(input);
      return;
    }
    const id = this.shell.initial()?.id;
    if (id) void this.connectionTests.testInbound(id);
  }

  protected onConfirmTestOutbound(recipient: string): void {
    if (this.outboundUnsaved()) {
      const input = this.formCmp().unsavedOutboundTestInput();
      if (input) void this.connectionTests.testUnsavedOutbound({ ...input, recipient });
      return;
    }
    const id = this.shell.initial()?.id;
    if (id) void this.connectionTests.testOutbound(id, recipient);
  }
  // #endregion customizations

  onCancel(): void {
    this.router.navigate(['/tools/mailbox']);
  }
}
