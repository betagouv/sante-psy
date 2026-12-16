import { getNMonthsAgo } from './date';
export const NB_MONTHS_CONVENTION_HISTORY = 24;

export const getConventionTooOldHistoryTriggerDate = () =>
  getNMonthsAgo(NB_MONTHS_CONVENTION_HISTORY);
