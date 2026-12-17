import { inject, Injectable } from '@angular/core';
import { AccountSnapshot, AccountSource } from '@aurora/modules/account';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { langsQuery, mePermissionsQuery } from './iam-me-account.graphql';

/**
 * Reads the signed-in account: `dPermissions.all` (the flat list of permissions of its roles) and
 * its language, resolved against the `coreGetLangs` catalog like the web application does.
 */
@Injectable()
export class ApolloAccountSource extends AccountSource {
  private readonly apollo = inject(Apollo);

  async load(): Promise<AccountSnapshot> {
    // Two operations sent together: the catalog is a non-null field, so folding it into the account
    // operation would let a failing catalog take the permissions with it. Both are handled by this
    // caller, so the global error message stays out.
    const [me, catalog] = await Promise.all([
      firstValueFrom(
        this.apollo.query({ query: mePermissionsQuery, context: { handledByCaller: true } }),
      ),
      firstValueFrom(this.apollo.query({ query: langsQuery, context: { handledByCaller: true } })),
    ]);
    if (me.error) throw me.error;

    const permissions: unknown = me.data?.iamMeAccount?.dPermissions;
    const all =
      typeof permissions === 'object' && permissions !== null
        ? (permissions as Record<string, unknown>)['all']
        : undefined;

    const langId = me.data?.iamMeAccount?.user?.langId;
    const language =
      (langId && catalog.data?.coreGetLangs.find((lang) => lang?.id === langId)?.iso6392) || null;

    return {
      permissions: Array.isArray(all)
        ? all.filter((item): item is string => typeof item === 'string')
        : [],
      language,
    };
  }
}
