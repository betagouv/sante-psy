import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.table('psychologists', (table) => {
    table.dropColumn('isConventionSigned');
    table.dropColumn('assignedUniversityId');
  });
}

export async function down(): Promise<void> {}
