/**
 * Calls of the agent detail screen. MUST be called from an Angular injection context; the returned
 * functions can then be called from anywhere.
 */
import { inject } from '@angular/core';
import {
  type ToolsActivateAgentVersionInput,
  type ToolsUpdateDraftAgentVersionInput,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import {
  activateAgentVersionMutation,
  checkStateAgentMajorMutation,
  createDraftAgentVersionMutation,
  deleteDraftAgentVersionMutation,
  exportAgentVersionQuery,
  getAgentActivationsQuery,
  getAgentMajorsQuery,
  getAgentVersionsQuery,
  importAgentVersionMutation,
  updateDraftAgentVersionMutation,
} from './agent-manager.graphql';
import { getUsageAgentQuery } from './agent.graphql';

export function injectAgentManagerApi() {
  const apollo = inject(Apollo);

  return {
    getMajors: (agentId: string) =>
      apollo
        .query({
          query: getAgentMajorsQuery,
          variables: {
            query: {
              where: { agentId: { eq: agentId } },
              order: [{ field: 'number', dir: 'desc' }],
            },
          },
        })
        .pipe(map((result) => compact(result.data?.toolsGetAgentMajors))),

    checkState: (majorId: string) =>
      apollo
        .mutate({ mutation: checkStateAgentMajorMutation, variables: { id: majorId } })
        .pipe(map((result) => result.data!.toolsCheckStateAgentMajor)),

    getVersions: (majorId: string) =>
      apollo
        .query({
          query: getAgentVersionsQuery,
          variables: {
            query: {
              where: { majorId: { eq: majorId } },
              order: [{ field: 'minor', dir: 'desc' }],
            },
          },
        })
        .pipe(map((result) => compact(result.data?.toolsGetAgentVersions))),

    createDraft: (sourceVersionId: string) =>
      apollo
        .mutate({
          mutation: createDraftAgentVersionMutation,
          variables: { payload: { id: crypto.randomUUID(), sourceVersionId } },
        })
        .pipe(map((result) => result.data!.toolsCreateDraftAgentVersion)),

    updateDraft: (payload: ToolsUpdateDraftAgentVersionInput) =>
      apollo.mutate({ mutation: updateDraftAgentVersionMutation, variables: { payload } }),

    activate: (payload: ToolsActivateAgentVersionInput) =>
      apollo.mutate({ mutation: activateAgentVersionMutation, variables: { payload } }),

    deleteDraft: (id: string) =>
      apollo.mutate({ mutation: deleteDraftAgentVersionMutation, variables: { id } }),

    exportVersion: (id: string) =>
      apollo.query({ query: exportAgentVersionQuery, variables: { id } }).pipe(
        // A query keeps a refusal in the result instead of failing.
        map((result) => {
          if (result.error) throw result.error;
          return result.data!.toolsExportAgentVersion;
        }),
      ),

    importVersion: (content: string) =>
      apollo
        .mutate({
          mutation: importAgentVersionMutation,
          variables: { payload: { id: crypto.randomUUID(), content } },
        })
        .pipe(map((result) => result.data!.toolsImportAgentVersion)),

    getActivations: (agentId: string) =>
      apollo
        .query({
          query: getAgentActivationsQuery,
          variables: {
            query: {
              where: { version: { major: { agentId: { eq: agentId } } } },
              order: [{ field: 'rowId', dir: 'desc' }],
              relations: {
                version: { relations: { major: true } },
                previousVersion: { relations: { major: true } },
                batteryRun: true,
              },
            },
          },
        })
        .pipe(map((result) => compact(result.data?.toolsGetAgentActivations))),

    getUsage: (id: string, from: string, to: string) =>
      apollo
        .query({ query: getUsageAgentQuery, variables: { id, from, to } })
        .pipe(map((result) => result.data?.toolsGetUsageAgent ?? null)),
  };
}

/** The list operations of the API are typed with nullable items. */
function compact<T>(items: readonly (T | null | undefined)[] | null | undefined): T[] {
  return (items ?? []).filter((item): item is T => !!item);
}

export type AgentManagerApi = ReturnType<typeof injectAgentManagerApi>;
export type AgentMajor = ObservedItem<AgentManagerApi['getMajors']>;
export type AgentVersion = ObservedItem<AgentManagerApi['getVersions']>;
export type AgentActivation = ObservedItem<AgentManagerApi['getActivations']>;

type ObservedItem<F> = F extends (...args: never[]) => Observable<(infer T)[]> ? T : never;
