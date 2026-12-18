import date from '../utils/date';
import { universitiesTable } from './tables';
import db from './db';
import { University } from '../types/University';

const upsertMany = async (universitiesList: University[]): Promise<void> => {
  console.debug(`UPSERT of ${universitiesList.length} universities....`);
  const updatedAt = date.now(); // use to perform UPSERT in PG

  const upsertArray = universitiesList.map((university) => {
    const upsertingKey = 'id';

    try {
      return db(universitiesTable)
        .insert(university)
        .onConflict(upsertingKey)
        .merge({
          // update every field and add updatedAt
          name: university.name,
          emailSSU: university.emailSSU,
          emailUniversity: university.emailUniversity,
          billingEmail: university.billingEmail,
          updatedAt,
        });
    } catch (err) {
      console.error(`Error to insert ${university}`, err);
      return Promise.resolve([]);
    }
  });

  await Promise.all(upsertArray);
  console.debug('UPSERT universities done');
};

const getById = async (universityId: string): Promise<University> => {
  try {
    return db(universitiesTable).where('id', universityId).first();
  } catch (err) {
    console.error("Erreur de récupération de l'université", err);
    throw new Error("Erreur de récupération de l'université");
  }
};

const getAll = async (): Promise<University[]> => {
  try {
    return db(universitiesTable);
  } catch (err) {
    console.error('Impossible de récupérer les universités', err);
    throw new Error('Impossible de récupérer les universités');
  }
};

const insertByName = async (name: string): Promise<University> => {
  try {
    const universityArray = await db(universitiesTable)
      .insert({
        name,
      })
      .returning('*');
    return universityArray[0];
  } catch (err) {
    console.error("Erreur de sauvegarde de l'université", err);
    throw new Error("Erreur de sauvegarde de l'université");
  }
};

const getEmailsTo = (university: University): string | undefined => {
  if (university.emailUniversity) {
    return university.emailUniversity.split(' ; ').join(',');
  }
  return university.emailSSU
    ? university.emailSSU.split(' ; ').join(',')
    : undefined;
};

export default {
  upsertMany,
  getById,
  getAll,
  getEmailsTo,
  insertByName,
};
