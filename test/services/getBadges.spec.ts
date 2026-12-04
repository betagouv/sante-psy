import { expect } from 'chai';
import { getAppointmentWithBadges } from '../../services/getBadges';
import appointmentBadges from '../../utils/badges';
import { AppointmentWithPatient } from '../../types/Appointment';
import { StudentWithEligibility } from '../../types/Student';

const makeStudent = (
  overrides: Partial<StudentWithEligibility> = {},
): StudentWithEligibility => ({
  id: 'student-1',
  firstNames: 'Jean',
  lastName: 'Dupont',
  email: 'jean@test.com',
  dateOfBirth: new Date('2000-01-01'),
  ine: '123456789AB',
  createdAt: new Date('2020-01-01'),
  eligibility: {
    status: 'ELIGIBLE',
    isProfileComplete: true,
    canPsyDeclareAppointment: true,
  },
  ...overrides,
});

const makeAppointment = (
  date: string,
  overrides: Partial<AppointmentWithPatient> = {},
): AppointmentWithPatient => ({
  id: `appt-${date}`,
  psychologistId: 'psy-1',
  appointmentDate: date,
  patientId: 'patient-1',
  deleted: false,
  firstNames: 'Jean',
  lastName: 'Dupont',
  INE: '123456789AB',
  isINESvalid: true,
  email: 'jean@test.com',
  gender: 'male',
  student_id: 'student-1',
  student: makeStudent(),
  countedAppointments: '0',
  ...overrides,
});

const getSortedAppointmentWithBadges = (
  appointments: AppointmentWithPatient[],
  isBillingPurposes: boolean,
  period?: { month: number; year: number },
  psychologistId?: string,
) => {
  const appts = getAppointmentWithBadges(
    appointments,
    isBillingPurposes,
    period,
    psychologistId,
  );
  const sorted = [...appts].sort(
    (a, b) =>
      new Date(a.appointmentDate).getTime() -
      new Date(b.appointmentDate).getTime(),
  );
  return sorted;
};

const makeAppointmentFromDates = (
  dateStrings: string[],
): AppointmentWithPatient[] => dateStrings.map((d) => makeAppointment(d));

