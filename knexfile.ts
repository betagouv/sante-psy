import config from './utils/config';

const isUnitTest = process.env.UNIT_TEST === 'true';

export default {
  client: 'pg',
  connection: isUnitTest ? config.testDatabaseUrl : config.databaseUrl,
  acquireConnectionTimeout: 10000,
  migrations: {
    tableName: 'knex_migrations',
  },
  seeds: {
    directory: './test/seed',
    extension: 'ts',
  },
  pool: {
    min: 2,
    max: 5,
  },
};
