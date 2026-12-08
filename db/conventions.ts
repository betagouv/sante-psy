import {
  Convention,
  ConventionStatus,
  ConventionTerminationReason,
  ConventionUniversity,
} from '../types/Convention';
import db from './db';
import {
  appointmentsTable,
  conventionsTable,
  universitiesTable,
} from './tables';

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

    // when creating a convention, we assign already existing appointments to it
    await db(appointmentsTable)
      .where({ psychologistId: convention.psychologist_id })
      .andWhere('appointmentDate', '>=', convention.start_date)
      .andWhere('appointmentDate', '<=', convention.end_date)
      .update({ convention_id: convention.id });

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

export const getConventionStatusForPsychologist = async (
  psychologistId: string,
): Promise<ConventionStatus> => {
  try {
    const conventions = await getConventionsByPsychologistId(psychologistId);

    if (conventions.length === 0) {
      return {
        currentConvention: null,
        isRadiated: false,
        activePeriods: [],
      };
    }

    const today = new Date();

    const currentConvention =
      conventions.find(
        (c) => new Date(c.start_date) <= today && new Date(c.end_date) >= today,
      ) ?? null;

    const isRadiated = conventions.some(
      (c) => c.termination_reason === 'radiation',
    );

    const toUniversity = (
      c: ConventionWithUniversity,
    ): ConventionUniversity => ({
      id: c.university_id,
      name: c.university_name,
      billingEmail: c.university_billingEmail,
      emailSSU: c.university_emailSSU,
      address: c.university_address,
      postalCode: c.university_postal_code,
      city: c.university_city,
    });

    const activePeriods = conventions.map((c) => ({
      start_date: c.start_date,
      end_date: c.end_date,
      university: toUniversity(c),
      termination_reason: c.termination_reason,
    }));

    return {
      currentConvention: currentConvention
        ? {
            start_date: currentConvention.start_date,
            end_date: currentConvention.end_date,
            university: toUniversity(currentConvention),
          }
        : null,
      isRadiated,
      activePeriods,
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
