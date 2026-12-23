import chai, { expect } from 'chai';
import sinon from 'sinon';
import app from '../../index';
import clean, { cleanConventions } from '../helper/clean';
import create from '../helper/create';
import dbAppointments from '../../db/appointments';
import dbPatients from '../../db/patients';
import dbPsychologists from '../../db/psychologists';
import cookie from '../../utils/cookie';
import { Psychologist } from '../../types/Psychologist';
import dateUtils, { getFirstDayOfLastMonth } from '../../utils/date';
import {
  ERROR_MESSAGE_APPOINTMENT_AFTER_TODAY,
  ERROR_MESSAGE_APPOINTMENT_BEFORE_INSCRIPTION,
  ERROR_MESSAGE_APPOINTMENT_BEFORE_LAST_MONTH,
  ERROR_MESSAGE_APPOINTMENT_TOO_MANY_APPOINTMENTS,
} from '../../controllers/appointmentsController';
import { createConvention } from '../../db/conventions';
import { University } from '../../types/University';
import { Patient } from '../../types/Patient';
import config from '../../utils/config';

const postAppointment = ({
  psyId = null,
  patientId,
  date,
  renewal = false,
}) => {
  let req = chai.request(app).post('/api/appointments');

  if (psyId) {
    req = req.set(
      'Cookie',
      `token=${cookie.getJwtTokenForUser(psyId, 'randomXSRFToken', 'psy')}`,
    );
  }
  req = req.set('xsrf-token', 'randomXSRFToken');

  return req.send({ patientId, date, renewal });
};

const confirmResError = async (res, psyId = null, errorMessage = '') => {
  res.status.should.equal(400);
  res.body.message.should.equal(errorMessage);

  if (psyId) {
    const appointmentArray = await dbAppointments.getAll(psyId);
    expect(appointmentArray).to.have.length(0);
  }
};

const getClock = (str) =>
  sinon.useFakeTimers({
    now: new Date(str),
    toFake: ['Date'], // only fake Date, not setTimeout/setInterval/etc.
  });

async function insertPatientInfoInDb(psy: Psychologist) {
  const student = await create.insertOneStudent();
  const patient = await dbPatients.insert(psy.dossierNumber, student.id);
  return dbPatients.getById(patient.id, psy.dossierNumber);
}

