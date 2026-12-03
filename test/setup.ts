/* eslint-disable @typescript-eslint/explicit-module-boundary-types */
import chai from 'chai';
import chaiHttp from 'chai-http';
import knexConfig from '../knexfile';

import dotEnv from 'dotenv';
import knex from 'knex';

dotEnv.config();

process.env.UNIT_TEST = 'true';

export const mochaHooks = {
  async beforeAll() {
    const db = knex(knexConfig);
    await db.migrate.latest();
  },
};

chai.use(chaiHttp);
chai.should();

console.log('Done test setup');

console.log = () => {};
console.debug = () => {};
console.error = () => {};
