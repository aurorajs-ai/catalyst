import gql from 'graphql-tag';

export const getQueueLoadQuery = gql`
  query QueueManagerGetQueueLoad {
    overview: queueManagerGetQueueLoad {
      queues {
        queueName
        measuredAt
        occupancy
        state
        pending
        isPendingGrowing
        timeToDrainMs
        slots
        hasPossibleRetentionLoss
      }
      worst {
        queueName
        measuredAt
        occupancy
        state
        pending
        isPendingGrowing
        timeToDrainMs
        slots
        hasPossibleRetentionLoss
      }
    }
  }
`;

export const getQueueLoadHistoryQuery = gql`
  query QueueManagerGetQueueLoadHistory($range: QueueManagerQueueLoadHistoryRange!) {
    history: queueManagerGetQueueLoadHistory(range: $range) {
      queueName
      points {
        at
        occupancy
      }
    }
  }
`;
