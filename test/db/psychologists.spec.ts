import { assert, expect } from 'chai';
import sinon from 'sinon';
import dbPsychologists from '../../db/psychologists';
import clean from '../helper/clean';
import create from '../helper/create';
import { DossierState } from '../../types/DossierState';

import dotEnv from 'dotenv';

const getAddressCoordinates = require('../../services/getAddressCoordinates');

dotEnv.config();

const LONGITUDE_PARIS = 2.3488;
const LATITUDE_PARIS = 48.85341;
const LONGITUDE_MARSEILLE = 5.38107;
const LATITUDE_MARSEILLE = 43.29695;

describe('DB Psychologists', () => {
  let getAddressCoordinatesStub;

  beforeEach(async () => {
    await clean.universities();
    getAddressCoordinatesStub = sinon
      .stub(getAddressCoordinates, 'default')
      .returns(null);
  });

  afterEach(async () => {
    getAddressCoordinatesStub.restore();
  });

  describe('upsertMany', () => {
    it('should insert one psychologist in PG', async () => {
      const psy = create.getOnePsy();
      await dbPsychologists.upsertMany([psy]);

      const savedPsy = await dbPsychologists.getById(psy.dossierNumber);
      const exist = savedPsy !== undefined;
      exist.should.be.equal(true);
    });

    it('should update one psychologist in PG', async () => {
      // doing a classic insert
      const psy = create.getOnePsy();
      await dbPsychologists.upsertMany([psy]);

      const psyInsert = await dbPsychologists.getById(psy.dossierNumber);
      assert.isNull(psyInsert.updatedAt);

      // we do it twice in a row to update it (field updatedAt will change)
      await dbPsychologists.upsertMany([psy]);
      const psyUpsert = await dbPsychologists.getById(psy.dossierNumber);
      assert.isNotNull(psyUpsert.updatedAt);
    });

    it('should update psy if not self modified', async () => {
      const psyDS = create.getOnePsy();

      // First save psy from DS
      await dbPsychologists.upsertMany([psyDS]);
      const psySPE = await dbPsychologists.getById(psyDS.dossierNumber);
      assert.isNotTrue(psySPE.selfModified);
      assert.isNull(psySPE.updatedAt);
      psySPE.firstNames.should.be.equal(psyDS.firstNames);
      psySPE.region.should.be.equal(psyDS.region);

      // Update from DS (new firstname and new region)
      const newPsyDS = { ...psyDS };
      newPsyDS.firstNames = 'New firstname';
      newPsyDS.region = 'Bretagne';
      await dbPsychologists.upsertMany([newPsyDS]);

      // Assert that data changed are modified in SPE DB
      const updatedPsySPE = await dbPsychologists.getById(psyDS.dossierNumber);
      updatedPsySPE.firstNames.should.be.equal('New firstname');
      updatedPsySPE.region.should.be.equal('Bretagne');
      assert.isFalse(updatedPsySPE.selfModified);
    });

    it('should not update region if self modified', async () => {
      const psyDS = create.getOnePsy();

      // First save psy from DS
      await dbPsychologists.upsertMany([psyDS]);
      const psySPE = await dbPsychologists.getById(psyDS.dossierNumber);
      assert.isFalse(psySPE.selfModified);
      assert.isNull(psySPE.updatedAt);
      psySPE.firstNames.should.be.equal(psyDS.firstNames);
      psySPE.region.should.be.equal(psyDS.region);

      // Update psy in SPE
      psyDS.region = 'Bretagne';
      const nbUpdated = await dbPsychologists.update(psyDS);
      nbUpdated.should.be.equal(1);

      await dbPsychologists.upsertMany([psyDS]);

      // Assert that data didn't changed in SPE DB
      const updatedPsySPE = await dbPsychologists.getById(psyDS.dossierNumber);
      updatedPsySPE.selfModified.should.be.eql(true);
      updatedPsySPE.region.should.be.equal(psyDS.region);
    });

    it('should still update firstname if self modified', async () => {
      const psyDS = create.getOnePsy();

      // First save psy from DS
      await dbPsychologists.upsertMany([psyDS]);
      const psySPE = await dbPsychologists.getById(psyDS.dossierNumber);
      assert.isFalse(psySPE.selfModified);
      assert.isNull(psySPE.updatedAt);
      psySPE.firstNames.should.be.equal(psyDS.firstNames);

      // Update psy in SPE
      const nbUpdated = await dbPsychologists.update(psyDS);
      nbUpdated.should.be.equal(1);

      // Update from DS (new firstname)
      const newPsyDS = { ...psyDS };
      newPsyDS.firstNames = 'New firstname';
      await dbPsychologists.upsertMany([newPsyDS]);

      // Assert that data changed are modified in SPE DB
      const updatedPsySPE = await dbPsychologists.getById(psyDS.dossierNumber);
      updatedPsySPE.selfModified.should.eql(true);
      updatedPsySPE.firstNames.should.be.equal(newPsyDS.firstNames);
    });

    it('should set coordinates when inserting psychologist in PG', async () => {
      const psy = create.getOnePsy();
      getAddressCoordinatesStub.returns({
        longitude: LONGITUDE_PARIS,
        latitude: LATITUDE_PARIS,
      });

      await dbPsychologists.upsertMany([psy]);

      const savedPsy = await dbPsychologists.getById(psy.dossierNumber);
      savedPsy.longitude.should.be.equal(LONGITUDE_PARIS);
      savedPsy.latitude.should.be.equal(LATITUDE_PARIS);
    });

    it('should update psy coordinates if address changed', async () => {
      getAddressCoordinatesStub
        .onFirstCall()
        .returns({ longitude: LONGITUDE_PARIS, latitude: LATITUDE_PARIS })
        .onSecondCall()
        .returns({
          longitude: LONGITUDE_MARSEILLE,
          latitude: LATITUDE_MARSEILLE,
        });

      // First save psy from DS
      const psyDS = create.getOnePsy();

      await dbPsychologists.upsertMany([psyDS]);
      const psySPE = await dbPsychologists.getById(psyDS.dossierNumber);
      psySPE.address.should.be.equal(psyDS.address);
      psySPE.longitude.should.be.equal(LONGITUDE_PARIS);
      psySPE.latitude.should.be.equal(LATITUDE_PARIS);

      // Update from DS (new address)
      const newPsyDS = { ...psyDS };
      newPsyDS.address = '1 rue du Pôle Nord';
      await dbPsychologists.upsertMany([newPsyDS]);

      // Assert that data changed are modified in SPE DB
      const updatedPsySPE = await dbPsychologists.getById(psyDS.dossierNumber);
      updatedPsySPE.address.should.be.equal('1 rue du Pôle Nord');
      updatedPsySPE.longitude.should.be.equal(LONGITUDE_MARSEILLE);
      updatedPsySPE.latitude.should.be.equal(LATITUDE_MARSEILLE);
    });
  });

  describe('getAcceptedByEmail', () => {
    it('should return a psy if we enter a known login email', async () => {
      const psy = await create.insertOnePsy();
      const result = await dbPsychologists.getAcceptedByEmail(
        psy.personalEmail,
      );
      result.email.should.be.equal(psy.email);
      result.personalEmail.should.be.equal(psy.personalEmail);
    });

    it('should return a psy if we enter a known login email capitalized', async () => {
      const psy = await create.insertOnePsy();
      const result = await dbPsychologists.getAcceptedByEmail(
        psy.personalEmail.toUpperCase(),
      );
      result.email.should.be.equal(psy.email);
      result.personalEmail.should.be.equal(psy.personalEmail);
    });

    it('should return undefined if we enter a unknown email', async () => {
      const unknownPsy = await dbPsychologists.getAcceptedByEmail(
        'unknown@unknown.org',
      );

      assert.isUndefined(unknownPsy);
    });

    it("should return undefined if we dont use 'personalEmail' but 'email' as the login", async () => {
      const psy = await create.insertOnePsy({
        personalEmail: 'personal.email@email.com',
      });
      // psy.email won't match personalEmail
      const unknownPsy = await dbPsychologists.getAcceptedByEmail(psy.email);
      assert.isUndefined(unknownPsy);
    });

    it('should return undefined if known email but not accepte state', async () => {
      const psy = await create.insertOnePsy({
        personalEmail: 'loginemail@beta.gouv.fr',
        state: DossierState.sansSuite,
      });
      const unknownPsy = await dbPsychologists.getAcceptedByEmail(
        psy.personalEmail,
      );
      assert.isUndefined(unknownPsy);
    });

    it('should return undefined if known email but enConstruction state', async () => {
      const psy = await create.insertOnePsy({
        personalEmail: 'loginemail@beta.gouv.fr',
        state: DossierState.enConstruction,
      });
      const unknownPsy = await dbPsychologists.getAcceptedByEmail(
        psy.personalEmail,
      );
      assert.isUndefined(unknownPsy);
    });

    it('should return undefined if known email but enInstruction state', async () => {
      const psy = await create.insertOnePsy({
        personalEmail: 'loginemail@beta.gouv.fr',
        state: DossierState.enInstruction,
      });
      const unknownPsy = await dbPsychologists.getAcceptedByEmail(
        psy.personalEmail,
      );
      assert.isUndefined(unknownPsy);
    });

    it('should return undefined if known email but refusé state', async () => {
      const psy = await create.insertOnePsy({
        personalEmail: 'loginemail@beta.gouv.fr',
        state: DossierState.refuse,
      });
      const unknownPsy = await dbPsychologists.getAcceptedByEmail(
        psy.personalEmail,
      );
      assert.isUndefined(unknownPsy);
    });
  });

  describe('getNotYetAcceptedByEmail', () => {
    it('should return a psy if we enter a known login email enConstruction', async () => {
      const psy = await create.insertOnePsy({
        personalEmail: 'loginemail@beta.gouv.fr',
        state: DossierState.enConstruction,
      });
      const result = await dbPsychologists.getNotYetAcceptedByEmail(
        psy.personalEmail,
      );
      result.email.should.be.equal(psy.email);
      result.personalEmail.should.be.equal(psy.personalEmail);
    });

    it('should return a psy if we enter a known login email enInstruction', async () => {
      const psy = await create.insertOnePsy({
        personalEmail: 'loginemail@beta.gouv.fr',
        state: DossierState.enInstruction,
      });
      const result = await dbPsychologists.getNotYetAcceptedByEmail(
        psy.personalEmail,
      );
      result.email.should.be.equal(psy.email);
      result.personalEmail.should.be.equal(psy.personalEmail);
    });

    it('should return undefined if we enter a known login email accepted', async () => {
      const psy = await create.insertOnePsy({
        personalEmail: 'loginemail@beta.gouv.fr',
        state: DossierState.accepte,
      });
      const result = await dbPsychologists.getNotYetAcceptedByEmail(
        psy.personalEmail,
      );
      assert.isUndefined(result);
    });
  });

  describe('getById', () => {
    it('should return null if does not exist', async () => {
      const unknownPsyId = '390e285c-ed4a-4ce4-ac30-59bb3adf0123';

      const returnedPsy = await dbPsychologists.getById(unknownPsyId);

      expect(returnedPsy).to.be.undefined;
    });

    it('should return psychologist if exists', async () => {
      const psy = create.getOnePsy();
      await dbPsychologists.upsertMany([psy]);

      const returnedPsy = await dbPsychologists.getById(psy.dossierNumber);

      expect(returnedPsy).to.exist;
      expect(returnedPsy.email).to.eql(psy.email);
      expect(returnedPsy.address).to.eql(psy.address);
      expect(returnedPsy.region).to.eql(psy.region);
      expect(returnedPsy.departement).to.eql(psy.departement);
    });
  });

  describe('update', () => {
    it('should do nothing if psychologist does not exist', async () => {
      const psy = create.getOnePsy();

      const nbUpdated = await dbPsychologists.update(psy);
      nbUpdated.should.be.equal(0);
    });

    it('should update psychologist if exist', async () => {
      const psy = create.getOnePsy();
      await dbPsychologists.upsertMany([psy]);
      expect(psy.updatedAt).to.be.undefined;

      const newEmail = 'new@email.fr';
      psy.email = newEmail;
      const nbUpdated = await dbPsychologists.update(psy);
      nbUpdated.should.be.equal(1);

      const updatedPsy = await dbPsychologists.getById(psy.dossierNumber);
      expect(updatedPsy.email).to.equal(newEmail);
      expect(updatedPsy.updatedAt).to.not.be.null;
      expect(updatedPsy.selfModified).to.be.true;
    });
  });
});
