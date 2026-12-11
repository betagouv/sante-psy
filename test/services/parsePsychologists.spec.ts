import { dossier } from '../dossier';
import uuid from '../../utils/uuid';
import { DossierState } from '../../types/DossierState';
import parsePsychologists from '../../services/demarchesSimplifiees/parsePsychologists';

import dotEnv from 'dotenv';

dotEnv.config();

describe('parsePsychologists', () => {
  it('should return an array of psychologists from a JSON', async () => {
    const apiResponse = dossier;

    // @ts-expect-error => test
    const output = parsePsychologists(apiResponse);
    // eslint-disable-next-line max-len
    const description =
      'Le Lorem Ipsum est simplement du faux texte employé dans la composition et la mise en page avant impression.';
    const result = [
      {
        dossierNumber: uuid.getUuidDossierNumber(1),
        title: 'M',
        lastName: 'Last',
        firstNames: 'First',
        state: DossierState.accepte,
        adeli: '829302942',
        acceptationDate: new Date('2020-01-02'),
        address: 'SSR CL AL SOLA 66110 MONTBOLO',
        departement: '14 - Calvados',
        region: 'Normandie',
        diploma: 'Psychologie clinique de la santé',
        diplomaYear: '05 février 2002',
        phone: '0468396600',
        email: 'psychologue.test@beta.gouv.fr',
        personalEmail: 'loginemail@beta.gouv.fr',
        website: 'beta.gouv.fr',
        teleconsultation: true,
        description,
        // eslint-disable-next-line max-len
        training:
          '["Connaissance et pratique des outils diagnostic psychologique"]',
        languages: 'Français ,Anglais, et Espagnol',
      },
      {
        dossierNumber: uuid.getUuidDossierNumber(2),
        title: 'M',
        lastName: '2ème',
        firstNames: 'Personne',
        state: DossierState.accepte,
        adeli: '829302942',
        address: 'SSR CL AL SOLA 66110 MONTBOLO',
        departement: '14 - Calvados',
        region: 'Normandie',
        phone: '0468396600',
        diploma: 'Psychologie clinique de la santé',
        diplomaYear: '05 février 2002',
        email: 'psychologue.test@beta.gouv.fr',
        personalEmail: 'loginEmail2@beta.gouv.fr',
        website: 'beta.gouv.fr',
        teleconsultation: false,
        description,
        // eslint-disable-next-line max-len
        training:
          '["Connaissance et pratique des outils diagnostic psychologique"]',
        languages: 'Français ,Anglais, et Espagnol',
      },
    ];

    output.should.eql(result);
  });
});
