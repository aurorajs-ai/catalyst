import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import {
  InfiniteScrollCustomEvent,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTitle,
  IonToolbar,
  RefresherCustomEvent,
} from '@ionic/angular';
import { TranslocoPipe } from '@jsverse/transloco';
import { SignOutButton } from '../../../../../shared/sign-out-button';
import { ItemListEntry, ItemResolutionApi } from '../../data-access/item-resolution.api';
import { ITEM_RESOLUTION_ROUTE } from '../../item-resolution.process';

export const PAGE_SIZE = 20;

type ListStatus = 'loading' | 'ready' | 'error';

/**
 * The items waiting to be resolved. Ionic keeps this page alive under the next ones, so it reads
 * the list every time it is shown, not once when it is created.
 */
@Component({
  selector: 'app-item-list-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    IonList,
    IonItem,
    IonLabel,
    IonNote,
    IonSpinner,
    IonInfiniteScroll,
    IonInfiniteScrollContent,
    SignOutButton,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(ionViewWillEnter)': 'show()' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ 'fixture.itemResolution.Title' | transloco }}</ion-title>
        <ion-buttons slot="end">
          <app-sign-out-button />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-refresher
        slot="fixed"
        (ionRefresh)="refresh($event)"
      >
        <ion-refresher-content />
      </ion-refresher>

      @switch (status()) {
        @case ('loading') {
          <div
            data-testid="loading"
            class="ion-padding ion-text-center"
          >
            <ion-spinner [attr.aria-label]="'Loading' | transloco" />
          </div>
        }
        @case ('error') {
          <section
            data-testid="list-error"
            role="alert"
            class="ion-padding"
          >
            <p>{{ 'fixture.itemResolution.ListError' | transloco }}</p>
            <ion-button
              data-testid="retry"
              expand="block"
              (click)="load()"
            >
              {{ 'Retry' | transloco }}
            </ion-button>
          </section>
        }
        @case ('ready') {
          @if (items().length === 0) {
            <section
              data-testid="empty"
              class="ion-padding"
            >
              <h2>{{ 'fixture.itemResolution.EmptyTitle' | transloco }}</h2>
              <p>{{ 'fixture.itemResolution.EmptyMessage' | transloco }}</p>
            </section>
          } @else {
            <ion-list lines="full">
              @for (item of items(); track item.id) {
                <ion-item
                  data-testid="item-row"
                  [attr.data-item]="item.id"
                  button
                  detail
                  (click)="open(item.id)"
                >
                  <ion-label>{{ item.code }}</ion-label>
                  @if (item.channel) {
                    <ion-note slot="end">{{ item.channel }}</ion-note>
                  }
                </ion-item>
              }
            </ion-list>
          }
        }
      }

      <ion-infinite-scroll
        [disabled]="!hasMore()"
        (ionInfinite)="more($event)"
      >
        <ion-infinite-scroll-content />
      </ion-infinite-scroll>
    </ion-content>
  `,
})
export class ItemListPage {
  private readonly api = inject(ItemResolutionApi);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly content = viewChild.required(IonContent);

  protected readonly items = signal<ItemListEntry[]>([]);
  protected readonly status = signal<ListStatus>('loading');
  protected readonly hasMore = signal(false);

  /** Counts the reads that replace the list, so a page read before them cannot be appended after. */
  private generation = 0;
  private loadingMore = false;

  /** Ionic fires it each time the page comes to the front, the first time included. */
  protected show(): Promise<void> {
    return this.load({ quiet: this.status() === 'ready' });
  }

  /**
   * `quiet`: keep the list on screen while it is read again, and keep it if the read fails. It reads
   * as many rows as are loaded, so coming back does not cut the list and lose the user's place.
   */
  protected async load(options: { quiet?: boolean } = {}): Promise<void> {
    const generation = ++this.generation;
    if (!options.quiet) this.status.set('loading');
    try {
      const limit = options.quiet ? Math.max(PAGE_SIZE, this.items().length) : PAGE_SIZE;
      const page = await this.api.listPage({ after: null, limit });
      if (generation !== this.generation) return;
      this.items.set(page.items);
      this.hasMore.set(page.hasMore);
      this.status.set('ready');
    } catch {
      if (generation !== this.generation) return;
      if (!options.quiet) this.status.set('error');
      return;
    }
    await this.fillViewport(generation);
  }

  protected async refresh(event: RefresherCustomEvent): Promise<void> {
    await this.load({ quiet: this.status() === 'ready' });
    await event.detail.complete();
  }

  protected async more(event: InfiniteScrollCustomEvent): Promise<void> {
    await this.loadNext();
    await event.target.complete();
  }

  /** The next page, after the last row seen. Answers whether it added rows. */
  private async loadNext(): Promise<boolean> {
    if (this.loadingMore || !this.hasMore()) return false;
    const generation = this.generation;
    this.loadingMore = true;
    try {
      const last = this.items().at(-1);
      const page = await this.api.listPage({ after: last?.rowId ?? null, limit: PAGE_SIZE });
      if (generation !== this.generation) return false;
      const known = new Set(this.items().map((item) => item.id));
      const added = page.items.filter((item) => !known.has(item.id));
      this.items.update((current) => [...current, ...added]);
      this.hasMore.set(page.hasMore);
      return added.length > 0;
    } catch {
      // The user can scroll again: the next gesture asks for the same page
      return false;
    } finally {
      this.loadingMore = false;
    }
  }

  /**
   * `ionInfinite` fires on scroll, and a content that does not overflow cannot scroll: on a tall
   * screen the first page would leave the rest out of reach. Keep reading until it overflows.
   */
  private async fillViewport(generation: number): Promise<void> {
    while (generation === this.generation && this.hasMore()) {
      await new Promise<void>((resolve) =>
        afterNextRender(() => resolve(), { injector: this.injector }),
      );
      const scroll = await this.content().getScrollElement();
      if (generation !== this.generation || scroll.scrollHeight > scroll.clientHeight) return;
      if (!(await this.loadNext())) return;
    }
  }

  protected open(id: string): void {
    void this.router.navigateByUrl(`${ITEM_RESOLUTION_ROUTE}/${id}`);
  }
}
