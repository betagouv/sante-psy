import {
  Convention,
  ConventionStatus,
  ConventionTerminationReason,
  ConventionUniversity,
} from '../types/Convention';
import { getFirstDayOfLastMonth, toDay, todayInFrance } from '../utils/date';
import db from './db';
import { conventionsTable, universitiesTable } from './tables';

type CreateConventionParams = {
  psychologistId: string;
  universityId: string;
  startDate: Date;
  endDate: Date;
  initialEndDate?: Date;
  previousConventionId?: string | null;
  name?: string | null;
  terminationReason?: ConventionTerminationReason | null;
  comment?: string | null;
};

export const createConvention = async ({
  psychologistId,
  universityId,
  startDate,
  endDate,
  initialEndDate,
  previousConventionId = null,
  name = null,
  terminationReason = null,
  comment = null,
}: CreateConventionParams): Promise<Convention> => {
  try {
    const [convention] = (await db(conventionsTable)
      .insert({
        psychologist_id: psychologistId,
        university_id: universityId,
        start_date: startDate,
        end_date: endDate,
        initial_end_date: initialEndDate ?? endDate,
        previous_convention_id: previousConventionId,
        name,
        termination_reason: terminationReason,
        comment,
      })
      .returning('*')) as Convention[];

    return convention;
  } catch (err) {
    console.error('Error while creating convention', err);
    throw err;
  }
};

type NewConvention = {
  psychologistId: string;
  universityId: string;
  startDate: Date;
  endDate: Date;
  name: string;
};

export const replaceAllConventions = async (
  conventions: NewConvention[],
): Promise<{ deletedCount: number; createdCount: number }> =>
  db.transaction(async (trx) => {
    const deletedCount = await trx(conventionsTable).del();

    await trx.batchInsert(
      conventionsTable,
      conventions.map((c) => ({
        psychologist_id: c.psychologistId,
        university_id: c.universityId,
        start_date: c.startDate,
        end_date: c.endDate,
        initial_end_date: c.endDate,
        previous_convention_id: null,
        name: c.name,
        termination_reason: null,
        comment: null,
      })),
      500,
    );

    return { deletedCount, createdCount: conventions.length };
  });

export const getConventionById = async (
  id: string,
): Promise<Convention | undefined> => {
  try {
    return await db(conventionsTable).where({ id }).first();
  } catch (err) {
    console.error('Error while getting convention by id', err);
    throw new Error('Erreur lors de la récupération de la convention');
  }
};

type ConventionWithUniversity = Convention & {
  university_name: string;
  university_billingEmail: string;
  university_emailSSU: string;
  university_address: string;
  university_postal_code: string;
  university_city: string;
};

const getConventionsByPsychologistId = async (
  psychologistId: string,
): Promise<ConventionWithUniversity[]> => {
  try {
    return await db(conventionsTable)
      .where({ psychologist_id: psychologistId })
      .join(
        universitiesTable,
        `${conventionsTable}.university_id`,
        `${universitiesTable}.id`,
      )
      .select(
        `${conventionsTable}.*`,
        `${universitiesTable}.id as university_id`,
        `${universitiesTable}.name as university_name`,
        `${universitiesTable}.address as university_address`,
        `${universitiesTable}.billingEmail as university_billingEmail`,
        `${universitiesTable}.postal_code as university_postal_code`,
        `${universitiesTable}.city as university_city`,
        `${universitiesTable}.emailSSU as university_emailSSU`,
      )
      .orderBy(`${conventionsTable}.start_date`, 'desc');
  } catch (err) {
    console.error('Error while getting conventions by psychologist id', err);
    throw new Error('Erreur lors de la récupération des conventions');
  }
};

const toUniversity = (c: ConventionWithUniversity): ConventionUniversity => ({
  id: c.university_id,
  name: c.university_name,
  billingEmail: c.university_billingEmail,
  emailSSU: c.university_emailSSU,
  address: c.university_address,
  postalCode: c.university_postal_code,
  city: c.university_city,
});

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
const toPeriod = (c: ConventionWithUniversity) => ({
  id: c.id,
  start_date: c.start_date,
  end_date: c.end_date,
  university: toUniversity(c),
  termination_reason: c.termination_reason,
});

export const getConventionStatusForPsychologist = async (
  psychologistId: string,
): Promise<ConventionStatus> => {
  try {
    const conventions = await getConventionsByPsychologistId(psychologistId);
    const today = todayInFrance();
    const limitDay = toDay(getFirstDayOfLastMonth());

    // conventions already started, sorted by start date DESC (most recent first)
    const startedConventions = conventions
      .filter((c) => toDay(c.start_date) <= today)
      .sort((c1, c2) =>
        toDay(c2.start_date).localeCompare(toDay(c1.start_date)),
      );

    const currentConvention = startedConventions.find(
      (c) => toDay(c.end_date) >= today,
    );

    // most recently ended first
    const [lastActiveConvention] = conventions
      .filter((c) => toDay(c.end_date) < today)
      .sort((c1, c2) => toDay(c2.end_date).localeCompare(toDay(c1.end_date)));

    return {
      currentConvention: currentConvention
        ? { ...toPeriod(currentConvention), termination_reason: null }
        : null,
      lastActiveConvention: lastActiveConvention
        ? toPeriod(lastActiveConvention)
        : null,
      isRadiated: conventions.some((c) => c.termination_reason === 'radiation'),
      activePeriods: startedConventions.map(toPeriod),
      hadRecentConvention: startedConventions.some(
        (c) => toDay(c.end_date) >= limitDay,
      ),
    };
  } catch (err) {
    console.error(
      'Error while getting convention status for psychologist',
      err,
    );
    throw new Error(
      'Erreur lors de la récupération du statut de la convention',
    );
  }
};

export const getActiveConventionForPsyAtDate = async (
  psychologistId: string,
  date: Date,
): Promise<Convention | undefined> =>
  db(conventionsTable)
    .where({ psychologist_id: psychologistId })
    .where('start_date', '<=', date)
    .where('end_date', '>=', date)
    .first();
