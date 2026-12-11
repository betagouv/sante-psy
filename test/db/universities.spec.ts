import { assert } from 'chai';
import dotEnv from 'dotenv';
import dbUniversities from '../../db/universities';

dotEnv.config();

describe('DB Universities', () => {
  const uniId = 'bb4d80e0-c2c4-50c5-94d7-a595c34ec81e';
  const uniName = 'Nîmes';

  describe('getEmailsTo', () => {
    const emailUniversity1 = 'emailUniversity1@beta.gouv.fr';
    const emailUniversity2 = 'emailUniversity2@beta.gouv.fr';
    const emailUniversityAll = `${emailUniversity1} ; ${emailUniversity2}`;
    const emailSSU = 'emailSSU@beta.gouv.fr';

    it('should get a commma list of email if multiple emails', () => {
      const university = {
        id: uniId,
        name: uniName,
        emailUniversity: emailUniversityAll,
        emailSSU,
      };

      const output = dbUniversities.getEmailsTo(university);
      output.should.be.equal(`${emailUniversity1},${emailUniversity2}`);
    });

    it('should get string if only one email', () => {
      const university = {
        id: uniId,
        name: uniName,
        emailUniversity: emailUniversity1,
        emailSSU,
      };

      const output = dbUniversities.getEmailsTo(university);
      output.should.be.equal(`${university.emailUniversity}`);
    });

    it('should get undefined when unknown id', () => {
      const university = {
        id: uniId,
        name: uniName,
        emailUniversity: null,
        emailSSU,
      };

      const output = dbUniversities.getEmailsTo(university);
      assert.equal(output, emailSSU);
    });

    it('should manage empty info', () => {
      const university = {};

      // @ts-expect-error => test
      const output = dbUniversities.getEmailsTo(university);
      assert.isUndefined(output);
    });
  });
});
