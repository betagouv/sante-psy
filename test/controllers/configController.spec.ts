import chai from 'chai';
import app from '../../index';

describe('configController', () => {
  it('should return basic config info', async () =>
    chai
      .request(app)
      .get('/api/config')
      .then(async (res) => {
        res.body.should.deep.include({
          announcement:
            '(Docker-compose variable) Very important announcement.',
          publicAnnouncement:
            '(Docker-compose variable) Very important public announcement.',
          appName: 'Santé Psy Étudiant',
          contactEmail: 'contact-santepsyetudiants@beta.gouv.fr',
          dateOfBirthDeploymentDate: '20/04/2021',
          demarchesSimplifieesUrl: 'https://demarches-simplifiees.fr/',
          statistics: {
            base: 'https://stats.santepsyetudiant.beta.gouv.fr',
            dashboard: '/public/dashboard/a3834fd4-aa00-4ee2-a119-11dd2156e082',
            nbInstaFollower: '22 100',
          },
          sessionDuration: '2',
          maxSignInAttempts: 2,
          maxValidEmailAttempts: 3,
          maxAppointmentsByUnivYear: 12,
          maxAppointmentsByMonth: 100,
          maxAppointmentsByMonthStartDate: '2027-01-01',
        });
      }));
});
