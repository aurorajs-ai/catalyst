import { inject, Injector, runInInjectionContext, Service } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { type Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import type {
  QueueManagerJob,
  QueueManagerJobJson,
  QueueManagerPaginatedJobs,
  QueueManagerQueueSummary,
  QueueManagerRedisStats,
} from '../../queue-manager.types';
import {
  addJobMutation,
  cleanQueueMutation,
  duplicateJobMutation,
  emptyQueueMutation,
  findJobQuery,
  findQueueQuery,
  getQueuesQuery,
  getRedisStatsQuery,
  obliterateQueueMutation,
  paginateJobsQuery,
  pauseQueueMutation,
  promoteAllJobsMutation,
  promoteJobMutation,
  resumeQueueMutation,
  retryAllJobsMutation,
  retryJobMutation,
  updateJobDataMutation,
} from './queue.graphql';

@Service()
export class QueueService {
  private readonly injector = inject(Injector);
  private readonly apollo = inject(Apollo);

  // ─── Read operations (queue-manager.read) ─────────────────────────────────

  getQueues(): Observable<QueueManagerQueueSummary[]> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .query<{ queues: QueueManagerQueueSummary[] }>({
          query: getQueuesQuery,
          fetchPolicy: 'network-only',
        })
        .pipe(
          map((r) => r.data?.queues ?? []),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  findQueue(name: string): Observable<QueueManagerQueueSummary | null> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .query<{ queue: QueueManagerQueueSummary | null }>({
          query: findQueueQuery,
          variables: { name },
          fetchPolicy: 'network-only',
        })
        .pipe(
          map((r) => r.data?.queue ?? null),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  paginateJobs(
    queueName: string,
    status: string,
    page: number,
    pageSize: number,
  ): Observable<QueueManagerPaginatedJobs> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .query<{ jobs: QueueManagerPaginatedJobs }>({
          query: paginateJobsQuery,
          variables: { queueName, status, page, pageSize },
          fetchPolicy: 'network-only',
        })
        .pipe(
          map((r) => r.data!.jobs),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  findJob(queueName: string, jobId: string): Observable<QueueManagerJob | null> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .query<{ job: QueueManagerJob | null }>({
          query: findJobQuery,
          variables: { queueName, jobId },
          fetchPolicy: 'network-only',
        })
        .pipe(
          map((r) => r.data?.job ?? null),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  getRedisStats(): Observable<QueueManagerRedisStats> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .query<{ stats: QueueManagerRedisStats }>({
          query: getRedisStatsQuery,
          fetchPolicy: 'network-only',
        })
        .pipe(
          map((r) => r.data!.stats),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  // ─── Operate mutations ────────────────────────────────────────────────────

  retryJob(queueName: string, jobId: string): Observable<boolean> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate<{ queueManagerRetryJob: boolean }>({
          mutation: retryJobMutation,
          variables: { queueName, jobId },
        })
        .pipe(
          map((r) => r.data?.queueManagerRetryJob ?? false),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  retryAllJobs(queueName: string): Observable<boolean> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate<{ queueManagerRetryAllJobs: boolean }>({
          mutation: retryAllJobsMutation,
          variables: { queueName },
        })
        .pipe(
          map((r) => r.data?.queueManagerRetryAllJobs ?? false),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  promoteJob(queueName: string, jobId: string): Observable<boolean> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate<{ queueManagerPromoteJob: boolean }>({
          mutation: promoteJobMutation,
          variables: { queueName, jobId },
        })
        .pipe(
          map((r) => r.data?.queueManagerPromoteJob ?? false),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  promoteAllJobs(queueName: string): Observable<boolean> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate<{ queueManagerPromoteAllJobs: boolean }>({
          mutation: promoteAllJobsMutation,
          variables: { queueName },
        })
        .pipe(
          map((r) => r.data?.queueManagerPromoteAllJobs ?? false),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  pauseQueue(queueName: string): Observable<boolean> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate<{ queueManagerPauseQueue: boolean }>({
          mutation: pauseQueueMutation,
          variables: { queueName },
        })
        .pipe(
          map((r) => r.data?.queueManagerPauseQueue ?? false),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  resumeQueue(queueName: string): Observable<boolean> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate<{ queueManagerResumeQueue: boolean }>({
          mutation: resumeQueueMutation,
          variables: { queueName },
        })
        .pipe(
          map((r) => r.data?.queueManagerResumeQueue ?? false),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  // ─── Author mutations ─────────────────────────────────────────────────────

  addJob(
    queueName: string,
    name: string,
    data: unknown,
    opts?: unknown,
  ): Observable<QueueManagerJobJson> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate<{ job: QueueManagerJobJson }>({
          mutation: addJobMutation,
          variables: { queueName, name, data, opts },
        })
        .pipe(
          map((r) => r.data!.job),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  duplicateJob(
    queueName: string,
    jobId: string,
    name: string,
    data: unknown,
    opts?: unknown,
  ): Observable<QueueManagerJobJson> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate<{ job: QueueManagerJobJson }>({
          mutation: duplicateJobMutation,
          variables: { queueName, jobId, name, data, opts },
        })
        .pipe(
          map((r) => r.data!.job),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  updateJobData(queueName: string, jobId: string, data: unknown): Observable<boolean> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate<{ queueManagerUpdateJobData: boolean }>({
          mutation: updateJobDataMutation,
          variables: { queueName, jobId, data },
        })
        .pipe(
          map((r) => r.data?.queueManagerUpdateJobData ?? false),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  // ─── Destroy mutations ────────────────────────────────────────────────────

  cleanQueue(queueName: string, status: string, graceMs: number): Observable<boolean> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate<{ queueManagerCleanQueue: boolean }>({
          mutation: cleanQueueMutation,
          variables: { queueName, status, graceMs },
        })
        .pipe(
          map((r) => r.data?.queueManagerCleanQueue ?? false),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  emptyQueue(queueName: string): Observable<boolean> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate<{ queueManagerEmptyQueue: boolean }>({
          mutation: emptyQueueMutation,
          variables: { queueName },
        })
        .pipe(
          map((r) => r.data?.queueManagerEmptyQueue ?? false),
          catchError((err) => throwError(() => err)),
        ),
    );
  }

  obliterateQueue(queueName: string): Observable<boolean> {
    return runInInjectionContext(this.injector, () =>
      this.apollo
        .mutate<{ queueManagerObliterateQueue: boolean }>({
          mutation: obliterateQueueMutation,
          variables: { queueName },
        })
        .pipe(
          map((r) => r.data?.queueManagerObliterateQueue ?? false),
          catchError((err) => throwError(() => err)),
        ),
    );
  }
}
