import { inject, Injectable } from '@angular/core';
import { PermissionSource } from '@aurora/modules/account';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { mePermissionsQuery } from './iam-me-account.graphql';

/** Reads `dPermissions.all` of the signed-in account: the flat list of permissions of its roles. */
@Injectable()
export class ApolloPermissionSource extends PermissionSource {
  private readonly apollo = inject(Apollo);

  async load(): Promise<readonly string[]> {
    const result = await firstValueFrom(
      this.apollo.query({ query: mePermissionsQuery, context: { handledByCaller: true } }),
    );
    if (result.error) throw result.error;

    const permissions: unknown = result.data?.iamMeAccount?.dPermissions;
    if (typeof permissions !== 'object' || permissions === null) return [];
    const all = (permissions as Record<string, unknown>)['all'];
    return Array.isArray(all) ? all.filter((item): item is string => typeof item === 'string') : [];
  }
}
