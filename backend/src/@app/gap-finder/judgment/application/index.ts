export * from './close-position.handler';
export * from './discard/record-discard.handler';
export * from './enter/record-enter.handler';
export * from './post-mortem.handler';
export * from './record-decision.handler';
export * from './surveillance-snapshot.handler';
export * from './wait/record-wait.handler';

import { ClosePositionHandler } from './close-position.handler';
import { RecordDiscardHandler } from './discard/record-discard.handler';
import { RecordEnterHandler } from './enter/record-enter.handler';
import { PostMortemHandler } from './post-mortem.handler';
import { RecordDecisionHandler } from './record-decision.handler';
import { SurveillanceSnapshotHandler } from './surveillance-snapshot.handler';
import { RecordWaitHandler } from './wait/record-wait.handler';

/** Spread into the generated gap-finder.module.ts (barrel-and-spread, HR-CODEGEN-001). */
export const GapFinderJudgmentHandlers = [
  RecordDecisionHandler,
  RecordDiscardHandler,
  RecordWaitHandler,
  RecordEnterHandler,
  ClosePositionHandler,
  SurveillanceSnapshotHandler,
  PostMortemHandler,
];
