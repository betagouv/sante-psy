import {
  appointmentsTable,
  patientsTable,
  psychologistsTable,
  dsApiCursorTable,
  loginTokenTable,
  universitiesTable,
  suspensionReasonsTable,
  lastConnectionsTable,
  studentsNewsletterTable,
  studentsTable,
  conventionsTable,
  lastConnectionsStudentsTable,
} from '../../db/tables';
import db from '../../db/db';

const dataCursor = async (): Promise<void> => {
  await db(dsApiCursorTable).del();
};

const dataToken = async (): Promise<void> => {
  await db(loginTokenTable).del();
};

const appointments = async (): Promise<void> => {
  await db(appointmentsTable).del();
};

const patients = async (): Promise<void> => {
  await appointments();
  await db(patientsTable).del();
};

const studentsNewsletter = async (): Promise<void> => {
  await db(studentsNewsletterTable).del();
};

const psychologists = async (): Promise<void> => {
  await patients();
  await db(lastConnectionsTable).del();
  await db(suspensionReasonsTable).del();
  await db(psychologistsTable).del();
};

const students = async (): Promise<void> => {
  await db(lastConnectionsStudentsTable).del();
  await db(studentsTable).del();
};

const universities = async (): Promise<void> => {
  await psychologists();
  await db(universitiesTable).del();
};

export const cleanConventions = async (): Promise<void> => {
  await db(conventionsTable).del();
};

export default {
  dataCursor,
  dataToken,
  patients,
  appointments,
  psychologists,
  universities,
  students,
  studentsNewsletter,
};
