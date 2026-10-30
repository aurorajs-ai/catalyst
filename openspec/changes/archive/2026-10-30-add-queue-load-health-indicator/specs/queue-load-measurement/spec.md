## Purpose

Measures how busy each registered queue is from the real durations of its finished jobs, classifies its load, and persists the measurements so the occupancy of a queue can be read now and over time. It is the capacity and scaling signal for worker concurrency and process instances.

## ADDED Requirements

### Requirement: Periodic load sweep with single execution

The system SHALL run a load sweep every 5 minutes. In a deployment with several application instances, each sweep MUST execute exactly once across all instances. For each registered queue, a sweep MUST persist one `QueueLoadSnapshot` row.

#### Scenario: One sweep per interval across instances

- **WHEN** two application instances are running for 15 minutes
- **THEN** exactly 3 sweeps execute in total, and each registered queue gains exactly 3 snapshot rows

#### Scenario: Every registered queue is measured

- **WHEN** a sweep runs and 9 queues are registered
- **THEN** 9 snapshot rows are inserted, one per queue

### Requirement: Busy time comes from real job durations of finished jobs

For each queue, a sweep SHALL read the completed and failed jobs whose finish time lies after the previous sweep's cursor and up to the sweep time, and MUST sum the real duration of each job (finish time minus start of processing). Failed jobs MUST count as busy time. The system MUST NOT estimate latency, and a job MUST be attributed whole to the sweep in which it finished.

#### Scenario: Completed and failed jobs are summed

- **WHEN** since the previous sweep a queue finished 2 completed jobs of 30 s each and 1 failed job of 20 s
- **THEN** the snapshot records 2 completed jobs with 60 s of busy time and 1 failed job with 20 s of busy time, 80 s in total

#### Scenario: A job already counted is not counted again

- **WHEN** a job finished before the previous sweep's cursor
- **THEN** it contributes nothing to the current snapshot

#### Scenario: First sweep of a queue

- **WHEN** a queue has no previous snapshot
- **THEN** the sweep reads from 5 minutes before the sweep time

#### Scenario: Sweep after downtime

- **WHEN** the application was stopped for 30 minutes and a sweep runs
- **THEN** the jobs finished during the gap and still retained by the queue are counted, and none is counted twice

### Requirement: Slots are declared concurrency times active workers

The system SHALL compute the slots of a queue as its declared concurrency multiplied by its current number of active workers, and MUST record concurrency, workers and slots in each snapshot.

#### Scenario: Slots with one worker

- **WHEN** a queue has declared concurrency 1 and 1 active worker
- **THEN** its slots are 1

#### Scenario: Slots with scaled workers

- **WHEN** a queue has declared concurrency 2 and 3 active workers
- **THEN** its slots are 6

### Requirement: Occupancy over the last hour

The occupancy of a queue in the last hour SHALL be the sum of busy time of its last 12 snapshots divided by the sum of slots multiplied by the duration of the bucket over those same 12 snapshots, expressed as a percentage.

#### Scenario: Occupancy from busy time

- **WHEN** a queue has 1 slot in each of its last 12 snapshots and a total busy time of 2520 s in them
- **THEN** its last-hour occupancy is 70 %

#### Scenario: Idle queue

- **WHEN** a queue finished no job in its last 12 snapshots
- **THEN** its last-hour occupancy is 0 %

#### Scenario: Fewer than 12 snapshots

- **WHEN** a queue has only 4 snapshots
- **THEN** its occupancy uses those 4 snapshots and their own bucket durations

### Requirement: Pending jobs and trend

The system SHALL define pending jobs as the sum of the waiting and prioritized jobs of a queue, excluding delayed jobs and jobs waiting for children, and MUST record the waiting and prioritized counts in each snapshot so pending can be derived from any row. The pending trend MUST compare the latest snapshot's pending with the pending of the snapshot 60 minutes earlier; pending grows when the latest value is greater.

#### Scenario: Pending composition

- **WHEN** a queue has 10 waiting, 5 prioritized, 7 delayed and 3 waiting-children jobs
- **THEN** its pending is 15

#### Scenario: Pending grows

- **WHEN** the latest snapshot has pending 80 and the snapshot 60 minutes earlier had pending 50
- **THEN** pending grows

#### Scenario: Pending does not grow

- **WHEN** the latest snapshot has pending 40 and the snapshot 60 minutes earlier had pending 50
- **THEN** pending does not grow

### Requirement: Load state per queue

The system SHALL classify each queue with a fixed 70 % threshold: "Holgada" when occupancy is below 70 %; "Ocupada" when occupancy is at least 70 % and pending does not grow; "Saturada" when occupancy is at least 70 % and pending grows. The threshold MUST NOT be configurable.

#### Scenario: Below the threshold

- **WHEN** a queue has occupancy 69 %
- **THEN** its state is "Holgada", whatever its pending trend

#### Scenario: Busy but draining

