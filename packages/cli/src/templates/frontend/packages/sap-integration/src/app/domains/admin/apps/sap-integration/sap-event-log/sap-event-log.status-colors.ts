import { type StatusColorMap } from '@aurora';

/** Color policy for the processing stage of a SAP event. */
export const SAP_EVENT_LOG_STATUS_COLORS: StatusColorMap = {
  RECEIVED: 'blue',
  PROCESSED: 'green',
  DEAD_LETTERED: 'red',
};
