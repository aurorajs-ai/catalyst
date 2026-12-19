import gql from 'graphql-tag';

// ─── Fragments ────────────────────────────────────────────────────────────────

export const jobJsonFragment = gql`
  fragment QueueManagerJobJsonFields on QueueManagerJobJson {
    id
    name
    timestamp
    processedOn
    finishedOn
    attemptsMade
    failedReason
    stacktrace
    data
    returnValue
    opts
    delay
    progress
  }
`;

export const queueSummaryFragment = gql`
  fragment QueueManagerQueueSummaryFields on QueueManagerQueueSummary {
    name
    isPaused
    counts {
      latest
      active
      waiting
      waitingChildren
      prioritized
      completed
      failed
      delayed
      paused
    }
    retention {
      completed {
        count
        age
      }
      failed {
        count
        age
      }
    }
  }
`;

// ─── Queries ──────────────────────────────────────────────────────────────────

export const getQueuesQuery = gql`
  query QueueManagerGetQueues {
    queues: queueManagerGetQueues {
      ...QueueManagerQueueSummaryFields
    }
  }
  ${queueSummaryFragment}
`;

export const findQueueQuery = gql`
  query QueueManagerFindQueue($name: String!) {
    queue: queueManagerFindQueue(name: $name) {
      ...QueueManagerQueueSummaryFields
    }
  }
  ${queueSummaryFragment}
`;

export const paginateJobsQuery = gql`
  query QueueManagerPaginateJobs(
    $queueName: String!
    $status: String!
    $page: Float!
    $pageSize: Float!
  ) {
    jobs: queueManagerPaginateJobs(
      queueName: $queueName
      status: $status
      page: $page
      pageSize: $pageSize
    ) {
      jobs {
        ...QueueManagerJobJsonFields
      }
      totalCount
      page
      pageSize
    }
  }
  ${jobJsonFragment}
`;

export const findJobQuery = gql`
  query QueueManagerFindJob($queueName: String!, $jobId: String!) {
    job: queueManagerFindJob(queueName: $queueName, jobId: $jobId) {
      json {
        ...QueueManagerJobJsonFields
      }
      state
      logs
    }
  }
  ${jobJsonFragment}
`;

export const getRedisStatsQuery = gql`
  query QueueManagerGetRedisStats {
    stats: queueManagerGetRedisStats {
      version
      mode
      port
      os
      uptime
      memory {
        used
        total
        peak
        fragmentationRatio
      }
      clients {
        connected
        blocked
      }
    }
  }
`;

// ─── Mutations — operate tier ─────────────────────────────────────────────────

export const retryJobMutation = gql`
  mutation QueueManagerRetryJob($queueName: String!, $jobId: String!) {
    queueManagerRetryJob(queueName: $queueName, jobId: $jobId)
  }
`;

export const retryAllJobsMutation = gql`
  mutation QueueManagerRetryAllJobs($queueName: String!) {
    queueManagerRetryAllJobs(queueName: $queueName)
  }
`;

export const promoteJobMutation = gql`
  mutation QueueManagerPromoteJob($queueName: String!, $jobId: String!) {
    queueManagerPromoteJob(queueName: $queueName, jobId: $jobId)
  }
`;

export const promoteAllJobsMutation = gql`
  mutation QueueManagerPromoteAllJobs($queueName: String!) {
    queueManagerPromoteAllJobs(queueName: $queueName)
  }
`;

export const pauseQueueMutation = gql`
  mutation QueueManagerPauseQueue($queueName: String!) {
    queueManagerPauseQueue(queueName: $queueName)
  }
`;

export const resumeQueueMutation = gql`
  mutation QueueManagerResumeQueue($queueName: String!) {
    queueManagerResumeQueue(queueName: $queueName)
  }
`;

// ─── Mutations — author tier ──────────────────────────────────────────────────

export const addJobMutation = gql`
  mutation QueueManagerAddJob($queueName: String!, $name: String!, $data: JSON!, $opts: JSON) {
    job: queueManagerAddJob(queueName: $queueName, name: $name, data: $data, opts: $opts) {
      ...QueueManagerJobJsonFields
    }
  }
  ${jobJsonFragment}
`;

export const duplicateJobMutation = gql`
  mutation QueueManagerDuplicateJob(
    $queueName: String!
    $jobId: String!
    $name: String!
    $data: JSON!
    $opts: JSON
  ) {
    job: queueManagerDuplicateJob(
      queueName: $queueName
      jobId: $jobId
      name: $name
      data: $data
      opts: $opts
    ) {
      ...QueueManagerJobJsonFields
    }
  }
  ${jobJsonFragment}
`;

export const updateJobDataMutation = gql`
  mutation QueueManagerUpdateJobData($queueName: String!, $jobId: String!, $data: JSON!) {
    queueManagerUpdateJobData(queueName: $queueName, jobId: $jobId, data: $data)
  }
`;

// ─── Mutations — destroy tier ─────────────────────────────────────────────────

export const cleanQueueMutation = gql`
  mutation QueueManagerCleanQueue($queueName: String!, $status: String!, $graceMs: Float!) {
    queueManagerCleanQueue(queueName: $queueName, status: $status, graceMs: $graceMs)
  }
`;

export const emptyQueueMutation = gql`
  mutation QueueManagerEmptyQueue($queueName: String!) {
    queueManagerEmptyQueue(queueName: $queueName)
  }
`;

export const obliterateQueueMutation = gql`
  mutation QueueManagerObliterateQueue($queueName: String!) {
    queueManagerObliterateQueue(queueName: $queueName)
  }
`;
