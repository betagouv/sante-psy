const now = (): string => new Date().toISOString();

/**
 * @see https://developer.mozilla.org/fr/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat
 */
const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

const shortDateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

/**
 * used to display date in editPatient
 */
const toFormatDDMMYYYY = (date: Date): string => {
  if (date) {
    return shortDateFormatter.format(date);
  }
  return null;
};

const parseForm = (date: string): Date => {
  if (date) {
    // Convert DD/MM/YYYY date
    return new Date(date.split('/').reverse().join('-'));
  }
  return null;
};

const dateToDashedString = (date: Date): string =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

const getDatePlusHours = (nbHours: number): Date => {
  const expirationDate = new Date();
  return new Date(expirationDate.setHours(expirationDate.getHours() + nbHours));
};

const getUTCDate = (date: Date): Date =>
  new Date(
    Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds(),
      date.getMilliseconds(),
    ),
  );

const subtractDays = (date: Date, days: number): Date => {
  date.setDate(date.getDate() - days);

  return date;
};

export const getFirstDayOfLastMonth = (): Date => {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth() - 1, 1);
};

export const getMonthBounds = (
  date: Date,
): { startDate: Date; endDate: Date } => {
  const startDate = new Date(date.getFullYear(), date.getMonth(), 1);
  const endDate = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  endDate.setMilliseconds(-1);
  return { startDate, endDate };
};

export const tomorrow = (): Date => {
  const tomorrow_ = new Date();
  tomorrow_.setDate(tomorrow_.getDate() + 1);
  tomorrow_.setHours(0, 0, 0, 0);
  return tomorrow_;
};

export const todayInFrance = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(
    new Date(),
  ); // e.g. '2026-12-16'

export const toDay = (date: Date | string): string =>
  new Intl.DateTimeFormat('en-CA').format(new Date(date));

export default {
  formatFrenchDateForm: 'DD/MM/YYYY',
  formatFrenchDate: dateFormatter.format,
  getDatePlusHours,
  getUTCDate,
  toFormatDDMMYYYY,
  parseForm,
  now,
  subtractDays,
  dateToDashedString,
};
