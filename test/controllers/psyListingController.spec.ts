import chai, { expect } from 'chai';
import app from '../../index';
import clean from '../helper/clean';
import create from '../helper/create';
import { University } from '../../types/University';
import { Psychologist } from '../../types/Psychologist';
import { createConvention } from '../../db/conventions';

const daysFromNow = (days: number): Date => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};

describe('psyListingController', () => {
  let psyActive1;
  let psyActive2;
  let university;

  before(async () => {
    await clean.psychologists();
    university = await create.createUniversity();

    psyActive1 = await create.insertOnePsy({
      personalEmail: 'active1@beta.gouv.fr',
      firstNames: 'Victor',
      lastName: 'Hugo',
      description: 'Psychologue spécialisé en anxiété',
      languages: 'français, anglais, arabe',
    });
    psyActive2 = await create.insertOnePsy({
      personalEmail: 'active2@beta.gouv.fr',
      firstNames: 'Amantine Aurore Lucile',
      lastName: 'Dupin',
      useFirstNames: 'Géorgïe',
      useLastName: 'Sand',
      description: 'Psychologue en gestion du stress et amie de Victor',
      languages: 'Francais, espagnol',
    });
    await createConvention({
      psychologistId: psyActive1.dossierNumber,
      universityId: university.id,
      startDate: daysFromNow(-30),
      endDate: daysFromNow(30),
    });
    await createConvention({
      psychologistId: psyActive2.dossierNumber,
      universityId: university.id,
      startDate: daysFromNow(-30),
      endDate: daysFromNow(30),
    });
  });

  describe('find visible psys in annuaire (reduced)', () => {
    it('should return all visible psys', async () => {
      const res = await chai
        .request(app)
        .get('/api/trouver-un-psychologue/reduced');

      expect(res.status).to.equal(200);
      expect(res.body).to.have.length(2);

      const resultPsyActive1 = res.body.find(
        (item) => item.dossierNumber === psyActive1.dossierNumber,
      );
      expect(resultPsyActive1.firstNames).to.equals('Victor');
      expect(resultPsyActive1.lastName).to.equals('Hugo');

      const resultPsyActive2 = res.body.find(
        (item) => item.dossierNumber === psyActive2.dossierNumber,
      );
      expect(resultPsyActive2.firstNames).to.equals('Géorgïe');
      expect(resultPsyActive2.lastName).to.equals('Sand');

      const expectedKeys = [
        'dossierNumber',
        'firstNames',
        'lastName',
        'teleconsultation',
        'departement',
        'region',
        'address',
        'longitude',
        'latitude',
        'city',
        'postcode',
        'otherAddress',
        'otherLongitude',
        'otherLatitude',
        'otherCity',
        'otherPostcode',
        'languages',
        'email',
        'phone',
        'description',
      ];
      expect(resultPsyActive1).to.have.all.keys(expectedKeys);
      expect(resultPsyActive2).to.have.all.keys(expectedKeys);
    });

    it('should filter psy by name', async () => {
      const res = await chai
        .request(app)
        .get('/api/trouver-un-psychologue/reduced')
        .query({ filters: { nameAndSpeciality: 'georgie' } });

      expect(res.status).to.equal(200);
      expect(res.body).to.have.length(1);
      expect(res.body[0].dossierNumber).to.equals(psyActive2.dossierNumber);
      expect(res.body[0].firstNames).to.equals('Géorgïe');
      expect(res.body[0].lastName).to.equals('Sand');
    });

    it('should filter psy by speciality', async () => {
      const res = await chai
        .request(app)
        .get('/api/trouver-un-psychologue/reduced')
        .query({ filters: { nameAndSpeciality: 'Anxiete' } });

      expect(res.status).to.equal(200);
      expect(res.body).to.have.length(1);
      expect(res.body[0].dossierNumber).to.equals(psyActive1.dossierNumber);
      expect(res.body[0].description).to.include('anxiété');
    });

    it('should filter psy by name and speciality', async () => {
      const res = await chai
        .request(app)
        .get('/api/trouver-un-psychologue/reduced')
        .query({ filters: { nameAndSpeciality: 'victor' } });

      expect(res.status).to.equal(200);
      expect(res.body).to.have.length(2);
    });

    it('should only return if contains all keywords', async () => {
      const res = await chai
        .request(app)
        .get('/api/trouver-un-psychologue/reduced')
        .query({ filters: { nameAndSpeciality: 'victor anxiete' } });

      expect(res.status).to.equal(200);
      expect(res.body).to.have.length(1);
      expect(res.body[0].dossierNumber).to.equals(psyActive1.dossierNumber);
      expect(res.body[0].description).to.include('anxiété');
    });

    it('should filter psy by languages', async () => {
      const res = await chai
        .request(app)
        .get('/api/trouver-un-psychologue/reduced')
        .query({ filters: { language: 'arabe' } });

      expect(res.status).to.equal(200);
      expect(res.body).to.have.length(1);
    });
  });

  describe('find visible psys in annuaire (full)', () => {
    it('should return all visible psy', async () => {
      const res = await chai.request(app).get('/api/trouver-un-psychologue');

      expect(res.status).to.equal(200);
      expect(res.body).to.have.length(2);
      const resDossierNumbers = res.body.map((p) => p.dossierNumber);
      expect(resDossierNumbers).to.have.members([
        psyActive1.dossierNumber,
        psyActive2.dossierNumber,
      ]);
      expect(res.body[0]).to.have.all.keys([
        'dossierNumber',
        'title',
        'firstNames',
        'lastName',
        'teleconsultation',
        'departement',
        'region',
        'address',
        'longitude',
        'latitude',
        'city',
        'postcode',
        'otherAddress',
        'otherLongitude',
        'otherLatitude',
        'otherCity',
        'otherPostcode',
        'adeli',
        'description',
        'email',
        'languages',
        'phone',
        'website',
        'appointmentLink',
        'useFirstNames',
        'useLastName',
        'diploma',
        'diplomaYear',
      ]);
    });
  });

  describe('visibility rules (inactiveUntil + convention)', () => {
    let university: University;

    const addActiveConvention = async (psy: Psychologist) =>
      createConvention({
        psychologistId: psy.dossierNumber,
        universityId: university.id,
        startDate: daysFromNow(-30),
        endDate: daysFromNow(30),
      });

    const getVisibleDossierNumbers = async (): Promise<string[]> => {
      const res = await chai.request(app).get('/api/trouver-un-psychologue');
      expect(res.status).to.equal(200);
      return res.body.map((p) => p.dossierNumber);
    };

    beforeEach(async () => {
      await clean.psychologists();
      university = await create.createUniversity();
    });

    afterEach(async () => {
      await clean.psychologists();
    });

    it('should not return a psy with inactiveUntil in the future', async () => {
      const psy = await create.insertOnePsy({
        personalEmail: 'future@beta.gouv.fr',
        invisibleUntil: daysFromNow(10),
      });
      await addActiveConvention(psy);

      expect(await getVisibleDossierNumbers()).to.not.include(
        psy.dossierNumber,
      );
    });

    it('should return a psy with inactiveUntil null', async () => {
      const psy = await create.insertOnePsy({
        personalEmail: 'null@beta.gouv.fr',
        invisibleUntil: null,
      });
      await addActiveConvention(psy);

      expect(await getVisibleDossierNumbers()).to.include(psy.dossierNumber);
    });

    it('should return a psy with inactiveUntil in the past', async () => {
      const psy = await create.insertOnePsy({
        personalEmail: 'past@beta.gouv.fr',
        invisibleUntil: daysFromNow(-10),
      });
      await addActiveConvention(psy);

      expect(await getVisibleDossierNumbers()).to.include(psy.dossierNumber);
    });

    it('should not return a psy without any convention', async () => {
      const psy = await create.insertOnePsy({
        personalEmail: 'noconvention@beta.gouv.fr',
        invisibleUntil: null,
      });

      expect(await getVisibleDossierNumbers()).to.not.include(
        psy.dossierNumber,
      );
    });

    it('should not return a psy whose convention is over', async () => {
      const psy = await create.insertOnePsy({
        personalEmail: 'expired@beta.gouv.fr',
      });
      await createConvention({
        psychologistId: psy.dossierNumber,
        universityId: university.id,
        startDate: daysFromNow(-60),
        endDate: daysFromNow(-1),
      });

      expect(await getVisibleDossierNumbers()).to.not.include(
        psy.dossierNumber,
      );
    });

    it('should not return a psy whose convention has not started yet', async () => {
      const psy = await create.insertOnePsy({
        personalEmail: 'notstarted@beta.gouv.fr',
      });
      await createConvention({
        psychologistId: psy.dossierNumber,
        universityId: university.id,
        startDate: daysFromNow(1),
        endDate: daysFromNow(60),
      });

      expect(await getVisibleDossierNumbers()).to.not.include(
        psy.dossierNumber,
      );
    });

    it('should return a psy with an active convention among past ones', async () => {
      const psy = await create.insertOnePsy({
        personalEmail: 'mixed@beta.gouv.fr',
      });
      await createConvention({
        psychologistId: psy.dossierNumber,
        universityId: university.id,
        startDate: daysFromNow(-400),
        endDate: daysFromNow(-200),
      });
      await addActiveConvention(psy);

      expect(await getVisibleDossierNumbers()).to.include(psy.dossierNumber);
    });

    it('should apply the same rules to the reduced listing', async () => {
      const visible = await create.insertOnePsy({
        personalEmail: 'visible@beta.gouv.fr',
      });
      await addActiveConvention(visible);

      const hidden = await create.insertOnePsy({
        personalEmail: 'hidden@beta.gouv.fr',
        invisibleUntil: daysFromNow(10),
      });
      await addActiveConvention(hidden);

      const res = await chai
        .request(app)
        .get('/api/trouver-un-psychologue/reduced');
      const ids = res.body.map((p) => p.dossierNumber);

      expect(res.status).to.equal(200);
      expect(ids).to.include(visible.dossierNumber);
      expect(ids).to.not.include(hidden.dossierNumber);
    });
  });
});
