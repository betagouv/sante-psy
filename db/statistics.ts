// eslint-disable-next-line import/no-unresolved
import { Registry } from 'knex/types/result';
import { DossierState } from '../types/DossierState';
import { appointmentsTable, patientsTable, psychologistsTable } from './tables';
import db from './db';
import { applyVisibilityRules } from './psychologists';

const getPsychologistCount = (additionalCriteria = {}): Promise<Registry[]> =>
  applyVisibilityRules(
    db(psychologistsTable).where({
      state: DossierState.accepte,
      ...additionalCriteria,
    }),
  ).count('dossierNumber');

const getAvailablePsychologistCount = (): Promise<Registry[]> =>
  getPsychologistCount();

const getTeleconsultPsyCount = (): Promise<Registry[]> =>
  getPsychologistCount({ teleconsultation: true });

const getPatientCount = (): Promise<Registry[]> =>
  db(patientsTable).where({ deleted: false }).count('id');

const getAppointmentCount = (): Promise<Registry[]> =>
  db(appointmentsTable).where({ deleted: false }).count('id');

export {
  getAppointmentCount,
  getAvailablePsychologistCount,
  getPatientCount,
  getTeleconsultPsyCount,
};
