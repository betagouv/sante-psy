import create from '../helper/create';

import { DossierState } from '../../types/DossierState';
import {
  conventionsTable,
  psychologistsTable,
  universitiesTable,
} from '../../db/tables';
import { Knex } from 'knex';

export const mails = [
  'login@beta.gouv.fr',
  'xavier.desoindre@beta.gouv.fr',
  'sandrine.ricardo@beta.gouv.fr',
  'paul.burgun@beta.gouv.fr',
  'lina.cham@beta.gouv.fr',
  'kevin.njock@beta.gouv.fr',
  'vikie.ache@beta.gouv.fr',
  'samy.tolba@beta.gouv.fr',
  'anais.altun@beta.gouv.fr',
  'donia.benharara@beta.gouv.fr',
  'lorraine.tosi@beta.gouv.fr',
  'cyrielle.francais@beta.gouv.fr',
];

const NB_ADDITIONAL_PSYS = 20;
export const seed = async (knex: Knex): Promise<void> => {
  const visiblePsys = [
    ...mails.map((mail) =>
      create.getOnePsy({
        personalEmail: mail,
        createdAt: new Date('2023-01-01T00:00:00Z'),
      }),
    ),
    ...Array.from({ length: NB_ADDITIONAL_PSYS }, () => create.getOnePsy({})),
  ];

  const otherPsys = [
    create.getOnePsy({ personalEmail: 'archived@beta.gouv.fr' }),
    create.getOnePsy({ personalEmail: 'empty@beta.gouv.fr' }),
    create.getOnePsy({
      personalEmail: 'construction@beta.gouv.fr',
      state: DossierState.enConstruction,
    }),
    create.getOnePsy({
      personalEmail: 'refuse@beta.gouv.fr',
      state: DossierState.refuse,
    }),
  ];

  await knex(psychologistsTable).insert([...visiblePsys, ...otherPsys]);
  console.log(
    `inserted ${visiblePsys.length + otherPsys.length} psychologists to psychologistsTable`,
  );

  const [university] = await knex(universitiesTable).select('id').limit(1);
  if (!university) {
    throw new Error(
      'Seed psychologists after universities (no university found)',
    );
  }

  const start = new Date();
  start.setFullYear(start.getFullYear() - 1);
  const end = new Date();
  end.setFullYear(end.getFullYear() + 1);

  await knex(conventionsTable).insert(
    visiblePsys.map((psy) => ({
      psychologist_id: psy.dossierNumber,
      university_id: university.id,
      start_date: start,
      end_date: end,
      initial_end_date: end,
    })),
  );
  console.log(`inserted ${visiblePsys.length} conventions`);
};
