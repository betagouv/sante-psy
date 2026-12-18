import chai, { expect } from 'chai';
import sinon from 'sinon';
import { v4 as uuidv4 } from 'uuid';
import cookie from '../../utils/cookie';
import app from '../../index';
import clean from '../helper/clean';
import create from '../helper/create';
import dbPsychologists from '../../db/psychologists';
import {
  INVALID_ADDRESS_FORMAT,
  MANDATORY_POSTCODE,
  FIND_STUDENT_MESSAGE_ALREADY_PATIENT,
  FIND_STUDENT_MESSAGE_STUDENT_DOES_NOT_EXIST,
  FIND_STUDENT_MESSAGE_STUDENT_EXISTS,
} from '../../controllers/psyProfileController';
import dbPatients from '../../db/patients';
import { Psychologist } from '../../types/Psychologist';
import date from '../../utils/date';
import { createConvention } from '../../db/conventions';

const getAddressCoordinates = require('../../services/getAddressCoordinates');

describe('psyProfileController', () => {
  describe('get psy profile', () => {
    beforeEach(async () => {
      await clean.psychologists();
    });

    afterEach(async () => {
      await clean.psychologists();
    });

    const checkProfile = (actual, expected, shouldBeComplete) => {
      const expectedKeys = [
        'firstNames',
        'lastName',
        'email',
        'phone',
        'website',
        'appointmentLink',
        'adeli',
        'teleconsultation',
        'description',
        'languages',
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
        'departement',
        'region',
      ];

      if (shouldBeComplete) {
        expectedKeys.push('personalEmail');
      }

      expect(actual).to.be.an('object').that.has.all.keys(expectedKeys);
      expect(actual.firstNames).to.eql(expected.firstNames);
      expect(actual.lastName).to.eql(expected.lastName);
      expect(actual.email).to.eql(expected.email);
      expect(actual.phone).to.eql(expected.phone);
      expect(actual.website).to.eql(expected.website);
      expect(actual.appointmentLink).to.eql(expected.appointmentLink);
      expect(actual.adeli).to.eql(expected.adeli);
      expect(actual.teleconsultation).to.eql(expected.teleconsultation);
      expect(actual.description).to.eql(expected.description);
      expect(actual.languages).to.eql(expected.languages);
      expect(actual.address).to.eql(expected.address);
      expect(actual.longitude).to.eql(expected.longitude);
      expect(actual.latitude).to.eql(expected.latitude);
      expect(actual.departement).to.eql(expected.departement);
      expect(actual.region).to.eql(expected.region);

      if (shouldBeComplete) {
        expect(actual.personalEmail).to.eql(expected.personalEmail);
      }
    };

    it('should return basic info if user is not logged in', async () => {
      const psy = await create.insertOnePsy();
      const university = await create.createUniversity();
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 1);

      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + 1);
      await createConvention({
        psychologistId: psy.dossierNumber,
        universityId: university.id,
        startDate,
        endDate,
      });

      return chai
        .request(app)
        .get(`/api/psychologist/${psy.dossierNumber}`)
        .then(async (res) => {
          res.status.should.equal(200);
          checkProfile(res.body, psy, false);
        });
    });

    it('should return basic info if user is logged in but ask for someone else', async () => {
      const psy = await create.insertOnePsy();

      return chai
        .request(app)
        .get(`/api/psychologist/${psy.dossierNumber}`)
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser(uuidv4(), 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .then(async (res) => {
          res.status.should.equal(200);
          checkProfile(res.body, psy, false);
        });
    });

    it('should return full psy profile if connected', async () => {
      const psy = await create.insertOnePsy();

      return chai
        .request(app)
        .get(`/api/psychologist/${psy.dossierNumber}`)
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser(psy.dossierNumber, 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .then(async (res) => {
          res.status.should.equal(200);
          checkProfile(res.body, psy, true);
        });
    });

    it('should fail if param is not a uuid', async () => {
      const invalidUuid = 'yakalelo.com';

      return chai
        .request(app)
        .get(`/api/psychologist/${invalidUuid}`)
        .then(async (res) => {
          res.status.should.equal(400);
          res.body.message.should.equal(
            'Vous devez spécifier un identifiant valide.',
          );
        });
    });

    it('should return use first and last names if exists', async () => {
      const psy = await create.insertOnePsy({
        useFirstNames: 'Georges',
        useLastName: 'Sand',
      });

      const university = await create.createUniversity();
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 1);

      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + 1);
      await createConvention({
        psychologistId: psy.dossierNumber,
        universityId: university.id,
        startDate,
        endDate,
      });

      return chai
        .request(app)
        .get(`/api/psychologist/${psy.dossierNumber}`)
        .then(async (res) => {
          res.status.should.equal(200);
          expect(res.body.firstNames).to.eql('Georges');
          expect(res.body.lastName).to.eql('Sand');
        });
    });
  });

  describe('update psy profile - input validation', () => {
    let updatePsyStub;

    beforeEach(async () => {
      updatePsyStub = sinon.stub(dbPsychologists, 'update');
      return Promise.resolve();
    });

    afterEach(async () => {
      updatePsyStub.restore();
      return Promise.resolve();
    });

    const shouldFailUpdatePsyInputValidation = async (postData, message) => {
      const psy = {
        dossierNumber: '9a42d12f-8328-4545-8da3-11250f876146',
        email: 'prenom.nom@beta.gouv.fr',
      };

      const res = await chai
        .request(app)
        .put(`/api/psychologist/${psy.dossierNumber}`)
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser(psy.dossierNumber, 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .send(postData);

      sinon.assert.notCalled(updatePsyStub);

      res.status.should.equal(400);
      res.body.message.should.include(message);
    };

    it('should refuse empty personalEmail', async () => {
      await shouldFailUpdatePsyInputValidation(
        {
          email: 'public@email.com',
          address: {
            address: '1 rue du Pôle Nord',
            departement: '59 - Nord',
            postcode: '59000',
          },
          phone: '01 02 03 04 05',
          website: 'https://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          teleconsultation: true,
          languages: 'Français, Anglais',
          // no personalEmail
        },
        'Vous devez spécifier un email valide.',
      );
    });

    it('should refuse whitespace personalEmail', async () => {
      await shouldFailUpdatePsyInputValidation(
        {
          email: 'public@email.com',
          address: {
            address: '1 rue du Pôle Nord',
            departement: '59 - Nord',
            postcode: '59000',
          },
          phone: '01 02 03 04 05',
          website: 'https://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          teleconsultation: true,
          languages: 'Français, Anglais',
          personalEmail: '  ',
        },
        'Vous devez spécifier un email valide.',
      );
    });

    it('should refuse text address', async () => {
      await shouldFailUpdatePsyInputValidation(
        {
          email: 'public@email.com',
          address: 'salut',
          departement: '59 - Nord',
          phone: '01 02 03 04 05',
          website: 'https://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          teleconsultation: true,
          languages: 'Français, Anglais',
          personalEmail: 'perso@email.com',
        },
        INVALID_ADDRESS_FORMAT,
      );
    });

    it('should refuse empty postcode', async () => {
      await shouldFailUpdatePsyInputValidation(
        {
          email: 'public@email.com',
          address: {
            address: '1 rue du Pôle Nord',
          },
          phone: '01 02 03 04 05',
          website: 'https://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          teleconsultation: true,
          languages: 'Français, Anglais',
          personalEmail: 'perso@email.com',
        },
        MANDATORY_POSTCODE,
      );
    });

    it('should refuse empty phone', async () => {
      await shouldFailUpdatePsyInputValidation(
        {
          email: 'public@email.com',
          address: {
            address: '1 rue du Pôle Nord',
            departement: '59 - Nord',
            postcode: '59000',
          },
          // no phone
          website: 'https://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          teleconsultation: true,
          languages: 'Français, Anglais',
          personalEmail: 'perso@email.com',
        },
        'Vous devez spécifier le téléphone du secrétariat.',
      );
    });

    it('should refuse whitespace phone', async () => {
      await shouldFailUpdatePsyInputValidation(
        {
          email: 'public@email.com',
          address: {
            address: '1 rue du Pôle Nord',
            departement: '59 - Nord',
            postcode: '59000',
          },
          phone: '  ',
          website: 'https://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          teleconsultation: true,
          languages: 'Français, Anglais',
          personalEmail: 'perso@email.com',
        },
        'Vous devez spécifier le téléphone du secrétariat.',
      );
    });

    it('should refuse empty languages', async () => {
      await shouldFailUpdatePsyInputValidation(
        {
          email: 'public@email.com',
          address: {
            address: '1 rue du Pôle Nord',
            departement: '59 - Nord',
            postcode: '59000',
          },
          phone: '01 02 03 04 05',
          website: 'https://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          teleconsultation: true,
          // no languages
          personalEmail: 'perso@email.com',
        },
        'Vous devez spécifier les langues parlées.',
      );
    });

    it('should refuse whitespace languages', async () => {
      await shouldFailUpdatePsyInputValidation(
        {
          email: 'public@email.com',
          address: {
            address: '1 rue du Pôle Nord',
            departement: '59 - Nord',
            postcode: '59000',
          },
          phone: '01 02 03 04 05',
          website: 'https://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          teleconsultation: true,
          languages: '   ',
          personalEmail: 'perso@email.com',
        },
        'Vous devez spécifier les langues parlées.',
      );
    });

    it('should refuse when teleconsultation is missing', async () => {
      await shouldFailUpdatePsyInputValidation(
        {
          email: 'public@email.com',
          address: {
            address: '1 rue du Pôle Nord',
            departement: '59 - Nord',
            postcode: '59000',
          },
          phone: '01 02 03 04 05',
          website: 'https://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          // teleconsultation: true,
          languages: 'Français, Anglais',
          personalEmail: 'perso@email.com',
        },
        'Vous devez spécifier si vous proposez la téléconsultation.',
      );
    });

    it('should refuse when teleconsultation is invalid', async () => {
      await shouldFailUpdatePsyInputValidation(
        {
          email: 'public@email.com',
          address: {
            address: '1 rue du Pôle Nord',
            departement: '59 - Nord',
            postcode: '59000',
          },
          phone: '01 02 03 04 05',
          website: 'https://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          teleconsultation: 'yes',
          languages: 'Français, Anglais',
          personalEmail: 'perso@email.com',
        },
        'Vous devez spécifier si vous proposez la téléconsultation.',
      );
    });

    it('should refuse invalid email', async () => {
      await shouldFailUpdatePsyInputValidation(
        {
          email: 'public',
          address: {
            address: '1 rue du Pôle Nord',
            departement: '59 - Nord',
            postcode: '59000',
          },
          phone: '01 02 03 04 05',
          website: 'https://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          teleconsultation: true,
          languages: 'Français, Anglais',
          personalEmail: 'perso@email.com',
        },
        'Vous devez spécifier un email valide.',
      );
    });

    it('should refuse invalid personalEmail', async () => {
      await shouldFailUpdatePsyInputValidation(
        {
          email: 'public@email.com',
          address: {
            address: '1 rue du Pôle Nord',
            departement: '59 - Nord',
            postcode: '59000',
          },
          phone: '01 02 03 04 05',
          website: 'https://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          teleconsultation: true,
          languages: 'Français, Anglais',
          personalEmail: 'perso',
        },
        'Vous devez spécifier un email valide.',
      );
    });

    it('should refuse multiple invalid fields', async () => {
      await shouldFailUpdatePsyInputValidation(
        {
          email: 'public@email.com',
          address: {
            address: '1 rue du Pôle Nord',
            departement: '59 - Nord',
            postcode: '59000',
          },
          phone: '',
          website: 'http://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          teleconsultation: true,
          languages: 'Français, Anglais',
          personalEmail: 'perso',
        },
        'Vous devez spécifier un email valide. Vous devez spécifier le téléphone du secrétariat.',
      );
    });

    const shouldPassUpdatePsyInputValidation = async (postData) => {
      const psy = await create.insertOnePsy();

      const res = await chai
        .request(app)
        .put(`/api/psychologist/${psy.dossierNumber}`)
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser(psy.dossierNumber, 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .send(postData);

      sinon.assert.called(updatePsyStub);

      res.status.should.equal(200);
      res.body.message.should.equal(
        'Vos informations ont bien été mises à jour.',
      );
    };

    it('should pass validation when email is missing', async () => {
      await shouldPassUpdatePsyInputValidation({
        email: '',
        address: {
          address: '1 rue du Pôle Nord',
          departement: '59 - Nord',
          postcode: '59000',
        },
        phone: '01 02 03 04 05',
        website: 'https://monwebsite.fr',
        description: 'Consultez un psychologue gratuitement',
        teleconsultation: true,
        languages: 'Français, Anglais',
        personalEmail: 'perso@email.com',
      });
    });

    it('should pass validation when website is missing', async () => {
      await shouldPassUpdatePsyInputValidation({
        email: 'public@email.com',
        address: {
          address: '1 rue du Pôle Nord',
          departement: '59 - Nord',
          postcode: '59000',
        },
        phone: '01 02 03 04 05',
        website: '',
        description: 'Consultez un psychologue gratuitement',
        teleconsultation: true,
        languages: 'Français, Anglais',
        personalEmail: 'perso@email.com',
      });
    });

    it('should pass validation when appointmentLink is missing', async () => {
      await shouldPassUpdatePsyInputValidation({
        email: 'public@email.com',
        address: {
          address: '1 rue du Pôle Nord',
          departement: '59 - Nord',
          postcode: '59000',
        },
        phone: '01 02 03 04 05',
        adeli: '123456789',
        website: 'https://monwebsite.fr',
        appointmentLink: '',
        description: 'Consultez un psychologue gratuitement',
        teleconsultation: true,
        languages: 'Français, Anglais',
        personalEmail: 'perso@email.com',
      });
    });

    it('should pass validation when description is missing', async () => {
      await shouldPassUpdatePsyInputValidation({
        email: 'public@email.com',
        address: {
          address: '1 rue du Pôle Nord',
          departement: '59 - Nord',
          postcode: '59000',
        },
        phone: '01 02 03 04 05',
        website: 'https://monwebsite.fr',
        description: '',
        teleconsultation: true,
        languages: 'Français, Anglais',
        personalEmail: 'perso@email.com',
      });
    });

    it('should pass validation when optional fields are missing', async () => {
      await shouldPassUpdatePsyInputValidation({
        email: 'public@email.com',
        address: {
          address: '1 rue du Pôle Nord',
          departement: '59 - Nord',
          postcode: '59000',
        },
        phone: '01 02 03 04 05',
        website: 'https://monwebsite.fr',
        description: '',
        teleconsultation: true,
        languages: 'Français',
        personalEmail: 'perso@email.com',
      });
    });

    it('should sanitize string fields', (done) => {
      const psy = {
        dossierNumber: '9a42d12f-8328-4545-8da3-11250f876146',
        email: 'prenom.nom@beta.gouv.fr',
      };

      const postData = {
        email: 'public@email.com',
        phone: '01 02 03 04 05',
        website: 'https://monwebsite.fr',
        description:
          'Consultez un psychologue gratuitement<script>evil</script>',
        teleconsultation: true,
        languages: 'Français, Anglais</',
        personalEmail: 'perso@email.com',
      };

      chai
        .request(app)
        .put(`/api/psychologist/${psy.dossierNumber}`)
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser(psy.dossierNumber, 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .send(postData)
        .end((err, res) => {
          res.status.should.equal(200);
          sinon.assert.called(updatePsyStub);
          sinon.assert.calledWith(
            updatePsyStub,
            sinon.match({
              ...postData,
              description: 'Consultez un psychologue gratuitement',
              languages: 'Français, Anglais&lt;/',
            }),
          );

          done();
        });
    });
  });

  describe('update psy profile', () => {
    let getAddressCoordinatesStub;

    beforeEach(async () => {
      getAddressCoordinatesStub = sinon.stub(getAddressCoordinates, 'default');
    });

    afterEach(async () => {
      await clean.psychologists();
      getAddressCoordinatesStub.restore();
    });

    it('should return 401 if user is not logged in', async () => {
      const psy = await create.insertOnePsy();

      return chai
        .request(app)
        .put(`/api/psychologist/${psy.dossierNumber}`)
        .then(async (res) => {
          res.status.should.equal(401);
        });
    });

    it('should return 403 if user token does not match the param', async () => {
      const loggedPsy = await create.insertOnePsy();
      const targetPsy = await create.insertOnePsy({
        personalEmail: 'other@psy.fr',
      });

      return chai
        .request(app)
        .put(`/api/psychologist/${targetPsy.dossierNumber}`)
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser(loggedPsy.dossierNumber, 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .send({
          email: 'public@email.com',
          address: '1 rue du Pôle Nord',
          departement: '59 - Nord',
          phone: '01 02 03 04 05',
          website: 'https://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          teleconsultation: true,
          languages: 'Français, Anglais',
          personalEmail: 'perso@email.com',
        })
        .then(async (res) => {
          res.status.should.equal(403);
        });
    });

    it('should do nothing if it does not exists', async () => {
      const psy = create.getOnePsy();

      return chai
        .request(app)
        .put(`/api/psychologist/${psy.dossierNumber}`)
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser(psy.dossierNumber, 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .send({
          email: 'public@email.com',
          address: {
            address: '1 rue du Pôle Nord',
            departement: '59 - Nord',
            postcode: '59000',
          },
          phone: '01 02 03 04 05',
          website: 'https://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          teleconsultation: true,
          languages: 'Français, Anglais',
          personalEmail: 'perso@email.com',
        })
        .then(async (res) => {
          res.status.should.equal(200);
          res.body.message.should.equal(
            'Vos informations ont bien été mises à jour.',
          );
        });
    });

    it('should update psy profile', async () => {
      const psy = await create.insertOnePsy();
      const LONGITUDE_PARIS = 2.3488;
      const LATITUDE_PARIS = 48.85341;

      return chai
        .request(app)
        .put(`/api/psychologist/${psy.dossierNumber}`)
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser(psy.dossierNumber, 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .send({
          email: 'public@email.com',
          address: {
            address: '1 rue du Pôle Nord',
            departement: '59 - Nord',
            postcode: '59000',
            longitude: LONGITUDE_PARIS,
            latitude: LATITUDE_PARIS,
            region: 'Hauts-de-France',
          },
          otherAddress: {
            address: '2 rue du Pôle Sud',
            departement: '59 - Nord',
            postcode: '59000',
            longitude: LONGITUDE_PARIS,
            latitude: LATITUDE_PARIS,
          },
          phone: '01 02 03 04 05',
          website: 'https://monwebsite.fr',
          appointmentLink: 'https://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          teleconsultation: true,
          languages: 'Français, Anglais',
          personalEmail: 'perso@email.com',
        })
        .then(async (res) => {
          res.status.should.equal(200);
          res.body.message.should.equal(
            'Vos informations ont bien été mises à jour.',
          );

          const updatedPsy = await dbPsychologists.getById(psy.dossierNumber);
          expect(updatedPsy.email).to.eql('public@email.com');
          expect(updatedPsy.departement).to.eql('59 - Nord');
          expect(updatedPsy.region).to.eql('Hauts-de-France');
          expect(updatedPsy.address).to.eql('1 rue du Pôle Nord');
          expect(updatedPsy.longitude).to.eql(LONGITUDE_PARIS);
          expect(updatedPsy.latitude).to.eql(LATITUDE_PARIS);
          expect(updatedPsy.otherAddress).to.eql('2 rue du Pôle Sud');
          expect(updatedPsy.phone).to.eql('01 02 03 04 05');
          expect(updatedPsy.website).to.eql('https://monwebsite.fr');
          expect(updatedPsy.appointmentLink).to.eql('https://monwebsite.fr');
          expect(updatedPsy.description).to.eql(
            'Consultez un psychologue gratuitement',
          );
          expect(updatedPsy.teleconsultation).to.eql(true);
          expect(updatedPsy.languages).to.eql('Français, Anglais');
          expect(updatedPsy.personalEmail).to.eql('perso@email.com');
        });
    });

    it('should ignore extra info on psy profile', async () => {
      const psy = await create.insertOnePsy();

      return chai
        .request(app)
        .put(`/api/psychologist/${psy.dossierNumber}`)
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser(psy.dossierNumber, 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .send({
          email: 'public@email.com',
          address: {
            address: '1 rue du Pôle Nord',
            departement: '59 - Nord',
            postcode: '59000',
            region: 'Hauts-de-France',
          },
          phone: '01 02 03 04 05',
          website: 'https://monwebsite.fr',
          description: 'Consultez un psychologue gratuitement',
          teleconsultation: true,
          languages: 'Français, Anglais',
          personalEmail: 'perso@email.com',
          // To Ignore:
          dossierNumber: uuidv4(),
        })
        .then(async (res) => {
          res.status.should.equal(200);
          res.body.message.should.equal(
            'Vos informations ont bien été mises à jour.',
          );

          const updatedPsy = await dbPsychologists.getById(psy.dossierNumber);
          expect(updatedPsy.email).to.eql('public@email.com');
          expect(updatedPsy.address).to.eql('1 rue du Pôle Nord');
          expect(updatedPsy.departement).to.eql('59 - Nord');
          expect(updatedPsy.region).to.eql('Hauts-de-France');
          expect(updatedPsy.phone).to.eql('01 02 03 04 05');
          expect(updatedPsy.website).to.eql('https://monwebsite.fr');
          expect(updatedPsy.description).to.eql(
            'Consultez un psychologue gratuitement',
          );
          expect(updatedPsy.teleconsultation).to.eql(true);
          expect(updatedPsy.languages).to.eql('Français, Anglais');
          expect(updatedPsy.personalEmail).to.eql('perso@email.com');
        });
    });
  });

  describe('find student', () => {
    let psy: Psychologist;

    const validIne = '123456789AB';
    const validDateOfBirth = '15/01/2000';
    const wrongDateOfBirth = '31/12/1999';

    const findStudent = (body: { ine: string; dateOfBirth: string }) =>
      chai
        .request(app)
        .post(`/api/psychologist/${psy.dossierNumber}/student-find`)
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser(psy.dossierNumber, 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .send(body);

    before(async () => {
      psy = await create.insertOnePsy({ createdAt: new Date('2021-05-22') });
    });

    beforeEach(async () => {
      await clean.patients();
      await clean.students();
      return Promise.resolve();
    });

    afterEach(async () => {
      await clean.patients();
      await clean.students();
      return Promise.resolve();
    });

    it('should return studentExists: false when no student in database', async () =>
      findStudent({ ine: validIne, dateOfBirth: validDateOfBirth }).then(
        (res) => {
          res.status.should.equal(200);
          expect(res.body.studentExists).to.equal(false);
          expect(res.body.alreadyPatient).to.equal(false);
          expect(res.body.message).to.equal(
            FIND_STUDENT_MESSAGE_STUDENT_DOES_NOT_EXIST,
          );
          return Promise.resolve();
        },
      ));

    it('should return studentExists: false when student exists but date of birth does not match', async () => {
      await create.insertOneStudent({
        ine: validIne,
        dateOfBirth: date.parseForm(validDateOfBirth),
      });
      return findStudent({ ine: validIne, dateOfBirth: wrongDateOfBirth }) // mauvaise date
        .then((res) => {
          res.status.should.equal(200);
          expect(res.body.studentExists).to.equal(false);
          expect(res.body.alreadyPatient).to.equal(false);
          expect(res.body.message).to.equal(
            FIND_STUDENT_MESSAGE_STUDENT_DOES_NOT_EXIST,
          );
          return Promise.resolve();
        });
    });

    it('should return alreadyPatient: true when student is already a patient for this psy', async () => {
      const student = await create.insertOneStudent({
        ine: validIne,
        dateOfBirth: date.parseForm(validDateOfBirth),
      });
      await dbPatients.insert(psy.dossierNumber, student.id);
      return findStudent({ ine: validIne, dateOfBirth: validDateOfBirth }).then(
        (res) => {
          res.status.should.equal(200);
          expect(res.body.studentExists).to.equal(true);
          expect(res.body.alreadyPatient).to.equal(true);
          expect(res.body.message).to.equal(
            FIND_STUDENT_MESSAGE_ALREADY_PATIENT,
          );
          return Promise.resolve();
        },
      );
    });

    it('should return alreadyPatient: false when patient exists but is deleted', async () => {
      const student = await create.insertOneStudent({
        ine: validIne,
        dateOfBirth: date.parseForm(validDateOfBirth),
      });
      const patient = await dbPatients.insert(psy.dossierNumber, student.id);
      await dbPatients.delete(patient.id, psy.dossierNumber);

      return findStudent({ ine: validIne, dateOfBirth: validDateOfBirth }).then(
        (res) => {
          res.status.should.equal(200);
          expect(res.body.studentExists).to.equal(true);
          expect(res.body.alreadyPatient).to.equal(false);
          expect(res.body.message).to.equal(
            FIND_STUDENT_MESSAGE_STUDENT_EXISTS,
          );
          expect(res.body.student).to.exist;
          return Promise.resolve();
        },
      );
    });

    it('should return student data when student exists and is not already a patient', async () => {
      await create.insertOneStudent({
        ine: validIne,
        dateOfBirth: date.parseForm(validDateOfBirth),
      });
      return findStudent({ ine: validIne, dateOfBirth: validDateOfBirth }).then(
        (res) => {
          res.status.should.equal(200);
          expect(res.body.studentExists).to.equal(true);
          expect(res.body.alreadyPatient).to.equal(false);
          expect(res.body.message).to.equal('Le compte étudiant existe');
          expect(res.body.student).to.exist;
          expect(res.body.student.ine).to.equal(validIne);
          return Promise.resolve();
        },
      );
    });
  });
});
