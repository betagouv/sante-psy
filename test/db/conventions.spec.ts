import { expect } from 'chai';
import { cleanConventions } from '../helper/clean';
import create from '../helper/create';
import { Psychologist } from '../../types/Psychologist';
import { University } from '../../types/University';
import { createConvention } from '../../db/conventions';

describe('DB Conventions', () => {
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
});
