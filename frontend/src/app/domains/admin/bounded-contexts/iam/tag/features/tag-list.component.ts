/**
 * @aurora-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { type GridData, useGraphqlList } from '@aurora';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import type { IamTag } from '@src/src/app/aurora.types';
import { lastValueFrom } from 'rxjs';
import { TAG_LIST_CONFIG } from '../data-access/tag.list-config';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, HlmTableImports, HlmButtonImports],
  template: `
    <div class="space-y-6 p-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold tracking-tight">Tags</h1>
          <p class="text-muted-foreground text-sm">Manage your tags.</p>
        </div>
        <a
          hlmBtn
          routerLink="new"
        >
          New Tag
        </a>
      </div>

      @if (page(); as p) {
        @if (p.rows.length > 0) {
          <div hlmTableContainer>
            <table hlmTable>
              <thead hlmTHead>
                <tr hlmTr>
                  <th hlmTh>Name</th>
                  <th
                    class="w-[120px] text-right"
                    hlmTh
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody hlmTBody>
                @for (tag of p.rows; track tag.id) {
                  <tr hlmTr>
                    <td
                      class="font-medium"
                      hlmTd
                    >
                      {{ tag.name }}
                    </td>
                    <td
                      class="text-right"
                      hlmTd
                    >
                      <div class="flex justify-end gap-1">
                        <a
                          [routerLink]="['edit', tag.id]"
                          hlmBtn
                          variant="ghost"
                          size="sm"
                        >
                          Edit
                        </a>
                        <button
                          class="text-destructive"
                          hlmBtn
                          variant="ghost"
                          size="sm"
                          (click)="onDelete(tag)"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
              <tfoot hlmTFoot>
                <tr hlmTr>
                  <td
                    [attr.colSpan]="2"
                    hlmTd
                  >
                    {{ p.count }} of {{ p.total }} tags
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        } @else {
          <div class="text-muted-foreground py-8 text-center text-sm">No tags found.</div>
        }
      }
    </div>
  `,
})
export default class TagListComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly list = useGraphqlList<IamTag>(TAG_LIST_CONFIG);

  readonly page = signal<GridData<IamTag>>(this.route.snapshot.data['pagination']);

  async onDelete(tag: IamTag) {
    if (!confirm(`Delete "${tag.name}"?`)) return;
    await lastValueFrom(this.list.deleteById(tag.id));
    const fresh = await lastValueFrom(this.list.paginate());
    this.page.set(fresh);
  }
}