- **WHEN** a queue has 1 slot, busy time of 2520 s in the last hour (70 %) and pending that does not grow
- **THEN** its state is "Ocupada"

#### Scenario: Busy and accumulating

- **WHEN** a queue has occupancy 100 % and pending grows
- **THEN** its state is "Saturada"

#### Scenario: Saturated queue that drains is distinguished from one that accumulates

- **WHEN** two queues both have occupancy 100 %, the first with pending 50 falling to 30 over the last hour and the second with pending 50 rising to 90
- **THEN** the first is "Ocupada" and the second is "Saturada"

### Requirement: Time to drain

The system SHALL expose for each queue the time to drain, equal to pending multiplied by the mean job duration (busy time over jobs in the last hour) divided by slots.

#### Scenario: Time to drain computed

- **WHEN** a queue has pending 100, a mean job duration of 3 s and 1 slot
- **THEN** its time to drain is 300 s

#### Scenario: No finished jobs in the hour

- **WHEN** a queue finished no job in the last hour and has pending jobs
- **THEN** its time to drain is reported as not computable, not as zero

### Requirement: Queue without workers

When a queue has zero active workers, its slots MUST be 0, the system MUST NOT divide by zero, and the queue MUST be reported with an explicit "no workers" condition instead of an occupancy percentage.

#### Scenario: Zero workers

- **WHEN** a sweep runs for a queue with 0 active workers
- **THEN** the snapshot is inserted with slots 0, no error occurs, and the read API reports the "no workers" condition for that queue

### Requirement: Global indicator is the worst queue

The system SHALL expose a global load indicator equal to the registered queue with the highest occupancy, naming that queue. It MUST NOT be the average of the queues.

#### Scenario: Worst queue named

- **WHEN** queue A has occupancy 20 %, queue B 85 % and queue C 40 %
- **THEN** the global indicator is 85 % and names queue B

#### Scenario: Average is never used

- **WHEN** nine queues have occupancy 0 % and one has 90 %
- **THEN** the global indicator is 90 % and names that queue

### Requirement: Insert-only snapshots

A `QueueLoadSnapshot` row MUST be written once per queue per sweep and MUST NOT be updated afterwards. Each row is a detailed photo of the queue over its bucket and SHALL hold: the queue name; the bucket start and end; completed and failed job counts with their busy time kept separately; the longest job duration; the summed and longest queue wait (start of processing minus enqueue time minus the job's delay) of the jobs finished at their first attempt; the retried job count and the extra attempt count; the stalled job count; the waiting, prioritized, active, delayed, waiting-children and paused counts and the retained completed and failed set sizes at sweep time; whether the queue was paused; concurrency, workers, slots and capacity (slots times bucket duration); and a flag telling that jobs of the bucket may have been removed by retention before they were read. Every measured quantity MUST be a count, a sum, a maximum or a point-in-time count, so rows can be aggregated over hours and days; no per-bucket percentile is stored. The aggregate is global and carries no tenant.

#### Scenario: Retention loss is visible

- **WHEN** a queue with a completed retention of 1000 jobs finishes 1000 or more jobs within one bucket
- **THEN** the row of that bucket is flagged as possibly missing jobs removed by retention

#### Scenario: Queue wait excludes retries and intended delays

- **WHEN** in one bucket a job enqueued with a 60 s delay starts processing 75 s after it was enqueued at its first attempt, and another job finishes at its third attempt
- **THEN** the row records a queue wait of 15 s from one job, 1 retried job and 2 extra attempts

#### Scenario: Rows accumulate

- **WHEN** two sweeps run for a queue
- **THEN** the queue has two rows, the first unchanged by the second sweep

#### Scenario: Bucket continuity

- **WHEN** a sweep inserts a row for a queue
- **THEN** its bucket start equals the bucket end of that queue's previous row

### Requirement: Hourly history by aggregation

The system SHALL provide the hourly occupancy history of each queue by aggregating its snapshot rows by hour, as the sum of busy time over the sum of slots times bucket duration of the rows of that hour.

#### Scenario: Hourly point

- **WHEN** the 12 rows of one hour for a queue have 1 slot each and a total busy time of 1800 s
- **THEN** the hourly point of that hour is 50 %

#### Scenario: Hour without rows

- **WHEN** no row exists for a queue in some hour (for example the application was stopped)
- **THEN** the history has no point for that hour

### Requirement: Read API under existing permissions

The read API SHALL return the current load of every queue (occupancy, state, pending, time to drain, "no workers" condition), the global indicator, and the hourly history for a requested range. It MUST be accessible only to users holding the existing `queue-manager` permissions, and MUST NOT introduce a new permission.

#### Scenario: Authorized user reads the load

- **WHEN** a user holding the queue-manager read permission requests the current load
- **THEN** the response contains one entry per registered queue and the global indicator

#### Scenario: Unauthorized user is rejected

- **WHEN** a user without the queue-manager permission requests the current load or the history
- **THEN** the request is rejected as forbidden