describe('appointmentsController', () => {
  const today = new Date();
  const validDate = new Date(today.getFullYear(), today.getMonth(), 1);

  async function patientInfoToInsert(psy) {
    const student = await create.insertOneStudent();
    return dbPatients.insert(psy.dossierNumber, student.id);
  }

  describe('create appointment', () => {
    let psy: Psychologist;
    let university: University;
    before(async () => {
      psy = await create.insertOnePsy({ createdAt: new Date('2021-05-22') });
      university = await create.createUniversity();
      await createConvention({
        psychologistId: psy.dossierNumber,
        universityId: university.id,
        startDate: new Date('2021-01-01'),
        endDate: new Date('2027-12-31'),
      });
    });
    beforeEach(async () => {
      await clean.patients();
      await clean.appointments();
      await clean.students();
      return Promise.resolve();
    });

    afterEach(async () => {
      await clean.patients();
      await clean.appointments();
      await clean.students();
      return Promise.resolve();
    });

    it('should create appointments', async () => {
      const patient = await patientInfoToInsert(psy);

      const res = await postAppointment({
        psyId: psy.dossierNumber,
        patientId: patient.id,
        date: validDate,
      });

      const formattedDate = dateUtils.formatFrenchDate(validDate);
      res.status.should.equal(200);
      res.body.message.should.equal(
        `La séance du ${formattedDate} a bien été créée.`,
      );

      const appointmentArray = await dbAppointments.getAll(psy.dossierNumber);
      expect(appointmentArray).to.have.length(1);
      expect(appointmentArray[0].psychologistId).to.equal(psy.dossierNumber);
    });

    it('should not create appointment if patient id is not linked to psy id', async () => {
      const psy = await create.insertOnePsy();
      const anotherPsy = await create.insertOnePsy({
        personalEmail: 'another@email.fr',
      });
      const patient = await patientInfoToInsert(anotherPsy);

      const res = await postAppointment({
        psyId: psy.dossierNumber,
        patientId: patient.id,
        date: validDate,
      });

      res.status.should.equal(500);
      res.body.message.should.equal(
        "Erreur. La séance n'est pas créée. Pourriez-vous réessayer ?",
      );

      // was not created because patient id is not linked to psy id
      const appointmentArray = await dbAppointments.getAll(psy.dossierNumber);
      expect(appointmentArray).to.have.length(0);
    });

    it('should not create appointment if user not logged in', async () => {
      const psy = await create.insertOnePsy();
      const patient = await patientInfoToInsert(psy);

      const res = await postAppointment({
        patientId: patient.id,
        date: validDate,
      });

      res.status.should.equal(401);

      // Appointment not created
      const appointmentArray = await dbAppointments.getAll(psy.dossierNumber);
      expect(appointmentArray).to.have.length(0);
    });

    it('should not create appointment if date is before first day of last month', async () => {
      const patient = await patientInfoToInsert(psy);

      const firstDayOfLastMonth = getFirstDayOfLastMonth();
      const invalidPastDate = new Date(
        firstDayOfLastMonth.setDate(firstDayOfLastMonth.getDate() - 1),
      );
      const res = await postAppointment({
        psyId: psy.dossierNumber,
        patientId: patient.id,
        date: invalidPastDate,
      });

      await confirmResError(
        res,
        psy.dossierNumber,
        ERROR_MESSAGE_APPOINTMENT_BEFORE_LAST_MONTH,
      );
    });

    it('should not create appointment in the future', async () => {
      const psy = await create.insertOnePsy();
      const patient = await patientInfoToInsert(psy);

      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      const res = await postAppointment({
        psyId: psy.dossierNumber,
        patientId: patient.id,
        date: tomorrow,
      });

      await confirmResError(
        res,
        psy.dossierNumber,
        ERROR_MESSAGE_APPOINTMENT_AFTER_TODAY,
      );
    });

    it('should not create appointment if date before psychologist creation date', async () => {
      const todayBeginningDate = new Date();
      const psy = await create.insertOnePsy({ createdAt: todayBeginningDate });
      const patient = await patientInfoToInsert(psy);

      const invalidDate = new Date(
        todayBeginningDate.setMonth(todayBeginningDate.getMonth() - 1),
      );

      const res = await postAppointment({
        psyId: psy.dossierNumber,
        patientId: patient.id,
        date: invalidDate,
      });

      await confirmResError(
        res,
        psy.dossierNumber,
        ERROR_MESSAGE_APPOINTMENT_BEFORE_INSCRIPTION,
      );
    });

    it('should not create appointment if student has 12 already (2 psys)', async () => {
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];
      const twoYearsAgo = new Date(today);
      twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);

      const psy1 = await create.insertOnePsy({ createdAt: twoYearsAgo });
      const psy2 = await create.insertOnePsy({ createdAt: twoYearsAgo });

      // 2 patients, same person
      const dbPatient1 = await insertPatientInfoInDb(psy1);
      const dbPatient2 = await dbPatients.insert(
        psy2.dossierNumber,
        dbPatient1.student.id,
      );

      // insert 6 appointments with both psys
      await Promise.all(
        Array.from({ length: 6 }, () =>
          create.insertOneAppointment({
            patientId: dbPatient1.id,
            psychologistId: psy1.dossierNumber,
            appointmentDate: yesterdayStr,
          }),
        ),
      );

      await Promise.all(
        Array.from({ length: 6 }, () =>
          create.insertOneAppointment({
            patientId: dbPatient2.id,
            psychologistId: psy2.dossierNumber,
            appointmentDate: yesterdayStr,
          }),
        ),
      );

      // student should have 12 appointments in total
      const appointmentsPatient = await dbAppointments.getByPatientId(
        dbPatient1.id,
        true,
      );
      appointmentsPatient.length.should.equal(12);

      // adding a new appointment should fail
      const res = await postAppointment({
        psyId: psy1.dossierNumber,
        patientId: dbPatient1.id,
        date: today,
      });
      await confirmResError(
        res,
        null,
        ERROR_MESSAGE_APPOINTMENT_TOO_MANY_APPOINTMENTS,
      );
    });

    it('ok if student has 12 already (2 psys) but 1 from previous school year', async () => {
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];
      const twoYearsAgo = new Date(today);
      twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);

      const aDayFromPreviousSchoolYear = new Date(today);
      aDayFromPreviousSchoolYear.setFullYear(
        aDayFromPreviousSchoolYear.getFullYear() - 1,
      );
      const aDayFromPreviousSchoolYearStr = aDayFromPreviousSchoolYear
        .toISOString()
        .split('T')[0];

      const psy1 = await create.insertOnePsy({ createdAt: twoYearsAgo });
      const psy2 = await create.insertOnePsy({ createdAt: twoYearsAgo });
      await createConvention({
        psychologistId: psy1.dossierNumber,
        universityId: university.id,
        startDate: new Date('2021-01-01'),
        endDate: new Date('2027-12-31'),
      });
      await createConvention({
        psychologistId: psy2.dossierNumber,
        universityId: university.id,
        startDate: new Date('2021-01-01'),
        endDate: new Date('2027-12-31'),
      });

      // 2 patients, same person
      const dbPatient1 = await insertPatientInfoInDb(psy1);
      const dbPatient2 = await dbPatients.insert(
        psy2.dossierNumber,
        dbPatient1.student.id,
      );

      // insert 6 appointments with both psys
      await Promise.all(
        Array.from({ length: 6 }, () =>
          create.insertOneAppointment({
            patientId: dbPatient1.id,
            psychologistId: psy1.dossierNumber,
            appointmentDate: yesterdayStr,
          }),
        ),
      );

      await Promise.all(
        Array.from({ length: 5 }, () =>
          create.insertOneAppointment({
            patientId: dbPatient2.id,
            psychologistId: psy2.dossierNumber,
            appointmentDate: yesterdayStr,
          }),
        ),
      );
      await create.insertOneAppointment({
        patientId: dbPatient2.id,
        psychologistId: psy2.dossierNumber,
        appointmentDate: aDayFromPreviousSchoolYearStr,
      });

      // student should have 12 appointments in total
      const appointmentsPatient = await dbAppointments.getByPatientId(
        dbPatient1.id,
        true,
      );
      appointmentsPatient.length.should.equal(12);

      // adding a new appointment should not fail
      const res = await postAppointment({
        psyId: psy1.dossierNumber,
        patientId: dbPatient1.id,
        date: today,
      });
      res.status.should.equal(200);
    });
  });

  describe('create appointment - input validation', () => {
    let insertAppointmentStub;

    beforeEach(async () => {
      await clean.patients();
      insertAppointmentStub = sinon
        .stub(dbAppointments, 'insert')
        .returns(Promise.resolve());

      return Promise.resolve();
    });

    afterEach(async () => {
      await clean.patients();
      insertAppointmentStub.restore();
      return Promise.resolve();
    });

    it('should refuse invalid patientId', (done) => {
      chai
        .request(app)
        .post('/api/appointments')
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser('prenom.nom@beta.gouv.fr', 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .send({
          patientId: 'not-a-uuid',
          date: validDate,
          renewal: false,
        })
        .end((err, res) => {
          res.status.should.equal(400);
          res.body.message.should.equal(
            'Vous devez spécifier un patient pour la séance.',
          );

          sinon.assert.notCalled(insertAppointmentStub);
          done();
        });
    });

    it('should refuse empty patientId', (done) => {
      chai
        .request(app)
        .post('/api/appointments')
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser('prenom.nom@beta.gouv.fr', 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .send({
          // no patientId
          date: validDate,
          renewal: false,
        })
        .end((err, res) => {
          res.status.should.equal(400);
          res.body.message.should.equal(
            'Vous devez spécifier un patient pour la séance.',
          );

          sinon.assert.notCalled(insertAppointmentStub);
          done();
        });
    });

    it('should refuse invalid date', (done) => {
      const psy = {
        dossierNumber: '9a42d12f-8328-4545-8da3-11250f876146',
        email: 'prenom.nom@beta.gouv.fr',
      };
      chai
        .request(app)
        .post('/api/appointments')
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser(psy.dossierNumber, 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .send({
          patientId: '052d3a16-7042-4f93-9fc0-2049e5fdae79',
          date: '09/02/2021',
          renewal: false,
        })
        .end((err, res) => {
          res.status.should.equal(400);
          res.body.message.should.equal(
            'Vous devez spécifier une date pour la séance.',
          );

          sinon.assert.notCalled(insertAppointmentStub);
          done();
        });
    });

    it('should refuse empty date', (done) => {
      chai
        .request(app)
        .post('/api/appointments')
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser('prenom.nom@beta.gouv.fr', 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .send({
          patientId: '052d3a16-7042-4f93-9fc0-2049e5fdae79',
          // no date
          renewal: false,
        })
        .end((err, res) => {
          res.status.should.equal(400);
          res.body.message.should.equal(
            'Vous devez spécifier une date pour la séance.',
          );
          sinon.assert.notCalled(insertAppointmentStub);
          done();
        });
    });
  });

  describe('delete appointment', () => {
    beforeEach(async () => {
      await clean.patients();
      await clean.appointments();
      return Promise.resolve();
    });

    afterEach(async () => {
      await clean.patients();
      await clean.appointments();
      return Promise.resolve();
    });

    const makeAppointment = async (psychologistId) => {
      const psy = create.getOnePsy();
      psy.dossierNumber = psychologistId;
      await dbPsychologists.upsertMany([psy]);
      // Insert an appointment and a patient
      const student = await create.insertOneStudent();
      const patient = await dbPatients.insert(psychologistId, student.id);
      const appointment = await dbAppointments.insert(
        new Date(),
        patient.id,
        psychologistId,
      );
      // Check appointment is inserted
      const appointmentArray = await dbAppointments.getAll(psychologistId);
      expect(appointmentArray).to.have.length(1);
      return appointment;
    };

    it('should delete appointment', async () => {
      const psy = {
        dossierNumber: '9a42d12f-8328-4545-8da3-11250f876146',
        email: 'prenom.nom@beta.gouv.fr',
      };

      const appointment = await makeAppointment(psy.dossierNumber);

      return chai
        .request(app)
        .delete(`/api/appointments/${appointment.id}`)
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser(psy.dossierNumber, 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .then(async (res) => {
          res.status.should.equal(200);
          res.body.message.should.equal('La séance a bien été supprimée.');

          const appointmentArray = await dbAppointments.getAll(
            psy.dossierNumber,
          );
          expect(appointmentArray).to.have.length(0);

          return Promise.resolve();
        });
    });

    it('should not delete appointment if it is not mine', async () => {
      const psy = {
        dossierNumber: '9a42d12f-8328-4545-8da3-11250f876146',
        email: 'prenom.nom@beta.gouv.fr',
      };
      const anotherPsyId = 'ccb6f32b-8c55-4322-8ecc-556e6900b4ea';
      const appointment = await makeAppointment(anotherPsyId);

      return chai
        .request(app)
        .delete(`/api/appointments/${appointment.id}`)
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser(psy.dossierNumber, 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .then(async (res) => {
          res.status.should.equal(404);
          res.body.message.should.equal(
            'Impossible de supprimer cette séance.',
          );

          // Appointment is not deleted
          const appointmentArray = await dbAppointments.getAll(anotherPsyId);
          expect(appointmentArray).to.have.length(1);

          return Promise.resolve();
        });
    });

    it('should refuse invalid appointmentId', async () => {
      const psy = {
        dossierNumber: '9a42d12f-8328-4545-8da3-11250f876146',
        email: 'prenom.nom@beta.gouv.fr',
      };
      const appointment = await makeAppointment(psy.dossierNumber);

      return chai
        .request(app)
        .delete(`/api/appointments/${appointment.id}4`)
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser(psy.dossierNumber, 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .then(async (res) => {
          res.status.should.equal(400);
          res.body.message.should.equal(
            'Vous devez spécifier une séance à supprimer.',
          );

          // Appointment is not deleted
          const appointmentArray = await dbAppointments.getAll(
            psy.dossierNumber,
          );
          expect(appointmentArray).to.have.length(1);

          return Promise.resolve();
        });
    });

    it('should not delete appointment if user not logged in', async () => {
      const psy = {
        dossierNumber: '9a42d12f-8328-4545-8da3-11250f876146',
        email: 'prenom.nom@beta.gouv.fr',
      };
      const appointment = await makeAppointment(psy.dossierNumber);

      return chai
        .request(app)
        .delete(`/api/appointments/${appointment.id}4`)
        .then(async (res) => {
          res.status.should.equal(401);

          // Appointment is not deleted
          const appointmentArray = await dbAppointments.getAll(
            psy.dossierNumber,
          );
          expect(appointmentArray).to.have.length(1);

          return Promise.resolve();
        });
    });

    it('should refuse empty appointmentId', async () => {
      const psy = {
        dossierNumber: '9a42d12f-8328-4545-8da3-11250f876146',
        email: 'prenom.nom@beta.gouv.fr',
      };
      await makeAppointment(psy.dossierNumber);

      return chai
        .request(app)
        .delete('/api/appointments')
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser(psy.dossierNumber, 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .then(async (res) => {
          res.status.should.equal(404);

          const appointmentArray = await dbAppointments.getAll(
            psy.dossierNumber,
          );
          expect(appointmentArray).to.have.length(1);

          return Promise.resolve();
        });
    });
  });

  describe('get appointments with badges', () => {
    let psy: Psychologist;
    before(async () => {
      psy = await create.insertOnePsy({ createdAt: new Date('2021-05-22') });
    });
    beforeEach(async () => {
      await clean.patients();
      await clean.appointments();
      await clean.students();
      return Promise.resolve();
    });

    afterEach(async () => {
      await clean.patients();
      await clean.appointments();
      await clean.students();
      return Promise.resolve();
    });

    it('should have patient appointments sorted by scholar years', async () => {
      const anotherPsy = await create.insertOnePsy({
        personalEmail: 'another@email.fr',
      });
      const dbPatient1 = await insertPatientInfoInDb(psy);
      const patientWithSameINE = await dbPatients.insert(
        anotherPsy.dossierNumber,
        dbPatient1.student.id,
      );
      await dbAppointments.insert(
        new Date('2023-09-03'),
        dbPatient1.id,
        psy.dossierNumber,
      );
      await dbAppointments.insert(
        new Date('2023-10-03'),
        dbPatient1.id,
        psy.dossierNumber,
      );
      await dbAppointments.insert(
        new Date('2023-11-03'),
        dbPatient1.id,
        psy.dossierNumber,
      );
      await dbAppointments.insert(
        new Date('2023-12-03'),
        dbPatient1.id,
        psy.dossierNumber,
      );
      await dbAppointments.insert(
        new Date('2024-01-03'),
        dbPatient1.id,
        psy.dossierNumber,
      );
      await dbAppointments.insert(
        new Date('2024-02-03'),
        patientWithSameINE.id,
        anotherPsy.dossierNumber,
      );

      await dbAppointments.insert(
        new Date('2024-09-03'),
        dbPatient1.id,
        psy.dossierNumber,
      );
      await dbAppointments.insert(
        new Date('2024-10-03'),
        dbPatient1.id,
        psy.dossierNumber,
      );
      await dbAppointments.insert(
        new Date('2025-04-03'),
        dbPatient1.id,
        psy.dossierNumber,
      );
      await dbAppointments.insert(
        new Date('2025-08-03'),
        patientWithSameINE.id,
        anotherPsy.dossierNumber,
      );

      return chai
        .request(app)
        .get(`/api/appointments/${dbPatient1.id}`)
        .set(
          'Cookie',
          `token=${cookie.getJwtTokenForUser(psy.dossierNumber, 'randomXSRFToken', 'psy')}`,
        )
        .set('xsrf-token', 'randomXSRFToken')
        .then(async (res) => {
          const patientAppointments1 = res.body['2023-2024'];
          const patientAppointments2 = res.body['2024-2025'];
          expect(patientAppointments1).to.have.length(6);
          expect(patientAppointments2).to.have.length(4);
          return Promise.resolve();
        });
    });
  });

  describe('needs active convention', () => {
    let psy: Psychologist;
    let university: University;
    let patient: Patient;
    let clock: sinon.SinonFakeTimers;

    beforeEach(async () => {
      await cleanConventions();
      await clean.appointments();
      await clean.patients();
      await clean.students();
      psy = await create.insertOnePsy({ createdAt: new Date('2020-01-01') });
      university = await create.createUniversity();
      const student = await create.insertOneStudent();
      patient = await dbPatients.insert(psy.dossierNumber, student.id);

      // psy has convention 2027-01-01 <-> 2027-12-31
      await createConvention({
        psychologistId: psy.dossierNumber,
        universityId: university.id,
        startDate: new Date('2027-01-01'),
        endDate: new Date('2027-12-31'),
      });
    });

    afterEach(async () => {
      clock.restore();
      await cleanConventions();
      await clean.appointments();
      await clean.patients();
      await clean.students();
    });

    it('should allow appointment when within convention range', async () => {
      clock = getClock('2027-06-30');
      const res = await postAppointment({
        psyId: psy.dossierNumber,
        patientId: patient.id,
        date: new Date('2027-06-15'),
      });
      expect(res.status).to.equal(200);
    });

    it('should reject appointment when outside convention range', async () => {
      clock = getClock('2028-01-31');
      const res = await postAppointment({
        psyId: psy.dossierNumber,
        patientId: patient.id,
        date: new Date('2028-01-15'),
      });
      expect(res.status).to.equal(400);
      expect(res.body.message).to.include('convention active');
    });

    it('should reject appointment when psy has no convention at all', async () => {
      clock = getClock('2027-07-01');
      const psyWithoutConvention = await create.insertOnePsy({
        createdAt: new Date('2020-01-01'),
      });
      const student2 = await create.insertOneStudent();
      const patient2 = await dbPatients.insert(
        psyWithoutConvention.dossierNumber,
        student2.id,
      );

      const res = await postAppointment({
        psyId: psyWithoutConvention.dossierNumber,
        patientId: patient2.id,
        date: new Date('2027-06-15'),
      });
      expect(res.status).to.equal(400);
      expect(res.body.message).to.include('convention active');
    });
  });

  describe('monthly appointments limit', () => {
    let psy: Psychologist;
    let patient: Patient;
    let otherPatients: Patient[];
    let clock: sinon.SinonFakeTimers;

    const nbOtherPatients =
      Math.ceil(
        config.maxAppointmentsByMonth /
          (config.maxAppointmentsByUnivYear - 1),
      ) + 1;

    const insertAppointments = (nb: number, date: string) =>
      Promise.all(
        Array.from({ length: nb }, (_, i) =>
          create.insertOneAppointment({
            patientId: otherPatients[i % otherPatients.length].id,
            psychologistId: psy.dossierNumber,
            appointmentDate: date,
          }),
        ),
      );

    beforeEach(async () => {
      await cleanConventions();
      await clean.appointments();
      await clean.patients();
      await clean.students();
      psy = await create.insertOnePsy({ createdAt: new Date('2020-01-01') });
      const university = await create.createUniversity();
      const student = await create.insertOneStudent();
      patient = await dbPatients.insert(psy.dossierNumber, student.id);
      otherPatients = await Promise.all(
        Array.from({ length: nbOtherPatients }, async () => {
          const otherStudent = await create.insertOneStudent();
          return dbPatients.insert(psy.dossierNumber, otherStudent.id);
        }),
      );

      await createConvention({
        psychologistId: psy.dossierNumber,
        universityId: university.id,
        startDate: new Date('2026-01-01'),
        endDate: new Date('2027-12-31'),
      });
    });

    afterEach(async () => {
      clock.restore();
      await cleanConventions();
      await clean.appointments();
      await clean.patients();
      await clean.students();
    });

    it('should reject appointment when monthly limit is reached', async () => {
      clock = getClock('2027-06-30');
      await insertAppointments(
        config.maxAppointmentsByMonth,
        '2027-06-10',
      );
      const res = await postAppointment({
        psyId: psy.dossierNumber,
        patientId: patient.id,
        date: new Date('2027-06-15'),
      });
      expect(res.status).to.equal(400);
      expect(res.body.message).to.equal(
        'Plafond de 100 séances atteint pour le mois de juin 2027. '
          + 'Il n’est plus possible de déclarer de nouvelles séances pour ce mois.',
      );
    });

    it('should allow appointment when monthly limit is not reached', async () => {
      clock = getClock('2027-06-30');
      await insertAppointments(
        config.maxAppointmentsByMonth - 1,
        '2027-06-10',
      );
      // appointments of other months are not counted
      await insertAppointments(5, '2027-05-31');
      const res = await postAppointment({
        psyId: psy.dossierNumber,
        patientId: patient.id,
        date: new Date('2027-06-15'),
      });
      expect(res.status).to.equal(200);
    });

    it('should not apply monthly limit before 2027', async () => {
      clock = getClock('2026-12-30');
      await insertAppointments(
        config.maxAppointmentsByMonth,
        '2026-12-10',
      );
      const res = await postAppointment({
        psyId: psy.dossierNumber,
        patientId: patient.id,
        date: new Date('2026-12-15'),
      });
      expect(res.status).to.equal(200);
    });
  });
});
