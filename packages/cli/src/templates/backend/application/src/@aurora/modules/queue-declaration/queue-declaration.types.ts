/** Retention window of finished jobs: keep at most `count` jobs and/or for at most `age` seconds. */
export interface QueueDeclarationRetentionWindow {
  count?: number;
  age?: number;
}

/**
 * What a bounded context states about one of its BullMQ queues. Every field is required, so a
 * queue declared without concurrency or without a retention entry fails to type-check.
 */
export interface QueueDeclaration {
  /** Queue name; unique across the application. */
  name: string;
  /** Jobs one worker of this queue processes in parallel. */
  concurrency: number;
  retention: {
    completed: QueueDeclarationRetentionWindow;
    failed: QueueDeclarationRetentionWindow;
  };
}