describe('getAppointmentWithBadges', () => {
  describe('non billing mode', () => {
    it('should add first badge on first appointment', () => {
      const appointments = makeAppointmentFromDates(['2024-02-01']);
      const result = getSortedAppointmentWithBadges(
        appointments,
        false,
        null,
        null,
      );
      expect(result[0].badges).to.include(appointmentBadges.first);
    });

    it('should add before_max badge on 7th appointment (old rules)', () => {
      const appts = makeAppointmentFromDates([
        '2023-09-01',
        '2023-10-01',
        '2023-11-01',
        '2023-12-01',
        '2024-01-01',
        '2024-02-01',
        '2024-03-01',
      ]);
      const result = getSortedAppointmentWithBadges(appts, false, null, null);
      expect(result[6].badges).to.include(appointmentBadges.before_max);
    });

    it('should add max badge on 8th appointment (old rules)', () => {
      const appts = makeAppointmentFromDates([
        '2023-09-01',
        '2023-10-01',
        '2023-11-01',
        '2023-12-01',
        '2024-01-01',
        '2024-02-01',
        '2024-03-01',
        '2024-04-01',
      ]);
      const result = getSortedAppointmentWithBadges(appts, false, null, null);
      expect(result[7].badges).to.include(appointmentBadges.max);
    });

    it('should add exceeded badge beyond 8th appointment (old rules)', () => {
      const appts = makeAppointmentFromDates([
        '2023-09-01',
        '2023-10-01',
        '2023-11-01',
        '2023-12-01',
        '2024-01-01',
        '2024-02-01',
        '2024-03-01',
        '2024-04-01',
        '2024-05-01',
      ]);
      const result = getSortedAppointmentWithBadges(appts, false, null, null);
      expect(result[8].badges).to.include(appointmentBadges.exceeded);
    });

    it('should add max badge on 12th appointment (new rules, after 2024-07-01)', () => {
      const appts = makeAppointmentFromDates([
        '2024-07-01',
        '2024-07-02',
        '2024-07-03',
        '2024-07-04',
        '2024-07-05',
        '2024-07-06',
        '2024-07-07',
        '2024-07-08',
        '2024-07-09',
        '2024-07-10',
        '2024-07-11',
        '2024-07-12',
      ]);
      const result = getSortedAppointmentWithBadges(appts, false, null, null);
      expect(result[11].badges).to.include(appointmentBadges.max);
    });

    it('should add other_psychologist badge for another psy appointment', () => {
      const appts = [
        makeAppointment('2024-02-01', { psychologistId: 'psy-1' }),
        makeAppointment('2024-03-01', { psychologistId: 'psy-2' }),
      ];
      const result = getSortedAppointmentWithBadges(
        appts,
        false,
        null,
        'psy-1',
      );
      expect(result[1].badges).to.include(appointmentBadges.other_psychologist);
    });

    it('should reset count on new school year', () => {
      const appts = makeAppointmentFromDates([
        '2022-09-01',
        '2022-10-01',
        '2022-11-01',
        '2022-12-01',
        '2023-01-01',
        '2023-02-01',
        '2023-03-01',
        '2023-04-01', // 8 = max, old rules
        '2023-09-01', // new school year, old rules, count resets → first badge
      ]);
      const result = getSortedAppointmentWithBadges(appts, false, null, null);
      const newYearAppt = result.find(
        (a) => a.appointmentDate === '2023-09-01',
      );
      expect(newYearAppt.badges).to.include(appointmentBadges.first);
    });

    it('should count appointments from another psy in the same student total', () => {
      const appts = [
        makeAppointment('2023-09-03', {
          psychologistId: 'psy-1',
          student_id: 'student-1',
          INE: '123',
        }),
        makeAppointment('2023-10-03', {
          psychologistId: 'psy-1',
          student_id: 'student-1',
          INE: '123',
        }),
        makeAppointment('2023-11-03', {
          psychologistId: 'psy-1',
          student_id: 'student-1',
          INE: '123',
        }),
        makeAppointment('2023-12-03', {
          psychologistId: 'psy-1',
          student_id: 'student-1',
          INE: '123',
        }),
        makeAppointment('2024-01-03', {
          psychologistId: 'psy-1',
          student_id: 'student-1',
          INE: '123',
        }),
        makeAppointment('2024-02-03', {
          psychologistId: 'psy-2',
          student_id: 'student-1',
          INE: '123',
        }), // other psy
        makeAppointment('2024-03-03', {
          psychologistId: 'psy-2',
          student_id: 'student-1',
          INE: '123',
        }), // other psy
        makeAppointment('2024-04-03', {
          psychologistId: 'psy-1',
          student_id: 'student-1',
          INE: '123',
        }), // 8th = max
        makeAppointment('2024-05-03', {
          psychologistId: 'psy-1',
          student_id: 'student-1',
          INE: '123',
        }), // exceeded
      ];
      const result = getSortedAppointmentWithBadges(
        appts,
        false,
        null,
        'psy-1',
      );
      expect(result[7].badges).to.include(appointmentBadges.max);
      expect(result[8].badges).to.include(appointmentBadges.exceeded);
    });

    it('should allow 12 appointments under new rules after old-rule exceeded', () => {
      const appts = makeAppointmentFromDates([
        '2023-09-03',
        '2023-10-03',
        '2023-11-03',
        '2023-12-03',
        '2024-01-03',
        '2024-02-03',
        '2024-03-03',
        '2024-04-03', // 8, hits max old rules
        '2024-05-03',
        '2024-06-03', // exceeded old rules
        '2024-07-01',
        '2024-07-16',
        '2024-07-19',
        '2024-07-20', // new rules, up to 12
      ]);
      const result = getSortedAppointmentWithBadges(appts, false, null, null);
      const sorted = [...result].sort(
        (a, b) =>
          new Date(a.appointmentDate).getTime() -
          new Date(b.appointmentDate).getTime(),
      );

      // old exceeded appointments get inactive
      expect(sorted[8].badges).to.include(appointmentBadges.exceeded);
      expect(sorted[8].badges).to.include(appointmentBadges.inactive);
      expect(sorted[9].badges).to.include(appointmentBadges.exceeded);
      expect(sorted[9].badges).to.include(appointmentBadges.inactive);
      expect(sorted[9].badges).to.include(appointmentBadges.switch_rule_notice);

      // 12th appointment under new rules hits max
      expect(sorted[13].badges).to.include(appointmentBadges.max);
    });
  });

  describe('billing mode', () => {
    it('should add first badge on first appointment after 2024-01-01', () => {
      const appts = makeAppointmentFromDates(['2024-01-03']);
      const result = getSortedAppointmentWithBadges(appts, true, null, null);
      expect(result[0].badges).to.include(appointmentBadges.first);
    });

    it('should not add first badge before 2024-01-01', () => {
      const appts = makeAppointmentFromDates(['2023-11-01']);
      const result = getSortedAppointmentWithBadges(appts, true, null, null);
      expect(result[0].badges).to.not.include(appointmentBadges.first);
    });

    it('should not add first badge after 2024-07-01', () => {
      const appts = makeAppointmentFromDates(['2024-07-02']);
      const result = getSortedAppointmentWithBadges(appts, true, null, null);
      expect(result[0].badges).to.not.include(appointmentBadges.first);
    });

    it('should exclude exceeded appointments from results', () => {
      const appts = makeAppointmentFromDates([
        '2023-09-01',
        '2023-10-01',
        '2023-11-01',
        '2023-12-01',
        '2024-01-01',
        '2024-02-01',
        '2024-03-01',
        '2024-04-01',
        '2024-05-01', // exceeded
      ]);
      const result = getSortedAppointmentWithBadges(appts, true, null, null);
      expect(result).to.have.length(8);
    });
  });

  describe('switch rule (old to new)', () => {
    it('should add switch_rule_notice on last old-rule appointment when next is new-rule', () => {
      const appts = makeAppointmentFromDates([
        '2023-09-01',
        '2023-10-01',
        '2023-11-01',
        '2023-12-01',
        '2024-01-01',
        '2024-02-01',
        '2024-03-01',
        '2024-04-01',
        '2024-05-01',
        '2024-06-01',
        '2024-07-02', // new rules kick in
      ]);
      const result = getSortedAppointmentWithBadges(appts, false, null, null);
      expect(result[9].badges).to.include(appointmentBadges.switch_rule_notice);
    });

    it('should add inactive badge on old exceeded appointments when switching rule', () => {
      const appts = makeAppointmentFromDates([
        '2023-09-01',
        '2023-10-01',
        '2023-11-01',
        '2023-12-01',
        '2024-01-01',
        '2024-02-01',
        '2024-03-01',
        '2024-04-01',
        '2024-05-01',
        '2024-06-01',
        '2024-07-02',
      ]);
      const result = getSortedAppointmentWithBadges(appts, false, null, null);
      expect(result[8].badges).to.include(appointmentBadges.inactive);
      expect(result[9].badges).to.include(appointmentBadges.inactive);
    });
  });
});
