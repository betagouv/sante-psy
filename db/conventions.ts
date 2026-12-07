import { Convention, ConventionTerminationReason } from '../types/Convention';
import db from './db';
import { conventionsTable } from './tables';

export const CONVENTION_REQUIRED_FROM = new Date('2027-01-01');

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

export const getConventionsByPsychologistId = async (
  psychologistId: string,
): Promise<Convention[]> => {
  try {
    return await db(conventionsTable)
      .where({ psychologist_id: psychologistId })
      .orderBy('start_date', 'desc');
  } catch (err) {
    console.error('Error while getting conventions by psychologist id', err);
    throw new Error('Erreur lors de la récupération des conventions');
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
