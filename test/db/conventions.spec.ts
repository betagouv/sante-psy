import { expect } from 'chai';
import { cleanConventions } from '../helper/clean';
import create from '../helper/create';
import { Psychologist } from '../../types/Psychologist';
import { University } from '../../types/University';
import dbPatients from '../../db/patients';
import {
  createConvention,
  getConventionStatusForPsychologist,
} from '../../db/conventions';
import { getAppointmentById } from '../../db/appointments';
import { Patient } from '../../types/Patient';

describe('DB Conventions', () => {
  let psy: Psychologist;
  let university: University;
  let patient: Patient;

  beforeEach(async () => {
    await cleanConventions();
    psy = await create.insertOnePsy();
    university = await create.createUniversity();
    const student = await create.insertOneStudent();
    patient = await dbPatients.insert(psy.dossierNumber, student.id);
  });

  afterEach(async () => {
    await cleanConventions();
  });

  describe('date constraints', () => {
    it('should reject a convention where end_date is before start_date', async () => {
      try {
        await createConvention({
          psychologistId: psy.dossierNumber,
          universityId: university.id,
          startDate: new Date('2024-06-01'),
          endDate: new Date('2024-01-01'), // before start
        });
        expect.fail('Should have thrown');
      } catch (err) {
        expect(err.message).to.include(
          'end_date must be greater than or equal to start_date',
        );
      }
    });
  });

  describe('overlap constraints', () => {
    beforeEach(async () => {
      // Base convention: 2024-01-01 → 2024-06-30
      await createConvention({
        psychologistId: psy.dossierNumber,
        universityId: university.id,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-06-30'),
      });
    });

    it('should reject a convention whose start_date falls inside an existing range', async () => {
      try {
        await createConvention({
          psychologistId: psy.dossierNumber,
          universityId: university.id,
          startDate: new Date('2024-03-01'), // inside [jan-jun]
          endDate: new Date('2024-09-01'),
        });
        expect.fail('Should have thrown');
      } catch (err) {
        expect(err.message).to.include('overlap');
      }
    });

    it('should reject a convention whose end_date falls inside an existing range', async () => {
      try {
        await createConvention({
          psychologistId: psy.dossierNumber,
          universityId: university.id,
          startDate: new Date('2023-10-01'),
          endDate: new Date('2024-03-01'), // inside [jan-jun]
        });
        expect.fail('Should have thrown');
      } catch (err) {
        expect(err.message).to.include('overlap');
      }
    });

    it('should reject a convention that fully engulfs an existing one', async () => {
      try {
        await createConvention({
          psychologistId: psy.dossierNumber,
          universityId: university.id,
          startDate: new Date('2023-01-01'), // before existing
          endDate: new Date('2025-01-01'), // after existing
        });
        expect.fail('Should have thrown');
      } catch (err) {
        expect(err.message).to.include('overlap');
      }
    });

    it('should allow a convention for the same psy that starts after the existing one ends', async () => {
      const convention = await createConvention({
        psychologistId: psy.dossierNumber,
        universityId: university.id,
        startDate: new Date('2024-07-01'), // day after existing ends
        endDate: new Date('2024-12-31'),
      });
      expect(convention).to.have.property('id');
    });

    it('should allow overlapping dates for a different psychologist', async () => {
      const otherPsy = await create.insertOnePsy();
      const convention = await createConvention({
        psychologistId: otherPsy.dossierNumber,
        universityId: university.id,
        startDate: new Date('2024-03-01'), // would overlap for psy, fine for otherPsy
        endDate: new Date('2024-09-01'),
      });
      expect(convention).to.have.property('id');
    });
  });

  describe('getConventionStatusForPsychologist', () => {
    let psy: Psychologist;
    let university: University;

    beforeEach(async () => {
      await cleanConventions();
      psy = await create.insertOnePsy();
      university = await create.createUniversity();
    });

    afterEach(async () => {
      await cleanConventions();
    });

    it('should return empty status for psy with no convention', async () => {
      const status = await getConventionStatusForPsychologist(
        psy.dossierNumber,
      );
      expect(status.currentConvention).to.be.null;
      expect(status.isRadiated).to.be.false;
      expect(status.activePeriods).to.be.empty;
    });

    it('should return no current convention when today is between two conventions', async () => {
      // convention active before today
      const beforeStartDate = new Date();
      beforeStartDate.setMonth(beforeStartDate.getMonth() - 2);
      const beforeEndDate = new Date();
      beforeEndDate.setMonth(beforeEndDate.getMonth() - 1);
      await createConvention({
        psychologistId: psy.dossierNumber,
        universityId: university.id,
        startDate: beforeStartDate,
        endDate: beforeEndDate,
      });

      // convention active after today
      const endStartDate = new Date();
      endStartDate.setMonth(endStartDate.getMonth() + 1);
      const endEndDate = new Date();
      endEndDate.setMonth(endEndDate.getMonth() + 2);
      await createConvention({
        psychologistId: psy.dossierNumber,
        universityId: university.id,
        startDate: endStartDate,
        endDate: endEndDate,
      });

      const status = await getConventionStatusForPsychologist(
        psy.dossierNumber,
      );
      expect(status.currentConvention).to.be.null;
      expect(status.isRadiated).to.be.false;
      expect(status.activePeriods).to.have.length(2);
    });

    it('should return current convention when today falls within it', async () => {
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

      const status = await getConventionStatusForPsychologist(
        psy.dossierNumber,
      );
      expect(status.currentConvention).to.not.be.null;
      expect(status.currentConvention.university.id).to.equal(university.id);
      expect(status.isRadiated).to.be.false;
      expect(status.activePeriods).to.have.length(1);
    });

    it('should return current convention alongside previous conventions', async () => {
      await createConvention({
        psychologistId: psy.dossierNumber,
        universityId: university.id,
        startDate: new Date('2023-01-01'),
        endDate: new Date('2023-06-30'),
      });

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

      const status = await getConventionStatusForPsychologist(
        psy.dossierNumber,
      );
      expect(status.currentConvention).to.not.be.null;
      expect(status.activePeriods).to.have.length(2);
      expect(status.isRadiated).to.be.false;
    });

    it('should mark psy as radiated even if no current convention is active', async () => {
      await createConvention({
        psychologistId: psy.dossierNumber,
        universityId: university.id,
        startDate: new Date('2023-01-01'),
        endDate: new Date('2023-06-30'),
        terminationReason: 'radiation',
      });

      const status = await getConventionStatusForPsychologist(
        psy.dossierNumber,
      );
      expect(status.currentConvention).to.be.null;
      expect(status.isRadiated).to.be.true;
      expect(status.activePeriods).to.have.length(1);
    });
  });

  describe.only('convention assignment to appointments', () => {
    it('should assign convention_id to appointments within the convention period', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-06-30');

      // Create appointments: some within, some outside the period
      const appointmentInside1 = await create.insertOneAppointment({
        psychologistId: psy.dossierNumber,
        appointmentDate: '2024-03-15',
        patientId: patient.id,
      });
      const appointmentInside2 = await create.insertOneAppointment({
        psychologistId: psy.dossierNumber,
        appointmentDate: '2024-06-01',
        patientId: patient.id,
      });
      const appointmentOutside = await create.insertOneAppointment({
        psychologistId: psy.dossierNumber,
        appointmentDate: '2024-09-01',
        patientId: patient.id,
      });

      const convention = await createConvention({
        psychologistId: psy.dossierNumber,
        universityId: university.id,
        startDate,
        endDate,
      });

      const updatedInside1 = await getAppointmentById(appointmentInside1.id);
      const updatedInside2 = await getAppointmentById(appointmentInside2.id);
      const updatedOutside = await getAppointmentById(appointmentOutside.id);

      expect(updatedInside1.convention_id).to.equal(convention.id);
      expect(updatedInside2.convention_id).to.equal(convention.id);
      expect(updatedOutside.convention_id).to.be.null;
    });
  });
});
