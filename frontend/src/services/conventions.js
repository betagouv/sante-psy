import { getNMonthsAgo } from './date';

export const NB_MONTHS_CONVENTION_HISTORY = 24;

const getConventionTooOldHistoryTriggerDate = () =>
  getNMonthsAgo(NB_MONTHS_CONVENTION_HISTORY);

export const isConventionHistoryExpired = (conventionStatus) => {
  const { currentConvention, lastActiveConvention } = conventionStatus;
  if (currentConvention || !lastActiveConvention) return false;

  return (
    new Date(lastActiveConvention.end_date) <=
    getConventionTooOldHistoryTriggerDate()
  );
};
