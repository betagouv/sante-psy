import { Knex } from 'knex';
import {
  appointmentsTable,
  loginTokenTable,
  patientsTable,
  psychologistsTable,
  universitiesTable,
  lastConnectionsTable,
  lastConnectionsStudentsTable,
  studentsTable,
  studentsNewsletterTable,
  conventionsTable,
} from '../../db/tables';

// eslint-disable-next-line import/prefer-default-export
export const seed = async (knex: Knex): Promise<void> => {
  console.log('Clean database information');

  await knex(lastConnectionsTable).del();
  await knex(lastConnectionsStudentsTable).del();
  await knex(loginTokenTable).del();
  await knex(appointmentsTable).del();
  await knex(patientsTable).del();
  await knex(conventionsTable).del();
  await knex(psychologistsTable).del();
  await knex(universitiesTable).del();
  await knex(studentsTable).del();
  await knex(studentsNewsletterTable).del();
};
